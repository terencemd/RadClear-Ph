import { useState } from 'react';
import heroXrayImg from '../assets/hero-xray.png';
import { TierKey } from '../data/radclearData';

interface HeroSectionProps {
  onOpenIntake: (tier: TierKey, modalityId: string) => void;
  onOpenSampleModal: () => void;
}

export function HeroSection({ onOpenIntake, onOpenSampleModal }: HeroSectionProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section id="top" className="bg-paper">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-4 sm:pt-5 pb-3 sm:pb-4">
        {/* Giant Full-Width Focus Wordmark */}
        <div
          className="wordmark-row relative z-20"
          aria-label="RADCLEAR"
          tabIndex={0}
        >
          <span className="wordmark-letter">R</span>
          <span className="wordmark-letter">A</span>
          <span className="wordmark-letter focus-d">D</span>
          <span className="wordmark-letter">C</span>
          <span className="wordmark-letter">L</span>
          <span className="wordmark-letter">E</span>
          <span className="wordmark-letter">A</span>
          <span className="wordmark-letter">R</span>
        </div>

        {/* Two-Column Hero Grid with Attached Split Chest X-Ray in Right Upper Region */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-4 items-start pt-3 sm:pt-4 pb-4 sm:pb-6">
          <div className="lg:col-span-5 relative z-20 pt-2 sm:pt-4 lg:pt-6 pb-2 space-y-5">
            <h1 className="font-sans font-bold text-3xl sm:text-[44px] lg:text-[48px] xl:text-[52px] leading-[1.05] tracking-[-0.03em] text-ink">
              Understand your
              <br />
              radiology report.
            </h1>

            <p className="text-base sm:text-lg text-muted leading-relaxed max-w-md">
              A board-certified radiologist can explain your written report or review your original scans.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenIntake('tier1', 't1-xray')}
                className="px-5 py-3.5 bg-ink text-paper text-sm font-medium rounded-none hover:bg-ink/85 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Explain my report</span>
                <span className="font-mono text-xs leading-none" aria-hidden="true">
                  ↗
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpenIntake('tier2', 't2-ct')}
                className="px-5 py-3.5 bg-paper/90 border border-ink text-ink text-sm font-medium rounded-none hover:bg-tint transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Review my scans</span>
                <span className="font-mono text-xs leading-none" aria-hidden="true">
                  ↗
                </span>
              </button>
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onOpenSampleModal}
                className="font-mono text-xs text-muted underline underline-offset-4 hover:text-ink transition-colors cursor-pointer"
              >
                Preview anonymized sample reports ↗
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 flex items-start justify-center lg:justify-end self-start pointer-events-none select-none">
            <div className="w-full max-w-[520px] lg:max-w-[580px] xl:max-w-[610px] lg:-mt-3 lg:-mr-3 bg-paper">
              {!imageFailed ? (
                <img
                  src={heroXrayImg}
                  alt="Stylized split chest X-ray showing halftone radiograph on the left and smooth diagnostic radiograph on the right divided by an amber calibration axis"
                  className="hero-xray-img w-full h-auto block"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                />
              ) : (
                <div className="border border-hairline bg-surface p-10 text-center space-y-2 w-full">
                  <div className="font-mono text-xs uppercase tracking-widest text-muted">
                    Chest Radiograph Calibration Plate
                  </div>
                  <p className="text-sm text-ink">
                    Halftone Report vs. Diagnostic DICOM Review
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4-Column Turnaround Strip */}
      <div className="border-t border-b border-rule bg-surface relative z-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-hairline">
          <div className="py-6 pr-4 flex items-center gap-3">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#0E0E0E"
              strokeWidth="1.5"
              className="shrink-0"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="17" />
              <line x1="3" y1="9" x2="21" y2="9" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <circle cx="8" cy="14" r="1" fill="#DF9E23" stroke="none" />
              <circle cx="12" cy="14" r="1" fill="#0E0E0E" stroke="none" />
              <circle cx="16" cy="14" r="1" fill="#0E0E0E" stroke="none" />
            </svg>
            <div className="font-sans font-semibold text-sm sm:text-base text-ink">
              Weekends included
            </div>
          </div>
          <div className="py-6 pl-4 lg:px-6">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1">
              Report explanation
            </div>
            <div className="font-sans font-bold text-xl sm:text-2xl text-ink tracking-tight tabular-nums">
              6–12 hrs
            </div>
          </div>
          <div className="py-6 pr-4 lg:px-6">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1">
              Second opinion
            </div>
            <div className="font-sans font-bold text-xl sm:text-2xl text-ink tracking-tight tabular-nums">
              Under 24 hrs
            </div>
          </div>
          <div className="py-6 pl-4 lg:pl-6">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1">
              Complex reviews
            </div>
            <div className="font-sans font-bold text-xl sm:text-2xl text-ink tracking-tight tabular-nums">
              24–36 hrs
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
