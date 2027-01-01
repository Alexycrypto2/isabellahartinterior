export interface FaqItem { question: string; answerHtml: string; answerText: string; }
export interface ParsedFaq { beforeHtml: string; heading: string; introHtml: string; faqs: FaqItem[]; afterHtml: string; }
const norm = (v: string | null) => (v ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// Editors title the FAQ section several ways ("FAQ", "Laundry room
// questions", "Questions people ask about …"). Recognise all of them so
// every post renders the same ANSWERS accordion; the displayed heading is
// normalised to "Frequently asked questions" in parseFaq below.
const isFaqHeading = (v: string | null) => {
  const n = norm(v);
  return n === 'faq' || n === 'faqs'
    || n.includes('frequently asked questions')
    || n.endsWith(' questions')
    || n.startsWith('questions ');
};
const text = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();

export function parseFaq(html: string): ParsedFaq {
  const empty: ParsedFaq = { beforeHtml: html, heading: '', introHtml: '', faqs: [], afterHtml: '' };
  if (typeof DOMParser === 'undefined' || !html) return empty;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const body = doc.body;
  const heading = Array.from(body.querySelectorAll('h2')).find((h) => isFaqHeading(h.textContent));
  const legacy = body.querySelector('.blog-faq');

  // Legacy pattern B
  if (!heading && legacy) {
    const faqs: FaqItem[] = [];
    legacy.querySelectorAll('.faq-item').forEach((item) => {
      const q = item.querySelector('h3'); if (!q) return;
      const clone = item.cloneNode(true) as Element; clone.querySelector('h3')?.remove();
      if (text(q) && text(clone)) faqs.push({ question: text(q), answerHtml: clone.innerHTML, answerText: text(clone) });
    });
    if (!faqs.length) return empty;
    const before: string[] = [], after: string[] = []; let seen = false;
    Array.from(body.childNodes).forEach((n) => {
      if (n === legacy || (n instanceof Element && n.contains(legacy))) { seen = true; return; }
      (seen ? after : before).push(n instanceof Element ? n.outerHTML : (n.textContent ?? ''));
    });
    return { beforeHtml: before.join(''), heading: 'Frequently asked questions', introHtml: '', faqs, afterHtml: after.join('') };
  }
  if (!heading) return empty;

  // Pattern A: h2 + h3/p siblings until next h2. Heading may be nested; use its parent children if needed.
  const container = heading.parentElement && heading.parentElement !== body ? heading.parentElement : body;
  const siblings = Array.from(container.childNodes);
  const start = siblings.indexOf(heading);
  if (start < 0) return empty;
  let end = siblings.length;
  for (let i = start + 1; i < siblings.length; i++) {
    const n = siblings[i];
    if (n instanceof Element && n.tagName === 'H2') { end = i; break; }
    // Some posts end the FAQ with a "Keep reading: …" paragraph and no H2;
    // keep it outside the accordion instead of hiding it in the last answer.
    if (n instanceof Element && n.tagName === 'P' && /^keep reading\b/i.test(text(n))) { end = i; break; }
  }
  const faqs: FaqItem[] = []; const intro: string[] = []; let current: FaqItem | null = null;
  for (const node of siblings.slice(start + 1, end)) {
    if (node instanceof Element && node.tagName === 'H3') {
      current = { question: text(node), answerHtml: '', answerText: '' }; faqs.push(current);
    } else if (node instanceof Element && node.classList.contains('faq-item')) {
      const q = node.querySelector('h3'); const c = node.cloneNode(true) as Element; c.querySelector('h3')?.remove();
      current = { question: q ? text(q) : '', answerHtml: c.innerHTML, answerText: text(c) }; faqs.push(current);
    } else if (node instanceof Element && node.tagName === 'P' && !siblings.slice(start + 1, end).some((n) => n instanceof Element && n.tagName === 'H3') && text(node).endsWith('?') && text(node).length < 200) {
      current = { question: text(node), answerHtml: '', answerText: '' }; faqs.push(current);
    } else if (node instanceof Element && node.tagName === 'P' && !siblings.slice(start + 1, end).some((n) => n instanceof Element && n.tagName === 'H3') && /^[^?]{10,200}\?\s+\S/.test(text(node))) {
      const t = text(node); const cut = t.indexOf('?') + 1;
      current = { question: t.slice(0, cut), answerHtml: `<p>${t.slice(cut).trim()}</p>`, answerText: t.slice(cut).trim() }; faqs.push(current);
    } else {
      const nodeHtml = node instanceof Element ? node.outerHTML : (node.textContent ?? '');
      if (!nodeHtml.trim()) continue;
      if (current) { current.answerHtml += nodeHtml; current.answerText = `${current.answerText} ${(node.textContent ?? '').replace(/\s+/g,' ').trim()}`.trim(); }
      else intro.push(nodeHtml);
    }
  }
  const valid = faqs.filter((f) => f.question && f.answerText);
  if (!valid.length || valid.length !== faqs.length) return empty; // fail-safe: never drop content
  const wrap = (nodes: ChildNode[]) => nodes.map((n) => n instanceof Element ? n.outerHTML : (n.textContent ?? '')).join('');
  // If heading nested in a wrapper, only split when wrapper is body-level content; otherwise fail safe.
  if (container !== body) return empty;
  return { beforeHtml: wrap(siblings.slice(0, start)), heading: 'Frequently asked questions', introHtml: intro.join(''), faqs: valid, afterHtml: wrap(siblings.slice(end)) };
}
