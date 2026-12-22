import { AI_TRANSPARENCY_POINTS, WORKFLOW_STEPS } from '../data/radclearData';

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="border-b border-hairline bg-surface">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 sm:py-24 space-y-16">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted mb-2">
            03 / How It Works
          </div>
          <h2 className="font-sans font-bold text-3xl sm:text-4xl tracking-[-0.025em] text-ink max-w-2xl [text-wrap:balance]">
            From upload to a signed radiology report.
          </h2>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-b border-rule divide-y sm:divide-y-0 sm:divide-x divide-hairline">
            {WORKFLOW_STEPS.map((step, idx) => {
              const paddingClass =
                idx === 0
                  ? 'py-7 sm:pr-6'
                  : idx === WORKFLOW_STEPS.length - 1
                  ? 'py-7 sm:pl-6'
                  : 'py-7 sm:px-6';
              return (
                <div key={step.num} className={paddingClass}>
                  <div className="font-mono text-[11px] font-semibold text-amber-signal uppercase tracking-wider mb-2">
                    {step.num}
                  </div>
                  <h3 className="font-sans font-bold text-base text-ink mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-muted leading-relaxed">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* AI Transparency & Human Oversight */}
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted mb-2">
            AI Transparency &amp; Human Oversight
          </div>
          <h3 className="font-sans font-bold text-2xl sm:text-3xl tracking-[-0.02em] text-ink [text-wrap:balance]">
            AI-assisted workflow. Strictly human-signed reports.
          </h3>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 border-t border-b border-hairline divide-y md:divide-y-0 md:divide-x divide-hairline">
            {AI_TRANSPARENCY_POINTS.map((point, idx) => {
              const paddingClass =
                idx === 0
                  ? 'py-6 md:pr-8'
                  : idx === AI_TRANSPARENCY_POINTS.length - 1
                  ? 'py-6 md:pl-8'
                  : 'py-6 md:px-8';
              return (
                <div key={point.num} className={paddingClass}>
                  <div className="font-mono text-[11px] font-semibold text-ink uppercase tracking-wider mb-2">
                    {point.num}
                  </div>
                  <p className="text-sm text-muted leading-relaxed">
                    {point.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
