import { FormEvent, useEffect, useState } from 'react';
import { RADIOLOGIST_PROFILE, TrackedCaseRecord, formatPHP } from '../data/radclearData';
import {
  createSignedReportUrl,
  lookupCaseFromSupabase,
  submitB2BToSupabase,
} from '../lib/supabaseClient';

/* =========================================================
   SAMPLE PDF MODAL
========================================================= */
export function SamplePdfModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Anonymized Sample Report Specimens"
      className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface border border-rule w-full max-w-3xl max-h-[88vh] flex flex-col">
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              Anonymized Sample Outputs
            </div>
            <div className="font-sans font-bold text-lg text-ink">
              Tier 1 &amp; Tier 2 Report Specimens
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 border border-rule text-ink hover:bg-tint font-mono text-sm cursor-pointer"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Tier 1 Specimen — Reveals Physician Identity ONLY Here */}
          <article className="border border-hairline bg-paper p-5 sm:p-6">
            <div className="flex items-center justify-between pb-3 border-b border-hairline font-mono text-[10px] uppercase text-muted">
              <span>Tier 1 · Plain-Language Summary</span>
              <span>6–12 hrs</span>
            </div>
            <h4 className="font-sans font-bold text-ink mt-4 mb-2">
              Chest X-Ray Report Explanation
            </h4>
            <p className="font-serif text-base text-ink leading-relaxed">
              “No pleural effusion or active parenchymal infiltrate is seen. The cardiothoracic ratio is within normal limits.”
            </p>
            <div className="amber-bracket mt-4 text-sm text-muted leading-relaxed">
              <strong className="text-ink block font-sans">Plain language:</strong>
              Your lungs look clear with no fluid buildup or active infection, and your heart size appears normal on this chest X-ray.
            </div>
            <div className="mt-4 pt-3 border-t border-hairline font-mono text-[10px] text-muted space-y-1">
              <div className="text-ink font-semibold">
                Reviewed by: {RADIOLOGIST_PROFILE.name}
              </div>
              <div>{RADIOLOGIST_PROFILE.creds}</div>
              <div>AI-assisted drafting · Human-signed</div>
            </div>
          </article>

          {/* Tier 2 Specimen — Anonymized until assigned */}
          <article className="border border-hairline bg-paper p-5 sm:p-6">
            <div className="flex items-center justify-between pb-3 border-b border-hairline font-mono text-[10px] uppercase text-muted">
              <span>Tier 2 · Full Second Opinion</span>
              <span>Under 24 hrs</span>
            </div>
            <h4 className="font-sans font-bold text-ink mt-4 mb-2">
              CT Scan of the Chest (Independent Review)
            </h4>
            <p className="text-sm text-muted leading-relaxed">
              <strong className="text-ink">Impression:</strong> Stable 4 mm subpleural nodule in the right lower lobe without suspicious spiculation or interval growth. No mediastinal lymphadenopathy or pleural effusion. Recommend routine clinical correlation with your attending physician.
            </p>
            <div className="mt-4 pt-3 border-t border-hairline font-mono text-[10px] text-muted flex flex-col sm:flex-row sm:justify-between gap-1">
              <span>
                Signed: [Assigned Consultant Radiologist — revealed upon case assignment]
              </span>
              <span>Read on Horos DICOM Workstation</span>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   TIER 3 B2B RATE CARD MODAL
