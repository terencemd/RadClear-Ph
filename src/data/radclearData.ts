export type TierKey = 'tier1' | 'tier2';

export type PaymentMethod = 'QR Ph' | 'GCash' | 'Maya' | 'Card';

export interface ModalityOption {
  id: string;
  name: string;
  price: number;
  tat: string;
  tatHoursMax: number;
  note?: string;
}

export interface TierDefinition {
  key: TierKey;
  title: string;
  shortTitle: string;
  subtitle: string;
  tatBadge: string;
  footerNote: string;
  items: ModalityOption[];
}

export const RADIOLOGIST_PROFILE = {
  name: 'Terence Aaron Burgo, MD, FPCR, FCTMRISP',
  creds:
    'PRC-Licensed Medical Doctor · Certified Radiologist · Fellow, Philippine College of Radiology (FPCR) · Fellow, CT-MRI Society of the Philippines (FCTMRISP)',
};

export const SERVICE_TIERS: Record<TierKey, TierDefinition> = {
  tier1: {
    key: 'tier1',
    title: 'Tier 1 — Report Interpretation',
    shortTitle: 'Report Summary',
    subtitle: 'Plain-language PDF summary of your written report',
    tatBadge: '6–12 hrs',
    footerNote:
      'Click any row to start intake · Reviewing physician identity appears on the delivered PDF.',
    items: [
      { id: 't1-xray', name: 'X-ray report', price: 50, tat: '6–12 hrs', tatHoursMax: 12 },
      { id: 't1-us', name: 'Ultrasound report', price: 100, tat: '6–12 hrs', tatHoursMax: 12 },
      { id: 't1-mammo', name: 'Mammogram report', price: 100, tat: '6–12 hrs', tatHoursMax: 12 },
      { id: 't1-ct', name: 'Single CT/MRI report', price: 400, tat: '6–12 hrs', tatHoursMax: 12 },
      {
        id: 't1-complex',
        name: 'Multi-region/complex report',
        price: 600,
        tat: '6–12 hrs',
        tatHoursMax: 12,
      },
    ],
  },
  tier2: {
    key: 'tier2',
    title: 'Tier 2 — Full Second Opinion',
    shortTitle: 'Second Opinion',
    subtitle: 'Independent DICOM image review from your CD / scans',
    tatBadge: 'Under 24 hrs',
    footerNote: 'Full physician credentials revealed only once assigned & on signed PDF.',
    items: [
      { id: 't2-xray', name: 'X-ray images', price: 100, tat: 'Under 24 hrs', tatHoursMax: 24 },
      { id: 't2-us', name: 'Ultrasound images', price: 200, tat: 'Under 24 hrs', tatHoursMax: 24 },
      { id: 't2-ct', name: 'Single CT/MRI scan', price: 750, tat: 'Under 24 hrs', tatHoursMax: 24 },
      {
        id: 't2-complex',
        name: 'Complex/contrast/multi-study',
        price: 1000,
        tat: '24–36 hrs',
        tatHoursMax: 36,
        note: '24–36 hrs turnaround',
      },
    ],
  },
};

export interface WorkflowStep {
  num: string;
  title: string;
  description: string;
}

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    num: '01 / Upload',
    title: 'Choose tier & files',
    description:
      'Select Tier 1 or Tier 2 and upload your written PDF report or drop your zipped hospital CD into our blind Dropbox File Request link.',
  },
  {
    num: '02 / Verify',
    title: 'TAT clock starts',
    description:
      'Studies are verified locally on a dedicated Horos workstation. Your turnaround clock starts only after readable files and payment are confirmed.',
  },
  {
    num: '03 / Assign',
    title: 'Consultant matching',
    description:
      'Your case is routed directly to a PRC-licensed consultant radiologist by modality. Physician credentials appear on your Tier 1 PDF and upon Tier 2 assignment.',
  },
  {
    num: '04 / Deliver',
    title: 'Private PDF link',
    description:
      'Receive your signed PDF via private tracking link (15-min signed URL). Raw DICOM zips are deleted after delivery and PDFs purged after 30 days.',
  },
];

export interface AiTransparencyPoint {
  num: string;
  title: string;
  description: string;
}

export const AI_TRANSPARENCY_POINTS: AiTransparencyPoint[] = [
  {
    num: '01 · Where AI Assists',
    title: 'De-identification & formatting',
    description:
      'Automated de-identification checks, structured formatting, and plain-language drafting support to speed up Tier 1 clarity.',
  },
  {
    num: '02 · Human Oversight',
    title: 'Consultant sign-off',
    description:
      '100% of diagnostic image interpretation, clinical judgment, and final report sign-off stay exclusively with a PRC-licensed consultant radiologist.',
  },
  {
    num: '03 · Privacy Protection',
    title: 'Strict RA 10173 safeguards',
    description:
      'Names, birthdates, and hospital IDs are stripped prior to any drafting support. Uploaded files are permanently auto-deleted after 30 days.',
  },
];

