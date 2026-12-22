import { FAQ_ITEMS } from '../data/radclearData';

export function FaqSection() {
  return (
    <section id="faq" className="border-b border-rule bg-surface">
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-16 sm:py-24">
        <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted mb-2">
          05 / Frequently Asked Questions
        </div>
        <h2 className="font-sans font-bold text-3xl sm:text-4xl tracking-[-0.025em] text-ink mb-10">
          Common questions.
        </h2>

        <div className="divide-y divide-hairline border-t border-b border-hairline">
          {FAQ_ITEMS.map((item) => (
            <details key={item.question} className="py-5 group">
              <summary className="flex items-center justify-between cursor-pointer list-none gap-4">
                <span className="font-sans font-semibold text-base text-ink">
                  {item.question}
                </span>
                <span
                  className="faq-plus font-mono text-xl text-ink transition-transform duration-200 leading-none shrink-0"
                  aria-hidden="true"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm text-muted leading-relaxed pr-8">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