========================================================= */
export function B2BModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [clinicName, setClinicName] = useState('');
  const [monthlyVolume, setMonthlyVolume] = useState('');
  const [preferredTat, setPreferredTat] = useState('Under 24 hrs (Standard SLA)');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [modalities, setModalities] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [syncStatus, setSyncStatus] = useState<{
    persistedToSupabase: boolean;
    errorMessage?: string;
  } | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const result = await submitB2BToSupabase({
      clinicName: clinicName.trim(),
      monthlyVolume: monthlyVolume.trim(),
      preferredTat,
      contactName: contactName.trim(),
      workEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      modalityMix: modalities.trim() || undefined,
    });
    setSyncStatus(result);
    setIsSubmitting(false);
    setSubmitted(true);
  };

  const resetForm = () => {
    setClinicName('');
    setMonthlyVolume('');
    setPreferredTat('Under 24 hrs (Standard SLA)');
    setContactName('');
    setContactEmail('');
    setContactPhone('');
    setModalities('');
    setSyncStatus(null);
    setSubmitted(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Request B2B Rate Card"
      className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface border border-rule w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between shrink-0">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink font-semibold">
              Tier 3 · B2B Clinic Overflow
            </div>
            <div className="font-sans font-bold text-lg text-ink">
              Request a B2B Rate Card
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 border border-rule text-ink hover:bg-tint font-mono text-sm cursor-pointer"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {submitted ? (
            <div className="space-y-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-signal font-semibold">
                Request Logged · Partnerships Queue
              </div>
              <h3 className="font-sans font-bold text-2xl text-ink">
                Rate card inquiry received.
              </h3>
              <p className="text-sm text-ink leading-relaxed">
                Our partnerships team will reach out within <strong>2 hours</strong> with a custom per-read rate card and SLA schedule for{' '}
                <strong>{clinicName}</strong>.
              </p>

              <div className="border border-hairline bg-paper p-4 font-mono text-xs space-y-1.5 text-muted">
                <div>
                  Facility: <span className="text-ink">{clinicName}</span>
                </div>
                <div>
                  Estimated volume: <span className="text-ink">{monthlyVolume}</span>
                </div>
                <div>
                  Preferred TAT: <span className="text-ink">{preferredTat}</span>
                </div>
                <div>
                  Contact: <span className="text-ink">{contactName}</span> ({contactEmail} · {contactPhone})
                </div>
                {syncStatus && (
                  <div className="pt-1 text-ink">
                    {syncStatus.persistedToSupabase
                      ? 'Database: Saved to Supabase partnerships queue'
                      : `Session mode: Logged locally${syncStatus.errorMessage ? ` (${syncStatus.errorMessage})` : ''}`}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 bg-ink text-paper text-xs font-medium hover:bg-ink/85 transition-colors cursor-pointer"
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-5 py-2.5 border border-ink text-ink text-xs font-medium hover:bg-tint transition-colors cursor-pointer"
                >
                  Send another inquiry
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                  Clinic / Diagnostic Center Name
                </label>
                <input
                  type="text"
                  required
                  value={clinicName}
                  onChange={(e) => setClinicName(e.target.value)}
                  className="w-full px-3 py-2.5 border border-hairline bg-paper text-sm text-ink focus:outline-none focus:border-ink"
                  placeholder="e.g., Metro Manila Diagnostic Center"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                    Estimated Monthly Volume
                  </label>
                  <input
                    type="text"
                    required
                    value={monthlyVolume}
                    onChange={(e) => setMonthlyVolume(e.target.value)}
                    className="w-full px-3 py-2.5 border border-hairline bg-paper text-sm text-ink focus:outline-none focus:border-ink"
                    placeholder="e.g., 200–400 studies / mo"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                    Preferred Turnaround Time
                  </label>
                  <select
                    value={preferredTat}
                    onChange={(e) => setPreferredTat(e.target.value)}
                    className="w-full px-3 py-2.5 border border-hairline bg-paper text-sm text-ink focus:outline-none focus:border-ink"
                  >
                    <option value="6–12 hrs (Same-Day Priority)">
                      6–12 hrs (Same-Day Priority)
                    </option>
                    <option value="Under 24 hrs (Standard SLA)">
                      Under 24 hrs (Standard SLA)
                    </option>
                    <option value="24–36 hrs (Complex / Multi-Study)">
                      24–36 hrs (Complex / Multi-Study)
                    </option>
                    <option value="Weekend & Holiday Overflow">
                      Weekend &amp; Holiday Overflow
                    </option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-hairline space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted font-semibold">
                  Contact Person Details
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                    Full Name &amp; Role
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full px-3 py-2.5 border border-hairline bg-paper text-sm text-ink focus:outline-none focus:border-ink"
                    placeholder="e.g., Maria Reyes, Clinic Operations Head"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                      Work Email
                    </label>
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="w-full px-3 py-2.5 border border-hairline bg-paper text-sm text-ink focus:outline-none focus:border-ink"
                      placeholder="ops@clinic.ph"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                      Mobile / Viber Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      className="w-full px-3 py-2.5 border border-hairline bg-paper text-sm text-ink focus:outline-none focus:border-ink"
                      placeholder="+63 917 000 0000"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                  Modality Mix (Optional)
                </label>
                <input
                  type="text"
                  value={modalities}
                  onChange={(e) => setModalities(e.target.value)}
                  className="w-full px-3 py-2.5 border border-hairline bg-paper text-sm text-ink focus:outline-none focus:border-ink"
                  placeholder="e.g., X-ray, Ultrasound, CT, Mammogram"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-ink text-paper text-sm font-medium hover:bg-ink/85 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Submitting Inquiry...' : 'Request Custom Rate Card →'}
              </button>
              <div className="text-center font-mono text-[10px] text-muted">
                Priced per read (negotiable) · Partnerships team responds within 2 hours.
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   TRACK MY CASE MODAL (CASE ID + EMAIL + TIMELINE + COUNTDOWN)
========================================================= */
function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function TrackCaseModal({
  isOpen,
  initialCaseId,
  initialEmail,
  cases,
  onClose,
  onOpenSamplePdf,
}: {
  isOpen: boolean;
  initialCaseId: string;
  initialEmail: string;
  cases: Record<string, TrackedCaseRecord>;
  onClose: () => void;
  onOpenSamplePdf: () => void;
}) {
  const [queryCode, setQueryCode] = useState(initialCaseId);
  const [queryEmail, setQueryEmail] = useState(initialEmail);
  const [activeCode, setActiveCode] = useState(initialCaseId);
  const [activeEmail, setActiveEmail] = useState(initialEmail);
  const [elapsedSinceOpen, setElapsedSinceOpen] = useState(0);
  const [liveRecord, setLiveRecord] = useState<TrackedCaseRecord | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [signedUrlLoading, setSignedUrlLoading] = useState(false);
  const [signedUrlResult, setSignedUrlResult] = useState<string | null>(null);
  const [signedUrlError, setSignedUrlError] = useState<string | null>(null);

  const performLookup = async (code: string, email: string) => {
    setIsSearching(true);
    setSignedUrlResult(null);
    setSignedUrlError(null);
    const { record } = await lookupCaseFromSupabase(code, email);
    setLiveRecord(record);
    setIsSearching(false);
  };

  useEffect(() => {
    if (isOpen) {
      setQueryCode(initialCaseId);
      setQueryEmail(initialEmail);
      setActiveCode(initialCaseId);
      setActiveEmail(initialEmail);
      setElapsedSinceOpen(0);
      setLiveRecord(null);
      setSignedUrlResult(null);
      setSignedUrlError(null);
      if (initialCaseId.trim() && initialEmail.trim()) {
        void performLookup(initialCaseId, initialEmail);
      }
    }
  }, [isOpen, initialCaseId, initialEmail]);

  useEffect(() => {
    if (!isOpen) return;
    const interval = window.setInterval(() => {
      setElapsedSinceOpen((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const normalizedCode = activeCode.trim().toUpperCase();
  const normalizedEmail = activeEmail.trim().toLowerCase();
  const localCandidate = cases[normalizedCode] ?? null;
  const localMatch =
    localCandidate && localCandidate.patientEmail.toLowerCase() === normalizedEmail
      ? localCandidate
      : null;
  const matchedCase =
    liveRecord &&
    liveRecord.caseId.toUpperCase() === normalizedCode &&
    liveRecord.patientEmail.toLowerCase() === normalizedEmail
      ? liveRecord
      : localMatch;

  const handleLookup = (e: FormEvent) => {
    e.preventDefault();
    setActiveCode(queryCode);
    setActiveEmail(queryEmail);
    setElapsedSinceOpen(0);
    void performLookup(queryCode, queryEmail);
  };

  const selectDemoRecord = (record: TrackedCaseRecord) => {
    setQueryCode(record.caseId);
    setQueryEmail(record.patientEmail);
    setActiveCode(record.caseId);
    setActiveEmail(record.patientEmail);
    setElapsedSinceOpen(0);
    setLiveRecord(null);
    setSignedUrlResult(null);
    setSignedUrlError(null);
    void performLookup(record.caseId, record.patientEmail);
  };

  const handleFetchSignedPdf = async (
    pdfKey: string,
    caseCode: string,
    patientEmail: string
  ) => {
    setSignedUrlLoading(true);
    setSignedUrlError(null);
    const res = await createSignedReportUrl(pdfKey, caseCode, patientEmail);
    setSignedUrlLoading(false);
    if (res.signedUrl) {
      setSignedUrlResult(res.signedUrl);
    } else {
      setSignedUrlError(res.errorMessage || 'Unable to create signed PDF link.');
    }
  };

  const remainingSeconds = matchedCase
    ? Math.max(0, matchedCase.remainingSeconds - elapsedSinceOpen)
    : 0;
  const totalWindowSeconds = matchedCase ? matchedCase.tatWindowHours * 3600 : 1;
  const progressPct = matchedCase
    ? matchedCase.status === 'delivered'
      ? 100
      : Math.min(
          96,
          Math.max(
            8,
            Math.round(((totalWindowSeconds - remainingSeconds) / totalWindowSeconds) * 100)
          )
        )
    : 0;

  const showCredentials =
    matchedCase &&
    ((matchedCase.tierKey === 'tier2' &&
      (matchedCase.status === 'under_review' || matchedCase.status === 'delivered')) ||
      (matchedCase.tierKey === 'tier1' && matchedCase.status === 'delivered'));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Track my case"
      className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-surface border border-rule w-full max-w-xl max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between shrink-0">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              RA 10173 Verified Case Lookup
            </div>
            <div className="font-sans font-bold text-lg text-ink">
              Track my case
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 border border-rule text-ink hover:bg-tint font-mono text-sm cursor-pointer"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <form onSubmit={handleLookup} className="space-y-3">
            <p className="text-xs text-muted leading-relaxed">
              For privacy (RA 10173), enter <strong>both</strong> your Case ID and the email used during submission.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                  Case ID
                </label>
                <input
                  type="text"
                  value={queryCode}
                  onChange={(e) => setQueryCode(e.target.value)}
                  placeholder="RC-2026-XXXX"
                  className="w-full px-3 py-2 border border-ink bg-paper font-mono text-sm text-ink focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                  Patient Email
                </label>
                <input
                  type="email"
                  value={queryEmail}
                  onChange={(e) => setQueryEmail(e.target.value)}
                  placeholder="you@email.com"
                  className="w-full px-3 py-2 border border-ink bg-paper font-mono text-sm text-ink focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-muted">
                <span>Demo:</span>
                {Object.values(cases)
                  .slice(0, 3)
                  .map((rec) => (
                    <button
                      key={rec.caseId}
                      type="button"
                      onClick={() => selectDemoRecord(rec)}
                      className={`underline underline-offset-2 cursor-pointer ${
                        normalizedCode === rec.caseId &&
                        normalizedEmail === rec.patientEmail.toLowerCase()
                          ? 'text-ink font-semibold'
                          : 'hover:text-ink'
                      }`}
                    >
                      {rec.caseId} ({rec.tierKey === 'tier2' ? 'Tier 2' : 'Tier 1'})
                    </button>
                  ))}
              </div>
              <button
                type="submit"
                disabled={isSearching}
                className="px-5 py-2 bg-ink text-paper text-xs font-medium hover:bg-ink/85 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {isSearching ? 'Checking...' : 'Check Status →'}
              </button>
            </div>
          </form>

          {matchedCase ? (
            <div className="space-y-5">
              {/* Case Header & Live Countdown Banner */}
              <div className="border border-rule bg-paper p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-hairline">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-amber-signal font-semibold">
                      {matchedCase.statusHeadline}
                    </div>
                    <div className="font-sans font-bold text-base text-ink mt-0.5">
                      {matchedCase.tierLabel} · {matchedCase.modalityName}
                    </div>
                    <div className="font-mono text-[11px] text-muted mt-0.5 tabular-nums">
                      {matchedCase.caseId} · {formatPHP(matchedCase.price)} ({matchedCase.paymentMethod}) · Window: {matchedCase.tatLabel}
                    </div>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                      {matchedCase.status === 'delivered'
                        ? 'Delivery Status'
                        : 'Est. Delivery Countdown'}
                    </div>
                    <div className="font-mono text-2xl font-semibold text-ink tabular-nums">
                      {matchedCase.status === 'delivered'
                        ? 'COMPLETE'
                        : formatCountdown(remainingSeconds)}
                    </div>
                  </div>
                </div>

                {/* Calibration Progress Strip */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[10px] text-muted">
                    <span>
                      {matchedCase.status === 'delivered'
                        ? `Completed within ${matchedCase.tatLabel} SLA`
                        : `TAT Clock Active (${matchedCase.tatLabel})`}
                    </span>
                    <span className="tabular-nums">{progressPct}%</span>
                  </div>
                  <div className="h-2 w-full bg-tint border border-hairline overflow-hidden">
                    <div
                      className="h-full bg-amber-signal transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {/* Credential Disclosure Box */}
                <div className="pt-2 border-t border-hairline space-y-1">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                    Radiologist Assignment &amp; Credentials
                  </div>
                  {showCredentials ? (
                    <>
                      <div className="text-xs font-semibold text-ink">
                        {matchedCase.physicianCredential}
                      </div>
                      <div className="font-mono text-[10px] text-muted">
                        {matchedCase.physicianSubCredentials}
                      </div>
                    </>
                  ) : (
                    <div className="font-mono text-[11px] text-muted">
                      {matchedCase.credentialRuleNote}
                    </div>
                  )}
                </div>

                {(matchedCase.reportPdfKey || matchedCase.hasSamplePdfPreview) && (
                  <div className="pt-2 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {matchedCase.reportPdfKey && (
                        <>
                          <button
                            type="button"
                            disabled={signedUrlLoading}
                            onClick={() =>
                              void handleFetchSignedPdf(
                                matchedCase.reportPdfKey!,
                                matchedCase.caseId,
                                matchedCase.patientEmail
                              )
                            }
                            className="px-3.5 py-2 bg-ink text-paper font-mono text-[11px] hover:bg-ink/85 transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {signedUrlLoading
                              ? 'Generating 15-min Link...'
                              : 'Generate 15-min Signed PDF Link ↗'}
                          </button>
                          {signedUrlResult && (
                            <a
                              href={signedUrlResult}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3.5 py-2 border border-amber-signal bg-tint text-ink font-mono text-[11px] font-semibold hover:bg-paper transition-colors"
                            >
                              Download Signed Report PDF ↗
                            </a>
                          )}
                        </>
                      )}
                      {matchedCase.hasSamplePdfPreview && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenSamplePdf();
                          }}
                          className="px-3.5 py-2 border border-ink text-ink font-mono text-[11px] hover:bg-tint transition-colors cursor-pointer"
                        >
                          Preview Signed Tier 1 PDF Specimen ↗
                        </button>
                      )}
                    </div>
                    {signedUrlError && (
                      <div className="font-mono text-[10px] text-ink border border-hairline bg-tint px-2.5 py-1.5">
                        {signedUrlError}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 4-Stage Chronological Timeline */}
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted mb-3">
                  Verification &amp; Review Timeline
                </div>
                <div className="border-t border-b border-hairline divide-y divide-hairline">
                  {matchedCase.stages.map((stage) => {
                    const isCompleted = stage.status === 'completed';
                    const isActive = stage.status === 'active';
                    return (
                      <div
                        key={stage.key}
                        className="py-3.5 flex items-start justify-between gap-4"
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`mt-1 w-2.5 h-2.5 shrink-0 border ${
                              isCompleted
                                ? 'bg-ink border-ink'
                                : isActive
                                ? 'bg-amber-signal border-amber-signal'
                                : 'bg-transparent border-hairline'
                            }`}
                            aria-hidden="true"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[10px] text-muted">
                                {stage.stepNumber}
                              </span>
                              <span className="text-sm font-semibold text-ink">
                                {stage.label}
                              </span>
                              <span
                                className={`font-mono text-[10px] uppercase ${
                                  isCompleted
                                    ? 'text-ink'
                                    : isActive
                                    ? 'text-amber-signal font-semibold'
                                    : 'text-muted'
                                }`}
                              >
                                {isCompleted
                                  ? '· Done'
                                  : isActive
                                  ? '· Active'
                                  : '· Scheduled'}
                              </span>
                            </div>
                            <p className="text-xs text-muted mt-1 leading-relaxed">
                              {stage.detail}
                            </p>
                          </div>
                        </div>
                        <div className="font-mono text-[10px] text-muted text-right shrink-0 whitespace-nowrap">
                          {stage.key === 'delivery' && matchedCase.status !== 'delivered'
                            ? `-${formatCountdown(remainingSeconds)}`
                            : stage.timestamp}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-hairline bg-paper p-5 text-center space-y-2">
              <div className="font-mono text-xs font-semibold text-ink">
                No matching case found
              </div>
              <p className="text-xs text-muted">
                Verify both your Case ID and patient email address, or load a demo case above.
              </p>
              <button
                type="button"
                onClick={() => {
                  const first = cases['RC-2026-8412'];
                  if (first) selectDemoRecord(first);
                }}
                className="mt-1 px-4 py-2 border border-ink text-xs font-medium text-ink hover:bg-tint transition-colors cursor-pointer"
              >
                Load Demo Case RC-2026-8412
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