export interface DicomGuideStep {
  step: string;
  title: string;
  body: string;
}

export const DICOM_GUIDE_STEPS: DicomGuideStep[] = [
  {
    step: 'STEP 01',
    title: 'Prepare files or CD',
    body: 'Have a written report photo/PDF (.pdf, .jpg, .png) or open your hospital disc and locate the DICOM / IMAGES folder.',
  },
  {
    step: 'STEP 02',
    title: 'Copy complete folder',
    body: 'For CD studies, copy the full DICOM or IMAGES folder onto your computer so no slices or series are left behind.',
  },
  {
    step: 'STEP 03',
    title: 'Upload Folder or .ZIP',
    body: 'In Blind Dropbox, drop your .pdf/.jpg/.png, your whole DICOM folder directly, or right-click → Compress to .zip first.',
  },
  {
    step: 'STEP 04',
    title: 'Match with Case Intake',
    body: 'Name your file/folder (e.g., CRUZ_CTCHEST_20261218.zip) and log that exact name inside your case intake form.',
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: '1. When does the turnaround clock start?',
    answer:
      'Your turnaround clock starts only after both (a) payment confirmation and (b) verification in Horos that your uploaded report or DICOM files are complete and readable. If a file is corrupted or incomplete, the clock pauses until a replacement is provided.',
  },
  {
    question: '2. What file formats can I upload (JPG, PNG, PDF, ZIP, or DICOM folder)?',
    answer:
      'Our blind Dropbox uploader accepts .pdf, .jpg, and .png files (ideal for written reports or film photos), as well as compressed .zip archives or an entire unzipped DICOM/IMAGES folder copied from your hospital CD.',
  },
  {
    question: '3. What if my zipped study is larger than 2 GB?',
    answer:
      'Most routine CT and MRI studies fit comfortably under 2 GB. If you have a multi-phase CT or large study over 2 GB, submit your intake request and mention the file size—we will provide a one-time alternative upload link.',
  },
  {
    question: '4. When and how do I pay?',
    answer:
      'We accept QR Ph (default), GCash, Maya, and credit/debit cards. Payment is finalized only after acceptance and file-completeness review, so you never pay blindly for unreadable files.',
  },
  {
    question: '5. How is my data protected under RA 10173?',
    answer:
      'Uploads use a blind, isolated Dropbox File Request link so no other patient can see your files. Case tracking requires both Case ID and email under Row-Level Security (RLS). Delivered PDFs use temporary 15-minute signed URLs, raw DICOM zips are deleted after delivery, and stored PDFs are permanently auto-deleted after 30 days.',
  },
  {
    question: '6. What if I am located outside the Philippines?',
    answer:
      'Formal signed diagnostic second opinions are strictly limited to Philippine-based patients in accordance with PRC licensure scope. Overseas inquiries are accepted strictly for non-diagnostic educational report explanations to help you prepare questions for your local doctor.',
  },
  {
    question: '7. Which imaging modalities are supported?',
    answer:
      'RadClear PH supports X-Ray, Ultrasound, Mammography, CT Scan, and MRI studies. Including prior reports or comparison studies improves diagnostic context.',
  },
  {
    question: '8. Can I use RadClear PH for an emergency?',
    answer:
      'No. RadClear PH is a non-emergent, asynchronous review service. If you have chest pain, stroke symptoms, severe trauma, or acute shortness of breath, go immediately to the nearest Emergency Room.',
  },
  {
    question: '9. How is AI used and who signs off on my report?',
    answer:
      'AI-assisted tools are used strictly for de-identification checks, formatting, and plain-language drafting support after stripping personal identifiers. 100% of diagnostic image interpretation and final sign-off are performed exclusively by a PRC-licensed consultant radiologist.',
  },
  {
    question: '10. Does a second opinion replace my attending physician?',
    answer:
      'No. Imaging findings must always be correlated with your physical exam, symptoms, and lab results. Always bring your RadClear PH report back to your attending physician to guide treatment decisions.',
  },
];

export type TimelineStageStatus = 'completed' | 'active' | 'pending';

export interface TimelineStage {
  key: 'payment' | 'verification' | 'assignment' | 'delivery';
  stepNumber: string;
  label: string;
  status: TimelineStageStatus;
  timestamp: string;
  detail: string;
}

