interface FooterProps {
  onOpenAdmin?: () => void;
}

export function Footer({ onOpenAdmin }: FooterProps) {
  return (
    <footer className="bg-paper">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-hairline">
          <span className="font-sans font-semibold tracking-[0.28em] text-base text-ink">
            RADCLEAR <span className="font-mono text-[10px] tracking-widest text-muted">PH</span>
          </span>
          <span className="font-mono text-[11px] text-muted">
            support@radclear.ph · Online Radiology in the Philippines
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 py-10 border-b border-hairline text-xs leading-relaxed text-muted">
          <div>
            <h4 className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink font-semibold mb-2">
              Medical Scope
            </h4>
            <p>
              RadClear PH provides independent educational report interpretations and radiology second opinions. Services do not constitute primary medical care, a formal treating relationship, or emergency medical advice. For urgent symptoms, proceed immediately to the nearest emergency department.
            </p>
          </div>
          <div>
            <h4 className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink font-semibold mb-2">
              RA 10173 Privacy &amp; Auto-Deletion
            </h4>
            <p>
              Aligned with the Philippine Data Privacy Act of 2012 (RA 10173), uploaded files are processed strictly for delivering your requested service, encrypted in transit and at rest, and permanently deleted 30 days after report delivery.
            </p>
          </div>
          <div>
            <h4 className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink font-semibold mb-2">
              Turnaround &amp; Refund Policy
            </h4>
            <p>
              Stated turnaround windows begin only upon payment confirmation and verified readable files. If usable files cannot be provided within 7 days, or if a study falls outside scope, a refund is issued less payment-gateway fees.
            </p>
          </div>
          <div>
            <h4 className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink font-semibold mb-2">
              AI-Assisted Processing Notice
            </h4>
            <p>
              De-identified text may be assisted by AI drafting and formatting tools solely for workflow efficiency. Patient identifiers are stripped prior to processing, files are never used to train external models, and every report is signed by a PRC-licensed radiologist.
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 font-mono text-[11px] text-muted">
          <span>© 2026 RadClear PH. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <span>Encrypted Review · PRC-Licensed Consultant Radiologists</span>
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="underline underline-offset-4 hover:text-ink transition-colors cursor-pointer"
              >
                Admin
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
