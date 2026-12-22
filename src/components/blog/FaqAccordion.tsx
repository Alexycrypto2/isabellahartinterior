import { useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { FaqItem } from '@/lib/faq';

export default function FaqAccordion({ heading, introHtml, faqs, slug }: { heading: string; introHtml?: string; faqs: FaqItem[]; slug: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const [closing, setClosing] = useState<number | null>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const toggle = (i: number) => {
    if (open === i) { setClosing(i); setOpen(null); window.setTimeout(() => setClosing(null), 260); }
    else { if (open !== null) { setClosing(open); window.setTimeout(() => setClosing(null), 260); } setOpen(i); }
  };
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const map: Record<string, number> = { ArrowDown: (i + 1) % faqs.length, ArrowUp: (i - 1 + faqs.length) % faqs.length, Home: 0, End: faqs.length - 1 };
    if (e.key in map) { e.preventDefault(); btns.current[map[e.key]]?.focus(); }
  };
  return (
    <section className="faq-accordion" aria-label={heading}>
      <h2 className="faq-title">{heading}</h2>
      {introHtml ? <div className="faq-intro" dangerouslySetInnerHTML={{ __html: introHtml }} /> : null}
      {faqs.map((faq, i) => {
        const isOpen = open === i; const isClosing = closing === i;
        const btnId = `${slug}-faq-${i}-btn`; const panelId = `${slug}-faq-${i}-panel`;
        return (
          <div className="faq-row" key={btnId}>
            <h3 className="faq-q">
              <button ref={(el) => { btns.current[i] = el; }} id={btnId} type="button" aria-expanded={isOpen} aria-controls={panelId}
                className={isOpen ? 'faq-btn is-open' : 'faq-btn'} onClick={() => toggle(i)} onKeyDown={(e) => onKey(e, i)}>
                <span>{faq.question}</span>
                {isOpen ? <Minus aria-hidden className="faq-icon" /> : <Plus aria-hidden className="faq-icon" />}
              </button>
            </h3>
            <div id={panelId} role="region" aria-labelledby={btnId} hidden={!isOpen && !isClosing}
              className={isOpen ? 'faq-panel is-open' : 'faq-panel'}>
              <div className="faq-panel-inner"><div className="faq-a" dangerouslySetInnerHTML={{ __html: faq.answerHtml }} /></div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