export interface TrackedCaseRecord {
  caseId: string;
  patientEmail: string;
  status: 'pending_verification' | 'under_review' | 'delivered';
  statusHeadline: string;
  tierKey: TierKey;
  tierLabel: string;
  modalityName: string;
  price: number;
  paymentMethod: PaymentMethod;
  tatLabel: string;
  tatWindowHours: number;
  remainingSeconds: number;
  physicianCredential: string;
  physicianSubCredentials: string;
  credentialRuleNote: string;
  hasSamplePdfPreview?: boolean;
  reportPdfKey?: string;
  stages: TimelineStage[];
}

export const INITIAL_TRACKED_CASES: Record<string, TrackedCaseRecord> = {
  'RC-2026-8412': {
    caseId: 'RC-2026-8412',
    patientEmail: 'demo@radclear.ph',
    status: 'under_review',
    statusHeadline: 'Under Consultant Review · Clock Active',
    tierKey: 'tier2',
    tierLabel: 'Tier 2 — Full Second Opinion',
    modalityName: 'Single CT/MRI scan',
    price: 750,
    paymentMethod: 'QR Ph',
    tatLabel: 'Under 24 hrs',
    tatWindowHours: 24,
    remainingSeconds: 13 * 3600 + 42 * 60 + 18,
    physicianCredential: RADIOLOGIST_PROFILE.name,
    physicianSubCredentials: RADIOLOGIST_PROFILE.creds,
    credentialRuleNote: 'Tier 2 full credentials revealed upon case assignment',
    stages: [
      {
        key: 'payment',
        stepNumber: '01',
        label: 'Payment confirmation',
        status: 'completed',
        timestamp: 'Dec 17 · 08:14 PHT',
        detail: '₱750.00 settled via QR Ph (Ref #QRP-994210).',
      },
      {
        key: 'verification',
        stepNumber: '02',
        label: 'File verification in Horos & clock start',
        status: 'completed',
        timestamp: 'Dec 17 · 08:29 PHT',
        detail: '124 DICOM slices verified readable · Identifiers stripped · 24h TAT clock started.',
      },
      {
        key: 'assignment',
        stepNumber: '03',
        label: 'Radiologist assignment',
        status: 'active',
        timestamp: 'Dec 17 · 09:05 PHT',
        detail: `Assigned to ${RADIOLOGIST_PROFILE.name}. Active diagnostic review.`,
      },
      {
        key: 'delivery',
        stepNumber: '04',
        label: 'Private PDF delivery (15-min link)',
        status: 'pending',
        timestamp: 'Target · Under 24 hrs',
        detail: 'Signed PDF report will be delivered via private tracking link and email.',
      },
    ],
  },
  'RC-2026-1024': {
    caseId: 'RC-2026-1024',
    patientEmail: 'tier1@radclear.ph',
    status: 'delivered',
    statusHeadline: 'Delivered · Signed PDF Ready',
    tierKey: 'tier1',
    tierLabel: 'Tier 1 — Report Interpretation',
    modalityName: 'X-ray report',
    price: 50,
    paymentMethod: 'QR Ph',
    tatLabel: '6–12 hrs',
    tatWindowHours: 12,
    remainingSeconds: 0,
    physicianCredential: RADIOLOGIST_PROFILE.name,
    physicianSubCredentials: RADIOLOGIST_PROFILE.creds,
    credentialRuleNote: 'Tier 1 physician identity revealed on delivered PDF',
    hasSamplePdfPreview: true,
    stages: [
      {
        key: 'payment',
        stepNumber: '01',
        label: 'Payment confirmation',
        status: 'completed',
        timestamp: 'Dec 17 · 09:10 PHT',
        detail: '₱50.00 settled via QR Ph.',
      },
      {
        key: 'verification',
        stepNumber: '02',
        label: 'File verification & clock start',
        status: 'completed',
        timestamp: 'Dec 17 · 09:18 PHT',
        detail: 'Written report PDF verified legible · De-identified · 6–12h clock started.',
      },
      {
        key: 'assignment',
        stepNumber: '03',
        label: 'Radiologist sign-off',
        status: 'completed',
        timestamp: 'Dec 17 · 13:40 PHT',
        detail: `Plain-language explanation verified and signed by ${RADIOLOGIST_PROFILE.name}.`,
      },
      {
        key: 'delivery',
        stepNumber: '04',
        label: 'Private PDF delivered',
        status: 'completed',
        timestamp: 'Dec 17 · 13:42 PHT',
        detail: 'Completed in 4h 24m. Preview the signed Tier 1 PDF specimen below.',
      },
    ],
  },
};

export function formatPHP(amount: number): string {
  return `₱${amount.toLocaleString('en-PH')}`;
}
