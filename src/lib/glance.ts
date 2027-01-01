export interface GlanceItem { n: number; name: string; detail: string; targetId: string | null; }
export interface ParsedGlance { beforeHtml: string; heading: string; items: GlanceItem[]; afterHtml: string; }

const norm = (v: string | null) => (v ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const text = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();
const leadNum = (v: string) => { const m = v.trim().match(/^(\d{1,2})[.)]?\s+/); return m ? parseInt(m[1], 10) : null; };
const slugify = (v: string) => norm(v).replace(/\s+/g, '-').slice(0, 60) || 'section';

/**
 * "At a glance" sections are stored as an H2 + plain <ul> (or a table),
 * which rendered as an unstyled wall of text. Extract the rows, match each
 * to its numbered section heading below, give those headings ids, and let
 * GlanceBox render one elegant clickable card on every post. Fail-safe:
 * anything unrecognised returns the original HTML untouched.
 */
export function parseGlance(html: string): ParsedGlance {
  const empty: ParsedGlance = { beforeHtml: html, heading: '', items: [], afterHtml: '' };
  if (typeof DOMParser === 'undefined' || !html) return empty;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const body = doc.body;
  const heading = Array.from(body.querySelectorAll('h2')).find((h) => norm(h.textContent).includes('at a glance'));
  if (!heading || heading.parentElement !== body) return empty;

  // The list/table is the next sibling (allow one intro paragraph before it).
  let list: Element | null = heading.nextElementSibling;
  if (list && list.tagName === 'P') list = list.nextElementSibling;
  if (!list || !['UL', 'OL', 'TABLE'].includes(list.tagName)) return empty;

  const rows: { name: string; detail: string; num: number | null }[] = [];
  if (list.tagName === 'TABLE') {
    list.querySelectorAll('tr').forEach((tr) => {
      const cells = Array.from(tr.querySelectorAll('td')).map(text).filter(Boolean);
      if (cells.length < 2) return; // header row uses th
      rows.push({ name: cells[0], detail: cells.slice(1).join(' · '), num: leadNum(cells[0]) });
    });
  } else {
    list.querySelectorAll(':scope > li').forEach((li) => {
      const strong = li.querySelector('strong');
      const full = text(li);
      // Some posts bold only the number ("<strong>1.</strong> Navy Wall — …").
      const numberOnly = strong && /^\d{1,2}[.)]?$/.test(text(strong));
      let name = strong && !numberOnly ? text(strong) : full.split(/\s+[—–-]\s+/)[0];
      const rawNum = leadNum(name) ?? leadNum(full);
      const num = rawNum !== null && rawNum <= 30 ? rawNum : null; // "60 percent…" is not item 60
      if (num !== null) name = name.replace(/^\d{1,2}[.)]?\s+/, '').trim();
      let detail = full;
      if (strong && !numberOnly) detail = full.slice(full.indexOf(text(strong)) + text(strong).length);
      else if (numberOnly) detail = full.slice(full.indexOf(name) + name.length);
      else detail = '';
      detail = detail.replace(/^\s*[—–:-]\s*/, '').trim();
      if (name) rows.push({ name, detail, num });
    });
  }
  if (rows.length < 3) return empty;

  // Candidate targets: headings after the glance list, excluding the
  // closing sections (mistakes / FAQ / keep reading).
  const all = Array.from(body.children);
  const afterList = all.slice(all.indexOf(list) + 1);
  const targets = afterList.filter((el) =>
    (el.tagName === 'H2' || el.tagName === 'H3') &&
    !/^(mistakes|frequently asked|faq|keep reading|the bottom line|final)/.test(norm(el.textContent)) &&
    !norm(el.textContent).endsWith(' questions'));
  if (!targets.length) return empty;

  // Rule-style glance lists (5 plain sentences, no numbers, e.g. burgundy /
  // vintage) summarise principles, not sections — render the same elegant
  // box but never force a link to a section the row does not name.
  const numbered = rows.filter((r) => r.num !== null).length;
  if (list.tagName !== 'TABLE' && numbered < Math.ceil(rows.length / 2)) {
    const wrap = (nodes: Element[]) => nodes.map((n) => n.outerHTML).join('');
    return {
      beforeHtml: wrap(all.slice(0, all.indexOf(heading))),
      heading: text(heading),
      items: rows.map((r, i) => ({ n: i + 1, name: r.name, detail: r.detail, targetId: null })),
      afterHtml: wrap(afterList),
    };
  }

  const used = new Set<Element>();
  const items: GlanceItem[] = rows.map((row, i) => {
    const want = row.num ?? i + 1;
    let target = targets.find((t) => !used.has(t) && leadNum(text(t)) === want);
    if (!target) {
      const words = norm(row.name).split(' ').filter((w) => w.length > 2);
      target = targets.find((t) => !used.has(t) && words.length > 0 &&
        words.filter((w) => norm(t.textContent).includes(w)).length >= Math.ceil(words.length / 2));
    }
    if (!target) target = targets.find((t) => !used.has(t) && leadNum(text(t)) === null) ?? targets[i];
    if (!target || used.has(target)) return { n: want, name: row.name, detail: row.detail, targetId: null };
    used.add(target);
    if (!target.id) target.id = slugify(text(target));
    return { n: want, name: row.name, detail: row.detail, targetId: target.id };
  });
  // Only replace the plain list when most rows actually jump somewhere.
  if (items.filter((i) => i.targetId).length < Math.ceil(items.length / 2)) return empty;

  const wrap = (nodes: Element[]) => nodes.map((n) => n.outerHTML).join('');
  return {
    beforeHtml: wrap(all.slice(0, all.indexOf(heading))),
    heading: text(heading),
    items,
    afterHtml: wrap(afterList),
  };
}
