import { SERVICE_TIERS, TierKey, formatPHP } from '../data/radclearData';

interface FeesSectionProps {
  onSelectStudy: (tier: TierKey, modalityId: string) => void;
  onOpenB2B: () => void;
}

export function FeesSection({
  onSelectStudy,
  onOpenB2B,
}: FeesSectionProps) {
  const tier1 = SERVICE_TIERS.tier1;
  const tier2 = SERVICE_TIERS.tier2;

  return (
    <section id="fees" className="border-b border-hairline bg-paper">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 sm:py-24">
        <div className="mb-12">
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted mb-2">
            02 / Service Fees
          </div>
          <h2 className="font-sans font-bold text-3xl sm:text-4xl tracking-[-0.025em] text-ink [text-wrap:balance]">
            Transparent per-study pricing.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
          {/* Tier 1 Ledger */}
          <div>
            <div className="flex items-baseline justify-between pb-3 border-b-2 border-ink">
              <div>
                <h3 className="font-sans font-bold text-lg sm:text-xl text-ink">
                  {tier1.title}
                </h3>
                <p className="text-xs sm:text-sm text-muted mt-0.5">{tier1.subtitle}</p>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink shrink-0 ml-3 tabular-nums">
                {tier1.tatBadge}
              </span>
            </div>

            <div className="divide-y divide-hairline border-b border-hairline">
              {tier1.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectStudy('tier1', item.id)}
                  className="ledger-row w-full py-4 flex items-center justify-between text-left group cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-medium text-ink pr-4">
                    {item.name}
                  </span>
                  <span className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-base font-semibold text-ink tabular-nums">
                      {formatPHP(item.price)}
                    </span>
                    <span
                      className="font-mono text-xs text-muted group-hover:text-amber-signal transition-colors"
                      aria-hidden="true"
                    >
                      ↗
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-3 font-mono text-[11px] text-muted">{tier1.footerNote}</p>
          </div>

          {/* Tier 2 Ledger */}
          <div>
            <div className="flex items-baseline justify-between pb-3 border-b-2 border-ink">
              <div>
                <h3 className="font-sans font-bold text-lg sm:text-xl text-ink">
                  {tier2.title}
                </h3>
                <p className="text-xs sm:text-sm text-muted mt-0.5">{tier2.subtitle}</p>
              </div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-ink shrink-0 ml-3 tabular-nums">
                {tier2.tatBadge}
              </span>
            </div>

            <div className="divide-y divide-hairline border-b border-hairline">
              {tier2.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectStudy('tier2', item.id)}
                  className="ledger-row w-full py-4 flex items-center justify-between text-left group cursor-pointer"
                >
                  <div className="pr-4">
                    <span className="text-sm sm:text-base font-medium text-ink block">
                      {item.name}
                    </span>
                    {item.note && (
                      <span className="font-mono text-[10px] text-muted uppercase">
                        {item.note}
                      </span>
                    )}
                  </div>
                  <span className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-base font-semibold text-ink tabular-nums">
                      {formatPHP(item.price)}
                    </span>
                    <span
                      className="font-mono text-xs text-muted group-hover:text-amber-signal transition-colors"
                      aria-hidden="true"
                    >
                      ↗
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-3 font-mono text-[11px] text-muted">{tier2.footerNote}</p>
          </div>
        </div>

        {/* Tier 3 B2B Clinic Overflow */}
        <div
          id="clinics"
          className="mt-16 border border-rule bg-surface p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div className="max-w-2xl">
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink font-semibold mb-2 flex items-center gap-2">
              <span className="w-2 h-2 bg-amber-signal inline-block shrink-0" aria-hidden="true" />
              <span>Tier 3 — B2B Clinic Overflow · Custom SLA</span>
            </div>
            <h3 className="font-sans font-bold text-2xl sm:text-3xl tracking-[-0.02em] text-ink">
              Overflow reading for clinics &amp; diagnostic centers.
            </h3>
            <p className="text-sm sm:text-base text-muted mt-2 leading-relaxed">
              Offload peak reading volume, vacation relief, and weekend backlogs. Priced{' '}
              <strong className="text-ink font-medium">per read (negotiable)</strong> based on
              modality mix, monthly volume, and agreed SLA windows.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenB2B}
            className="px-6 py-3.5 bg-transparent border border-ink text-ink text-sm font-medium rounded-none hover:bg-ink hover:text-paper transition-colors shrink-0 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <span>Request B2B Rate Card</span>
            <span className="font-mono text-xs" aria-hidden="true">
              ↗
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
