import type { GlanceItem } from '@/lib/glance';

/** Elegant "at a glance" card: every row jumps to its section below. */
export default function GlanceBox({ heading, items }: { heading: string; items: GlanceItem[] }) {
  const jump = (e: React.MouseEvent, id: string | null) => {
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    window.history.replaceState(null, '', `#${id}`);
  };
  return (
    <nav className="glance-box" aria-label={heading}>
      <h2 className="glance-title">{heading}</h2>
      {items.some((i) => i.targetId) ? <p className="glance-hint">Tap an idea to jump straight to it</p> : null}
      <ol className="glance-list">
        {items.map((item) => (
          <li className="glance-row" key={`${item.n}-${item.name}`}>
            <a
              className="glance-link"
              href={item.targetId ? `#${item.targetId}` : undefined}
              onClick={(e) => jump(e, item.targetId)}
              aria-disabled={!item.targetId || undefined}
            >
              <span className="glance-num" aria-hidden>{item.n}</span>
              <span className="glance-text">
                <span className="glance-name">{item.name}</span>
                {item.detail ? <span className="glance-detail">{item.detail}</span> : null}
              </span>
              {item.targetId ? <span className="glance-arrow" aria-hidden>›</span> : null}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
