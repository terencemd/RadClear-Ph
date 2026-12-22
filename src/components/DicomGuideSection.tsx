import { DICOM_GUIDE_STEPS } from '../data/radclearData';
import { DROPBOX_FILE_REQUEST_URL } from '../lib/supabaseClient';

interface DicomGuideSectionProps {
  onOpenBlindUpload: () => void;
}

export function DicomGuideSection({ onOpenBlindUpload }: DicomGuideSectionProps) {
  return (
    <section id="dicom-guide" className="border-b border-hairline bg-paper">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-16 sm:py-24">
        <div className="max-w-3xl mb-10">
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted mb-2">
            04 / Study &amp; DICOM Upload Guide
          </div>
          <h2 className="font-sans font-bold text-3xl sm:text-4xl tracking-[-0.025em] text-ink [text-wrap:balance]">
            How to upload reports, photos, or hospital CDs.
          </h2>
          <p className="text-sm sm:text-base text-muted mt-3 leading-relaxed">
            No viewer software or Dropbox account required. Upload{' '}
            <code className="font-mono text-ink">.pdf</code>,{' '}
            <code className="font-mono text-ink">.jpg</code>,{' '}
            <code className="font-mono text-ink">.png</code>, a{' '}
            <code className="font-mono text-ink">.zip</code> archive, or your full{' '}
            <code className="font-mono text-ink">DICOM</code> folder directly into our isolated, blind uploader.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-rule bg-surface divide-y md:divide-y-0 md:divide-x divide-hairline">
          {DICOM_GUIDE_STEPS.map((item) => (
            <div key={item.step} className="p-6">
              <div className="font-mono text-[11px] font-semibold text-amber-signal mb-2">
                {item.step}
              </div>
              <h3 className="font-sans font-bold text-base text-ink mb-2">
                {item.title}
              </h3>
              <p className="text-sm text-muted leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-hairline bg-surface p-5">
          <div className="font-mono text-xs text-muted">
            <strong className="text-ink">2 GB max per upload</strong> · PDF, JPG, PNG, .ZIP, or DICOM folder · Isolated blind uploads (other patients cannot see your files).
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={DROPBOX_FILE_REQUEST_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 bg-ink text-paper text-sm font-medium hover:bg-ink/85 transition-colors inline-flex items-center justify-center gap-2"
            >
              <span>Open Blind Dropbox Uploader</span>
              <span className="font-mono text-xs" aria-hidden="true">
                ↗
              </span>
            </a>
            <button
              type="button"
              onClick={onOpenBlindUpload}
              className="px-5 py-3 border border-ink text-ink text-sm font-medium hover:bg-tint transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Start Case Intake</span>
              <span className="font-mono text-xs" aria-hidden="true">
                ↗
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
