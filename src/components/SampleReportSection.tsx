interface SampleReportSectionProps {
  onOpenSampleModal: () => void;
}

export function SampleReportSection({ onOpenSampleModal }: SampleReportSectionProps) {
  return (
    <section id="sample-report" className="border-b border-hairline bg-surface">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 sm:py-20">
        <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted mb-8">
          01 / Sample Report
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 md:pr-8 md:border-r md:border-hairline">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted mb-3">
              Original Wording
            </div>
            <p className="font-serif text-2xl sm:text-3xl text-ink leading-snug">
              “No pleural effusion.”
            </p>
          </div>

          <div className="md:col-span-7 md:pl-4">
            <div className="amber-bracket">
              <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink font-semibold mb-3">
                In Plain Language
              </div>
              <p className="font-serif text-2xl sm:text-3xl text-ink leading-snug">
                “No fluid buildup was seen around the lungs.”
              </p>
              <button
                type="button"
                onClick={onOpenSampleModal}
                className="mt-5 text-sm font-medium text-ink underline underline-offset-4 hover:text-amber-signal transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>View sample PDF</span>
                <span className="font-mono text-xs" aria-hidden="true">
                  ↗
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
