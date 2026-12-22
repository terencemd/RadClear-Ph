import { useEffect, useState } from 'react';
import {
  ModalityOption,
  PaymentMethod,
  RADIOLOGIST_PROFILE,
  SERVICE_TIERS,
  TierKey,
  TrackedCaseRecord,
  formatPHP,
} from '../data/radclearData';
import {
  DROPBOX_FILE_REQUEST_URL,
  submitCaseToSupabase,
} from '../lib/supabaseClient';

interface IntakeFlowProps {
  isOpen: boolean;
  tier: TierKey;
  modalityId: string;
  onChangeTier: (tier: TierKey) => void;
  onChangeModality: (modalityId: string) => void;
  onClose: () => void;
  onCaseCreated: (record: TrackedCaseRecord) => void;
  onOpenTrackWithCase: (caseId: string, patientEmail: string) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['QR Ph', 'GCash', 'Maya', 'Card'];

const RADCLEAR_GCASH_QR_PATH = '/assets/aistudio/IMG_6675_5ebc776d.jpg';

function QrPhPreview({
  totalAmount,
  method,
  paymentRef,
  onChangeRef,
}: {
  totalAmount: number;
  method: PaymentMethod;
  paymentRef: string;
  onChangeRef: (val: string) => void;
}) {
  return (
    <div className="border border-rule bg-paper p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <a
          href={RADCLEAR_GCASH_QR_PATH}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 bg-white border border-hairline p-1.5 block w-36 mx-auto sm:mx-0 hover:border-ink transition-colors"
          title="Open full-size RadClear GCash / InstaPay QR"
        >
          <img
            src={RADCLEAR_GCASH_QR_PATH}
            alt="RadClear GCash InstaPay QR Code"
            className="w-full h-auto block"
          />
        </a>
        <div className="text-xs leading-relaxed space-y-1.5 flex-1">
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-amber-signal font-semibold">
            {method === 'GCash' ? 'GCash / InstaPay QR' : 'QR Ph / InstaPay · RadClear'}
          </div>
          <div className="font-bold text-ink">
            Scan via GCash, Maya, or any PH bank app
          </div>
          <div className="font-mono text-[10px] text-muted">
            Recipient: <strong className="text-ink">RadClear</strong> · Transfer fees may apply
          </div>
          <div className="font-mono text-sm font-semibold text-ink pt-0.5 tabular-nums">
            AMOUNT DUE: {formatPHP(totalAmount)}.00
          </div>
          <a
            href={RADCLEAR_GCASH_QR_PATH}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block font-mono text-[10px] text-ink underline underline-offset-2 hover:text-amber-signal"
          >
            Open / Save full QR image ↗
          </a>
        </div>
      </div>

      <div className="pt-2 border-t border-hairline">
        <label className="block font-mono text-[10px] uppercase text-muted mb-1">
          GCash / InstaPay Reference No. (Recommended)
        </label>
        <input
          type="text"
          value={paymentRef}
          onChange={(e) => onChangeRef(e.target.value)}
          placeholder="Paste 13-digit GCash Ref No. after sending payment"
          className="w-full px-3 py-2 border border-hairline bg-surface font-mono text-xs text-ink focus:outline-none focus:border-ink"
        />
      </div>
    </div>
  );
}

export function IntakeFlow({
  isOpen,
  tier,
  modalityId,
  onChangeTier,
  onChangeModality,
  onClose,
  onCaseCreated,
  onOpenTrackWithCase,
}: IntakeFlowProps) {
  const [patientEmail, setPatientEmail] = useState('');
  const [patientMobile, setPatientMobile] = useState('');
  const [zipFilename, setZipFilename] = useState('');
  const [dropboxOpened, setDropboxOpened] = useState(false);
  const [uploadRefSummary, setUploadRefSummary] = useState('');

  const [payment, setPayment] = useState<PaymentMethod>('QR Ph');
  const [paymentRef, setPaymentRef] = useState('');

  const [consent1, setConsent1] = useState(false);
  const [consent2, setConsent2] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [mobStep, setMobStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedCase, setSubmittedCase] = useState<{
    caseId: string;
    email: string;
    persistedToSupabase: boolean;
    syncNote?: string;
  } | null>(null);

  const activeTierDef = SERVICE_TIERS[tier];
  const selectedItem: ModalityOption =
    activeTierDef.items.find((i) => i.id === modalityId) ?? activeTierDef.items[0];

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setSubmittedCase(null);
      setIsSubmitting(false);
      setMobStep(1);
      setDropboxOpened(false);
    }
  }, [isOpen]);

  const handleFilesAutoFill = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const arr = Array.from(files);
    const totalBytes = arr.reduce((sum, f) => sum + f.size, 0);
    const mb = Math.max(0.1, totalBytes / (1024 * 1024)).toFixed(2);
    const label =
      arr.length === 1
        ? arr[0].name
        : `${arr[0].name} (+${arr.length - 1} more)`;
    setZipFilename(label);
    setUploadRefSummary(`${arr.length} file${arr.length > 1 ? 's' : ''} selected · ${mb} MB`);
  };

  const handleFolderAutoFill = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const arr = Array.from(files) as Array<File & { webkitRelativePath?: string }>;
    const firstRel = arr[0]?.webkitRelativePath || '';
    const folderName = firstRel.includes('/') ? firstRel.split('/')[0] : 'DICOM_FOLDER';
    const totalBytes = arr.reduce((sum, f) => sum + f.size, 0);
    const mb = Math.max(0.1, totalBytes / (1024 * 1024)).toFixed(2);
    const label = `${folderName}/ (${arr.length} files)`;
    setZipFilename(label);
    setUploadRefSummary(`Folder "${folderName}" · ${arr.length} files · ${mb} MB`);
  };

  const createTrackedRecord = (caseId: string, cleanEmail: string): TrackedCaseRecord => {
    const isTier1 = tier === 'tier1';
    const fileLabel = zipFilename.trim() || 'Uploaded via Blind Dropbox';
    return {
      caseId,
      patientEmail: cleanEmail,
      status: isTier1 ? 'under_review' : 'pending_verification',
      statusHeadline: isTier1
        ? 'Under Review · Clock Active'
        : 'Pending Horos Verification · Logged',
      tierKey: tier,
      tierLabel: activeTierDef.title,
      modalityName: selectedItem.name,
      price: selectedItem.price,
      paymentMethod: payment,
      tatLabel: selectedItem.tat,
      tatWindowHours: selectedItem.tatHoursMax,
      remainingSeconds: selectedItem.tatHoursMax * 3600 - 45,
      physicianCredential: isTier1
        ? 'Reviewing physician identity appears on the delivered PDF'
        : 'Revealed upon Horos verification & consultant assignment',
      physicianSubCredentials: RADIOLOGIST_PROFILE.creds,
      credentialRuleNote: isTier1
        ? 'Anonymous-first Tier 1: credentials revealed on final PDF'
        : 'Tier 2 credentials revealed once assigned & on signed PDF',
      stages: [
        {
          key: 'payment',
          stepNumber: '01',
          label: 'Payment confirmation',
          status: 'completed',
          timestamp: 'Just now · PHT',
          detail: `${formatPHP(selectedItem.price)}.00 logged via ${payment}${
            paymentRef.trim() ? ` (Ref: ${paymentRef.trim()})` : ''
          }.`,
        },
        {
          key: 'verification',
          stepNumber: '02',
          label: isTier1 ? 'File verification & clock start' : 'Horos DICOM verification',
          status: isTier1 ? 'completed' : 'active',
          timestamp: 'Just now · PHT',
          detail: isTier1
            ? `${fileLabel} verified readable · ${selectedItem.tat} clock started.`
            : `${fileLabel} queued for local Horos workstation completeness check.`,
        },
        {
          key: 'assignment',
          stepNumber: '03',
          label: 'Radiologist assignment',
          status: isTier1 ? 'active' : 'pending',
          timestamp: isTier1 ? 'Routing now' : 'Pending verification',
          detail: isTier1
            ? 'In PRC-licensed consultant plain-language review queue.'
            : 'Consultant credentials reveal automatically once assigned.',
        },
        {
          key: 'delivery',
          stepNumber: '04',
          label: 'Private PDF delivery (15-min link)',
          status: 'pending',
          timestamp: `Target · ${selectedItem.tat}`,
          detail: 'Signed PDF delivered via private tracking link and email.',
        },
      ],
    };
  };

  const handleSubmit = async (mode: 'desktop' | 'mobile') => {
    const cleanEmail = patientEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Please enter a valid patient email address.');
      return;
    }
    if (!consent1 || !consent2) {
      setErrorMsg(
        'Please check both RA 10173 privacy and AI-assisted workflow consent boxes.'
      );
      return;
    }
    setErrorMsg('');
    setIsSubmitting(true);

    const caseId = `RC-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const result = await submitCaseToSupabase({
      caseCode: caseId,
      tier,
      modality: selectedItem.name,
      amountPhp: selectedItem.price,
      tatWindowHours: selectedItem.tatHoursMax,
      tatLabel: selectedItem.tat,
      patientEmail: cleanEmail,
      patientMobile: patientMobile.trim() || undefined,
      paymentMethod: payment,
      paymentReference: paymentRef.trim() || undefined,
      fileStorageKey: zipFilename.trim() || undefined,
    });

    const record = createTrackedRecord(caseId, cleanEmail);
    onCaseCreated(record);
    setSubmittedCase({
      caseId,
      email: cleanEmail,
      persistedToSupabase: result.persistedToSupabase,
      syncNote: result.errorMessage,
    });
    setIsSubmitting(false);

    if (mode === 'mobile') {
      setMobStep(5);
    }
  };

  const handleResetAndClose = () => {
    setSubmittedCase(null);
    setConsent1(false);
    setConsent2(false);
    setPaymentRef('');
    setErrorMsg('');
    onClose();
  };

  const mobStepNames = [
    'Select Service',
    'Contact & Upload',
    'Privacy & Consent',
    'Review & Pay',
    'Confirmed',
  ];
  const mobPointerLeft = [12.5, 37.5, 62.5, 87.5, 96][mobStep - 1];

  return (
    <>
      {/* =========================================================
          DESKTOP SLIDE-OVER INTAKE DRAWER (>= 768px)
      ========================================================== */}
      <div
        className={`hidden md:block fixed inset-0 z-50 bg-ink/35 transition-opacity duration-200 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden={!isOpen}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Case Intake and Submission"
        className={`hidden md:flex fixed top-0 right-0 z-50 h-full w-full max-w-[540px] bg-surface border-l border-rule flex-col transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="px-6 py-5 border-b border-hairline flex items-center justify-between shrink-0">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink font-semibold">
              Case Intake &amp; Submission
            </div>
            <div className="font-mono text-[9px] text-muted mt-1">
              [01 SERVICE] · [02 CONTACT &amp; UPLOAD] · [03 CONSENT] · [04 PAYMENT]
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 border border-rule text-ink hover:bg-tint flex items-center justify-center font-mono text-sm cursor-pointer"
            aria-label="Close drawer"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {submittedCase ? (
            <div className="py-8 space-y-5">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-signal font-semibold">
                Case Submitted
              </div>
              <h3 className="font-sans font-bold text-3xl text-ink">
                Reference Created
              </h3>
              <div className="border border-rule bg-paper p-4 font-mono text-sm space-y-1.5">
                <div>
                  Case ID: <strong className="text-ink">{submittedCase.caseId}</strong>
                </div>
                <div className="text-xs text-muted">
                  Email: {submittedCase.email}
                </div>
                <div className="text-xs text-muted">
                  Service: {selectedItem.name} ({formatPHP(selectedItem.price)}) · {payment}
                </div>
                <div className="font-mono text-[11px] pt-1 text-ink">
                  {submittedCase.persistedToSupabase
                    ? 'Database: Saved to Supabase case queue'
                    : `Session mode: Logged locally${submittedCase.syncNote ? ` (${submittedCase.syncNote})` : ''}`}
                </div>
              </div>
              <p className="text-sm text-muted leading-relaxed">
                Your turnaround countdown begins once payment and readable files are confirmed. Use your Case ID and email in{' '}
                <strong>Track my case ↗</strong>.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const { caseId, email } = submittedCase;
                    handleResetAndClose();
                    onOpenTrackWithCase(caseId, email);
                  }}
                  className="px-5 py-3 bg-ink text-paper text-xs font-medium hover:bg-ink/85 transition-colors cursor-pointer"
                >
                  Track {submittedCase.caseId} ↗
                </button>
                <button
                  type="button"
                  onClick={() => setSubmittedCase(null)}
                  className="px-5 py-3 border border-ink text-ink text-xs font-medium hover:bg-tint transition-colors cursor-pointer"
                >
                  Start another case
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* 01. Service & Modality */}
              <div className="space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted font-semibold">
                  01 / Service &amp; Modality
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['tier1', 'tier2'] as TierKey[]).map((key) => {
                    const active = tier === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onChangeTier(key)}
                        className={`px-3 py-2.5 border text-left text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-ink bg-ink text-paper'
                            : 'border-hairline bg-paper text-ink hover:border-ink'
                        }`}
                      >
                        <div className="font-bold">
                          {key === 'tier1' ? 'Tier 1' : 'Tier 2'}
                        </div>
                        <div className="text-[11px] opacity-80">
                          {SERVICE_TIERS[key].shortTitle}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {activeTierDef.items.map((item) => {
                    const active = item.id === selectedItem.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onChangeModality(item.id)}
                        className={`px-3 py-1.5 text-xs font-mono border transition-colors cursor-pointer tabular-nums ${
                          active
                            ? 'border-ink bg-paper text-ink font-semibold'
                            : 'border-hairline bg-surface text-muted hover:border-ink'
                        }`}
                      >
                        {item.name} ({formatPHP(item.price)})
                      </button>
                    );
                  })}
                </div>

                <div className="font-mono text-[11px] text-muted pt-1 tabular-nums">
                  Selected:{' '}
                  <strong className="text-ink">
                    {selectedItem.name} — {formatPHP(selectedItem.price)} · {selectedItem.tat}
                  </strong>
                </div>
              </div>

              {/* 02. Patient Contact & File Upload */}
              <div className="space-y-3 pt-4 border-t border-hairline">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted font-semibold">
                  02 / Contact &amp; File Upload
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                      Patient Email (Required) *
                    </label>
                    <input
                      type="email"
                      required
                      value={patientEmail}
                      onChange={(e) => setPatientEmail(e.target.value)}
                      placeholder="you@email.com"
                      className="w-full px-3 py-2 border border-hairline bg-paper text-sm text-ink focus:outline-none focus:border-ink"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                      Mobile (Optional)
                    </label>
                    <input
                      type="tel"
                      value={patientMobile}
                      onChange={(e) => setPatientMobile(e.target.value)}
                      placeholder="09XX XXX XXXX"
                      className="w-full px-3 py-2 border border-hairline bg-paper text-sm text-ink focus:outline-none focus:border-ink"
                    />
                  </div>
                </div>

                {/* Primary Blind Dropbox Uploader */}
                <div className="border border-rule bg-paper p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink font-semibold">
                      Step A · Blind Dropbox Uploader
                    </span>
                    <span className="font-mono text-[10px] text-muted">
                      Max 2 GB · Isolated
                    </span>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">
                    Upload your files directly to our blind Dropbox File Request (no Dropbox account needed; other patients cannot see your files).
                  </p>
                  <div className="font-mono text-[10px] text-ink bg-surface border border-hairline px-2.5 py-1.5">
                    Accepted: PDF · JPG · PNG · .ZIP · Full DICOM Folder
                  </div>
                  <a
                    href={DROPBOX_FILE_REQUEST_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setDropboxOpened(true)}
                    className="block w-full py-3 bg-ink text-paper text-center text-xs font-medium hover:bg-ink/85 transition-colors"
                  >
                    Upload Files / Folder via Blind Dropbox ↗
                  </a>
                  {dropboxOpened && (
                    <div className="border-l-2 border-amber-signal pl-3 text-[11px] text-ink leading-relaxed">
                      Dropbox uploader opened in a new tab. After uploading there, type or auto-fill the uploaded file/folder name below so we can match it to your Case ID.
                    </div>
                  )}
                </div>

                {/* Step B: Reference filename/folder for matching */}
                <div className="space-y-2 pt-1">
                  <label className="block font-mono text-[10px] uppercase text-muted">
                    Step B · Uploaded Filename or Folder Name (For Case Matching)
                  </label>
                  <input
                    type="text"
                    value={zipFilename}
                    onChange={(e) => {
                      setZipFilename(e.target.value);
                      setUploadRefSummary('');
                    }}
                    placeholder="e.g., CRUZ_CHEST.jpg, report.pdf, CRUZ_CT.zip, or DICOM/"
                    className="w-full px-3 py-2 border border-hairline bg-paper font-mono text-xs text-ink focus:outline-none focus:border-ink"
                  />
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] text-muted">
                    <span>Auto-fill name from device:</span>
                    <label className="text-ink underline underline-offset-2 hover:text-amber-signal cursor-pointer">
                      <input
                        type="file"
                        multiple
                        className="hidden"
                        onChange={(e) => handleFilesAutoFill(e.target.files)}
                        accept=".pdf,.jpg,.jpeg,.png,.zip,.dcm"
                      />
                      File(s) (.pdf, .jpg, .png, .zip)
                    </label>
                    <label className="text-ink underline underline-offset-2 hover:text-amber-signal cursor-pointer">
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => handleFolderAutoFill(e.target.files)}
                        {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
                      />
                      DICOM Folder
                    </label>
                  </div>
                  {uploadRefSummary && (
                    <div className="font-mono text-[10px] text-ink bg-paper border border-hairline px-2.5 py-1.5">
                      Matched name: {uploadRefSummary} (upload the actual file via Blind Dropbox above)
                    </div>
                  )}
                </div>
              </div>

              {/* 03. Consent Checkboxes */}
              <div className="space-y-3 pt-4 border-t border-hairline">
                <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted font-semibold">
                  03 / Consent &amp; Legal (RA 10173)
                </div>
                <label className="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent1}
                    onChange={(e) => setConsent1(e.target.checked)}
                    className="mt-0.5 accent-[#0E0E0E]"
                  />
                  <span>
                    I consent to encrypted processing, de-identification prior to assignment, and 30-day auto-deletion under the Data Privacy Act of 2012 (RA 10173).
                  </span>
                </label>
                <label className="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent2}
                    onChange={(e) => setConsent2(e.target.checked)}
                    className="mt-0.5 accent-[#0E0E0E]"
                  />
                  <span>
                    I acknowledge the AI-assisted workflow disclosure and understand this is an independent review with human radiologist sign-off, not an emergency consultation.
                  </span>
                </label>
              </div>

              {/* 04. Payment Method */}
              <div className="space-y-3 pt-4 border-t border-hairline">
                <div className="flex items-center justify-between">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted font-semibold">
                    04 / Payment Method
                  </div>
                  <span className="font-mono text-[10px] text-ink font-medium">
                    QR Ph · Low-fee default
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  {PAYMENT_METHODS.map((method) => {
                    const active = payment === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPayment(method)}
                        className={`px-3 py-2.5 border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-ink bg-paper font-medium text-ink'
                            : 'border-hairline bg-surface text-muted hover:border-ink'
                        }`}
                      >
                        {method === 'QR Ph'
                          ? 'QR Ph (Default)'
                          : method === 'Card'
                          ? 'Credit / Debit Card'
                          : method}
                      </button>
                    );
                  })}
                </div>

                {payment !== 'Card' ? (
                  <QrPhPreview
                    totalAmount={selectedItem.price}
                    method={payment}
                    paymentRef={paymentRef}
                    onChangeRef={setPaymentRef}
                  />
                ) : (
                  <div className="border border-hairline bg-paper p-3.5 text-xs text-muted leading-relaxed">
                    <strong className="text-ink">Card Payment Invoice:</strong> After your files pass our completeness check, we will email a secure card checkout link for{' '}
                    <strong className="text-ink">{formatPHP(selectedItem.price)}</strong>.
                  </div>
                )}
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="border border-ink bg-tint px-3.5 py-2.5 text-xs text-ink font-medium"
                >
                  {errorMsg}
                </div>
              )}
            </>
          )}
        </div>

        {!submittedCase && (
          <div className="px-6 py-4 border-t border-hairline bg-paper shrink-0">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit('desktop')}
              className="w-full py-3.5 bg-ink text-paper text-sm font-medium rounded-none hover:bg-ink/85 transition-colors cursor-pointer tabular-nums disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting
                ? 'Submitting Case...'
                : `Submit Case & Assign Radiologist (${formatPHP(selectedItem.price)}) →`}
            </button>
            <div className="text-center font-mono text-[10px] text-muted mt-2">
              Clock starts once payment &amp; readable files are confirmed.
            </div>
          </div>
        )}
      </aside>

      {/* =========================================================
          MOBILE FULL-SCREEN 4-STEP RULER FLOW (< 768px)
      ========================================================== */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Case Intake"
          className="md:hidden fixed inset-0 z-50 bg-paper flex flex-col"
        >
          <div className="px-4 h-14 border-b border-rule flex items-center justify-between shrink-0">
            <span className="font-sans font-semibold tracking-[0.22em] text-sm text-ink">
              RADCLEAR
            </span>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="font-mono text-xs text-ink underline underline-offset-2 py-2 px-1"
            >
              Close ✕
            </button>
          </div>

          <div className="px-4 pt-4 pb-3 border-b border-hairline bg-surface shrink-0">
            <div className="ruler-track">
              <div
                className="ruler-pointer"
                style={{ left: `${mobPointerLeft}%` }}
              />
            </div>
            <div className="flex items-center justify-between mt-2 font-mono text-[10px] uppercase tracking-wider text-muted">
              <span className="text-ink font-semibold">
                {mobStep <= 4 ? `Step ${mobStep} of 4` : 'Submitted'}
              </span>
              <span>{mobStepNames[mobStep - 1]}</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-6">
            {mobStep === 1 && (
              <div className="space-y-4">
                <h2 className="font-sans font-bold text-3xl text-ink tracking-tight">
                  Choose service
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  {(['tier1', 'tier2'] as TierKey[]).map((key) => {
                    const active = tier === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => onChangeTier(key)}
                        className={`p-3 border text-left text-xs ${
                          active
                            ? 'border-ink bg-ink text-paper'
                            : 'border-hairline bg-paper text-ink'
                        }`}
                      >
                        <div className="font-bold">
                          {key === 'tier1' ? 'Tier 1' : 'Tier 2'}
                        </div>
                        <div className="opacity-80">{SERVICE_TIERS[key].shortTitle}</div>
                      </button>
                    );
                  })}
                </div>
                <div className="divide-y divide-hairline border-t border-b border-hairline">
                  {activeTierDef.items.map((item) => {
                    const active = item.id === selectedItem.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onChangeModality(item.id)}
                        className={`w-full py-3.5 flex items-center justify-between text-left ${
                          active
                            ? 'text-ink font-semibold underline decoration-[#DF9E23] underline-offset-4'
                            : 'text-muted'
                        }`}
                      >
                        <span className="text-sm pr-3">{item.name}</span>
                        <span className="font-mono text-sm tabular-nums shrink-0">
                          {formatPHP(item.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {mobStep === 2 && (
              <div className="space-y-4">
                <h2 className="font-sans font-bold text-3xl text-ink tracking-tight">
                  Contact &amp; upload
                </h2>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                    Patient Email *
                  </label>
                  <input
                    type="email"
                    value={patientEmail}
                    onChange={(e) => setPatientEmail(e.target.value)}
                    placeholder="you@email.com"
                    className="w-full px-3 py-2.5 border border-hairline bg-surface text-sm text-ink focus:outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                    Mobile (Optional)
                  </label>
                  <input
                    type="tel"
                    value={patientMobile}
                    onChange={(e) => setPatientMobile(e.target.value)}
                    placeholder="09XX XXX XXXX"
                    className="w-full px-3 py-2.5 border border-hairline bg-surface text-sm text-ink focus:outline-none focus:border-ink"
                  />
                </div>

                <div className="border border-rule bg-surface p-4 space-y-3">
                  <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink font-semibold">
                    Step A · Primary Blind Dropbox Uploader
                  </div>
                  <p className="text-xs text-muted leading-relaxed">
                    Accepted: <strong>PDF, JPG, PNG, .ZIP, or DICOM Folder</strong> (max 2 GB). No Dropbox account needed.
                  </p>
                  <a
                    href={DROPBOX_FILE_REQUEST_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setDropboxOpened(true)}
                    className="block w-full py-3 bg-ink text-paper text-center text-xs font-medium"
                  >
                    Upload Files / Folder via Blind Dropbox ↗
                  </a>
                  {dropboxOpened && (
                    <div className="border-l-2 border-amber-signal pl-3 text-[11px] text-ink leading-relaxed">
                      Dropbox opened in a new tab. Enter or auto-fill your uploaded filename below so we match it to your Case ID.
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="block font-mono text-[10px] uppercase text-muted">
                    Step B · Uploaded Filename / Folder (For Matching)
                  </label>
                  <input
                    type="text"
                    value={zipFilename}
                    onChange={(e) => {
                      setZipFilename(e.target.value);
                      setUploadRefSummary('');
                    }}
                    placeholder="e.g., CRUZ_CHEST.jpg, report.pdf, or DICOM/"
                    className="w-full px-3 py-2.5 border border-hairline bg-surface font-mono text-xs text-ink focus:outline-none focus:border-ink"
                  />
                  <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-muted">
                    <label className="text-ink underline underline-offset-2 cursor-pointer">
                      <input
                        type="file"
                        multiple
                        className="hidden"
                        onChange={(e) => handleFilesAutoFill(e.target.files)}
                        accept=".pdf,.jpg,.jpeg,.png,.zip,.dcm"
                      />
                      Auto-fill file(s) name
                    </label>
                    <label className="text-ink underline underline-offset-2 cursor-pointer">
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => handleFolderAutoFill(e.target.files)}
                        {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
                      />
                      Auto-fill folder name
                    </label>
                  </div>
                  {uploadRefSummary && (
                    <div className="font-mono text-[10px] text-ink bg-surface border border-hairline px-2.5 py-1.5">
                      {uploadRefSummary}
                    </div>
                  )}
                </div>
              </div>
            )}

            {mobStep === 3 && (
              <div className="space-y-4">
                <h2 className="font-sans font-bold text-3xl text-ink tracking-tight">
                  Privacy &amp; consent
                </h2>
                <label className="flex items-start gap-3 p-4 border border-hairline bg-surface text-xs text-muted leading-relaxed">
                  <input
                    type="checkbox"
                    checked={consent1}
                    onChange={(e) => setConsent1(e.target.checked)}
                    className="mt-0.5 accent-[#0E0E0E]"
                  />
                  <span>
                    I consent to encrypted processing, de-identification, and 30-day auto-deletion under RA 10173 (Data Privacy Act of 2012).
                  </span>
                </label>
                <label className="flex items-start gap-3 p-4 border border-hairline bg-surface text-xs text-muted leading-relaxed">
                  <input
                    type="checkbox"
                    checked={consent2}
                    onChange={(e) => setConsent2(e.target.checked)}
                    className="mt-0.5 accent-[#0E0E0E]"
                  />
                  <span>
                    I acknowledge the AI-assisted drafting disclosure and understand this is an independent review, not for medical emergencies.
                  </span>
                </label>
              </div>
            )}

            {mobStep === 4 && (
              <div className="space-y-5">
                <h2 className="font-sans font-bold text-3xl text-ink tracking-tight">
                  Review and pay
                </h2>
                <div className="border-t border-b border-hairline py-4 flex items-end justify-between">
                  <div>
                    <div className="text-sm font-medium text-ink">
                      {activeTierDef.shortTitle}
                    </div>
                    <div className="text-xs text-muted">{selectedItem.name}</div>
                    <div className="font-mono text-[10px] text-muted mt-0.5">
                      {selectedItem.tat}
                    </div>
                  </div>
                  <div className="font-sans font-bold text-3xl text-ink tabular-nums">
                    {formatPHP(selectedItem.price)}
                  </div>
                </div>

                <div className="divide-y divide-hairline border-t border-b border-hairline">
                  {PAYMENT_METHODS.map((method) => (
                    <label
                      key={method}
                      className="flex items-center justify-between py-3.5 px-2 cursor-pointer"
                    >
                      <span className="flex items-center gap-3 text-sm font-medium text-ink">
                        <input
                          type="radio"
                          name="mobPay"
                          value={method}
                          checked={payment === method}
                          onChange={() => setPayment(method)}
                          className="accent-[#0E0E0E]"
                        />
                        {method === 'Card' ? 'Credit or debit card' : method}
                      </span>
                      {method === 'QR Ph' && (
                        <span className="font-mono text-[10px] text-amber-signal font-semibold">
                          Default
                        </span>
                      )}
                    </label>
                  ))}
                </div>

                {payment !== 'Card' ? (
                  <QrPhPreview
                    totalAmount={selectedItem.price}
                    method={payment}
                    paymentRef={paymentRef}
                    onChangeRef={setPaymentRef}
                  />
                ) : (
                  <div className="border border-hairline bg-surface p-3.5 text-xs text-muted leading-relaxed">
                    <strong className="text-ink">Card Payment Invoice:</strong> After your files pass completeness verification, we will email a secure card payment link for{' '}
                    <strong className="text-ink">{formatPHP(selectedItem.price)}</strong>.
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="border border-ink bg-tint px-3 py-2 text-xs text-ink"
                  >
                    {errorMsg}
                  </div>
                )}
              </div>
            )}

            {mobStep === 5 && submittedCase && (
              <div className="space-y-4 py-6">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-signal font-semibold">
                  Case Submitted
                </div>
                <h2 className="font-sans font-bold text-3xl text-ink">
                  Reference Ready
                </h2>
                <div className="border border-rule bg-surface p-4 font-mono text-sm space-y-1">
                  <div>
                    Case ID: <strong className="text-ink">{submittedCase.caseId}</strong>
                  </div>
                  <div className="text-xs text-muted">
                    Email: {submittedCase.email}
                  </div>
                  <div className="text-xs text-muted">
                    {selectedItem.name} · {formatPHP(selectedItem.price)} ({payment})
                  </div>
                  <div className="font-mono text-[11px] pt-1 text-ink">
                    {submittedCase.persistedToSupabase
                      ? 'Database: Saved to Supabase'
                      : 'Session mode: Logged locally'}
                  </div>
                </div>
                <p className="text-sm text-muted leading-relaxed">
                  Use your Case ID and email in <strong>Track my case ↗</strong> to check live status and credential reveal.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const { caseId, email } = submittedCase;
                    handleResetAndClose();
                    onOpenTrackWithCase(caseId, email);
                  }}
                  className="w-full py-3.5 bg-ink text-paper text-sm font-medium"
                >
                  Track {submittedCase.caseId} ↗
                </button>
              </div>
            )}
          </div>

          {mobStep <= 4 && (
            <div className="px-4 py-4 border-t border-hairline bg-surface flex items-center gap-3 shrink-0">
              {mobStep > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setMobStep((prev) =>
                      prev > 1 ? ((prev - 1) as 1 | 2 | 3 | 4) : prev
                    );
                  }}
                  className="px-4 py-3.5 border border-ink text-ink text-sm font-medium"
                >
                  Back
                </button>
              )}
              <button
                type="button"
                disabled={mobStep === 4 && isSubmitting}
                onClick={() => {
                  if (mobStep === 4) {
                    handleSubmit('mobile');
                  } else {
                    setErrorMsg('');
                    setMobStep((prev) => (prev + 1) as 1 | 2 | 3 | 4);
                  }
                }}
                className="flex-1 py-3.5 bg-ink text-paper text-sm font-medium disabled:opacity-60"
              >
                {mobStep === 4
                  ? isSubmitting
                    ? 'Submitting...'
                    : `Submit & Pay (${formatPHP(selectedItem.price)}) ↗`
                  : 'Continue →'}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
