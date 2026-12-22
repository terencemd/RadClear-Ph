import { createClient } from '@supabase/supabase-js';
import {
  PaymentMethod,
  RADIOLOGIST_PROFILE,
  SERVICE_TIERS,
  TierKey,
  TimelineStage,
  TrackedCaseRecord,
  formatPHP,
} from '../data/radclearData';

const RAW_SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://prfbzvqbgtvhnexcovpn.supabase.co';
const SUPABASE_URL = RAW_SUPABASE_URL.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_dHrJawKygdjZY2AkrRSBFQ_AH4-YzKS';

export const DROPBOX_FILE_REQUEST_URL =
  import.meta.env.VITE_DROPBOX_FILE_REQUEST_URL ||
  'https://www.dropbox.com/request/4v7f113vq6hl2rezajpy';

export const STORAGE_BUCKET = 'radclear-reports';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export interface SubmitCasePayload {
  caseCode: string;
  tier: TierKey;
  modality: string;
  amountPhp: number;
  tatWindowHours: number;
  tatLabel: string;
  patientEmail: string;
  patientMobile?: string;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  fileStorageKey?: string;
}

export async function submitCaseToSupabase(payload: SubmitCasePayload): Promise<{
  persistedToSupabase: boolean;
  errorMessage?: string;
}> {
  try {
    const initialStatus =
      payload.tier === 'tier2' ? 'pending_verification' : 'under_review';
    const paymentLabel = payload.paymentReference?.trim()
      ? `${payload.paymentMethod} · Ref ${payload.paymentReference.trim()}`
      : payload.paymentMethod;
    const { error } = await supabase.from('cases').insert({
      case_code: payload.caseCode,
      tier: payload.tier,
      modality: payload.modality,
      amount_php: payload.amountPhp,
      patient_email: payload.patientEmail.toLowerCase(),
      patient_mobile: payload.patientMobile || null,
      payment_method: paymentLabel,
      file_storage_key: payload.fileStorageKey || null,
      status: initialStatus,
      assigned_physician:
        payload.tier === 'tier1' ? RADIOLOGIST_PROFILE.name : null,
      physician_creds:
        payload.tier === 'tier1' ? RADIOLOGIST_PROFILE.creds : null,
      consent_privacy: true,
      consent_ai: true,
    });

    if (error) {
      return { persistedToSupabase: false, errorMessage: error.message };
    }
    void triggerEmailNotification({
      event: 'case_submitted',
      caseCode: payload.caseCode,
      patientEmail: payload.patientEmail.toLowerCase(),
    });
    return { persistedToSupabase: true };
  } catch (err) {
    return {
      persistedToSupabase: false,
      errorMessage: err instanceof Error ? err.message : 'Network error',
    };
  }
}

export interface SubmitB2BPayload {
  clinicName: string;
  monthlyVolume: string;
  preferredTat: string;
  contactName: string;
  workEmail: string;
  contactPhone: string;
  modalityMix?: string;
}

export async function submitB2BToSupabase(payload: SubmitB2BPayload): Promise<{
  persistedToSupabase: boolean;
  errorMessage?: string;
}> {
  try {
    const { error } = await supabase.from('b2b_inquiries').insert({
      clinic_name: payload.clinicName,
      work_email: payload.workEmail,
      monthly_volume: payload.monthlyVolume,
      preferred_tat: payload.preferredTat,
      contact_name: payload.contactName,
      contact_phone: payload.contactPhone,
      modality_mix: payload.modalityMix || 'General Radiology',
    });

    if (error) {
      return { persistedToSupabase: false, errorMessage: error.message };
    }
    void triggerEmailNotification({
      event: 'b2b_inquiry',
      clinicName: payload.clinicName,
      workEmail: payload.workEmail.toLowerCase(),
    });
    return { persistedToSupabase: true };
  } catch (err) {
    return {
      persistedToSupabase: false,
      errorMessage: err instanceof Error ? err.message : 'Network error',
    };
  }
}

interface SupabaseTrackedRow {
  case_code: string;
  patient_email: string;
  tier: TierKey;
  modality: string;
  amount_php: number;
  payment_method: PaymentMethod;
  status: 'pending_verification' | 'under_review' | 'delivered';
  assigned_physician: string | null;
  physician_creds: string | null;
  report_pdf_key: string | null;
  created_at: string;
  verified_at: string | null;
  delivered_at: string | null;
}

function formatPhtTimestamp(iso: string | null): string {
  if (!iso) return 'Pending';
  try {
    return (
      new Date(iso).toLocaleString('en-PH', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'Asia/Manila',
      }) + ' PHT'
    );
  } catch {
    return 'Logged';
  }
}

function mapSupabaseRowToTrackedRecord(row: SupabaseTrackedRow): TrackedCaseRecord {
  const tierDef = SERVICE_TIERS[row.tier] ?? SERVICE_TIERS.tier2;
  const matchedModality = tierDef.items.find((i) => i.name === row.modality);
  const tatHoursMax = matchedModality?.tatHoursMax ?? (row.tier === 'tier1' ? 12 : 24);
  const tatLabel = matchedModality?.tat ?? tierDef.tatBadge;

  const clockAnchorIso = row.verified_at || row.created_at;
  const elapsedSec = Math.max(
    0,
    Math.floor((Date.now() - new Date(clockAnchorIso).getTime()) / 1000)
  );
  const remainingSeconds =
    row.status === 'delivered'
      ? 0
      : Math.max(0, tatHoursMax * 3600 - elapsedSec);

  const isVerified = row.status !== 'pending_verification' || Boolean(row.verified_at);
  const isDelivered = row.status === 'delivered';

  const stages: TimelineStage[] = [
    {
      key: 'payment',
      stepNumber: '01',
      label: 'Payment confirmation',
      status: 'completed',
      timestamp: formatPhtTimestamp(row.created_at),
      detail: `${formatPHP(row.amount_php)}.00 logged via ${row.payment_method}.`,
    },
    {
      key: 'verification',
      stepNumber: '02',
      label:
        row.tier === 'tier1'
          ? 'File verification & clock start'
          : 'Horos DICOM verification',
      status: isVerified ? 'completed' : 'active',
      timestamp: isVerified
        ? formatPhtTimestamp(row.verified_at || row.created_at)
        : 'In progress',
      detail: isVerified
        ? `Files verified readable · ${tatLabel} clock started.`
        : 'Queued for local Horos workstation completeness check.',
    },
    {
      key: 'assignment',
      stepNumber: '03',
      label: 'Radiologist assignment',
      status: isDelivered ? 'completed' : isVerified ? 'active' : 'pending',
      timestamp: row.assigned_physician ? 'Assigned' : 'Pending',
      detail: row.assigned_physician
        ? `Assigned to ${row.assigned_physician}.`
        : 'Consultant credentials reveal upon assignment.',
    },
    {
      key: 'delivery',
      stepNumber: '04',
      label: 'Private PDF delivery (15-min link)',
      status: isDelivered ? 'completed' : 'pending',
      timestamp: isDelivered
        ? formatPhtTimestamp(row.delivered_at)
        : `Target · ${tatLabel}`,
      detail: isDelivered
        ? 'Signed PDF ready for secure download.'
        : 'Signed PDF delivered via private tracking link and email.',
    },
  ];

  return {
    caseId: row.case_code,
    patientEmail: row.patient_email,
    status: row.status,
    statusHeadline:
      row.status === 'delivered'
        ? 'Delivered · Signed PDF Ready'
        : row.status === 'under_review'
        ? 'Under Consultant Review · Clock Active'
        : 'Pending Horos Verification',
    tierKey: row.tier,
    tierLabel: tierDef.title,
    modalityName: row.modality,
    price: row.amount_php,
    paymentMethod: row.payment_method,
    tatLabel,
    tatWindowHours: tatHoursMax,
    remainingSeconds,
    physicianCredential:
      row.assigned_physician ||
      (row.tier === 'tier1'
        ? 'Reviewing physician identity appears on the delivered PDF'
        : 'Revealed upon Horos verification & assignment'),
    physicianSubCredentials: row.physician_creds || RADIOLOGIST_PROFILE.creds,
    credentialRuleNote:
      row.tier === 'tier1'
        ? 'Tier 1 physician identity revealed on delivered PDF'
        : 'Tier 2 full credentials revealed upon case assignment',
    reportPdfKey: row.report_pdf_key ?? undefined,
    stages,
  };
}

export async function lookupCaseFromSupabase(
  caseCode: string,
  email: string
): Promise<{
  record: TrackedCaseRecord | null;
  rpcAvailable: boolean;
}> {
  const cleanCode = caseCode.trim().toUpperCase();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanCode || !cleanEmail) {
    return { record: null, rpcAvailable: true };
  }

  // 1. Primary: Dual-factor header-scoped view (track_case_view)
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/track_case_view?select=*&limit=1`, {
      method: 'GET',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        Accept: 'application/json',
        'x-case-code': cleanCode,
        'x-patient-email': cleanEmail,
      },
    });
    if (res.ok) {
      const rows = (await res.json()) as SupabaseTrackedRow[];
      if (Array.isArray(rows) && rows.length > 0) {
        return {
          record: mapSupabaseRowToTrackedRecord(rows[0]),
          rpcAvailable: true,
        };
      }
      return { record: null, rpcAvailable: true };
    }
  } catch {
    // Fall through to RPC lookup if view is not yet created
  }

  // 2. Fallback: Optional track_case RPC function
  try {
    const { data, error } = await supabase.rpc('track_case', {
      p_case_code: cleanCode,
      p_email: cleanEmail,
    });

    if (error) {
      return { record: null, rpcAvailable: false };
    }

    const row = Array.isArray(data)
      ? (data[0] as SupabaseTrackedRow | undefined)
      : (data as SupabaseTrackedRow | null);

    if (!row || !row.case_code) {
      return { record: null, rpcAvailable: true };
    }

    return { record: mapSupabaseRowToTrackedRecord(row), rpcAvailable: true };
  } catch {
    return { record: null, rpcAvailable: false };
  }
}

function isSafeHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeStorageSegment(input: string): string {
  return input.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48) || 'CASE';
}

function encodeStoragePath(path: string): string {
  return path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export async function createSignedReportUrl(
  pdfKey: string,
  caseCode?: string,
  patientEmail?: string
): Promise<{
  signedUrl?: string;
  errorMessage?: string;
}> {
  const cleanKey = pdfKey.replace(/^\/+/, '');
  if (!cleanKey || cleanKey.includes('..')) {
    return { errorMessage: 'Invalid report file path.' };
  }

  // Patient flow: pass dual-factor headers so Storage RLS verifies ownership before signing
  if (caseCode && patientEmail) {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/storage/v1/object/sign/${STORAGE_BUCKET}/${encodeStoragePath(cleanKey)}`,
        {
          method: 'POST',
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
            'x-case-code': caseCode.trim().toUpperCase(),
            'x-patient-email': patientEmail.trim().toLowerCase(),
          },
          body: JSON.stringify({ expiresIn: 900 }),
        }
      );

      if (res.ok) {
        const json = (await res.json()) as { signedURL?: string; signedUrl?: string };
        const rawPath = json.signedURL || json.signedUrl;
        if (rawPath) {
          const fullUrl = rawPath.startsWith('http')
            ? rawPath
            : `${SUPABASE_URL}/storage/v1${rawPath.startsWith('/') ? '' : '/'}${rawPath}`;
          if (isSafeHttpsUrl(fullUrl)) {
            return { signedUrl: fullUrl };
          }
        }
      }
    } catch {
      // Fall through to standard SDK sign call
    }
  }

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(cleanKey, 900);
  if (error || !data?.signedUrl || !isSafeHttpsUrl(data.signedUrl)) {
    return {
      errorMessage:
        error?.message ||
        'Unable to generate 15-minute signed URL. Confirm Storage policies are applied in Supabase.',
    };
  }
  return { signedUrl: data.signedUrl };
}

/* =========================================================
   EMAIL NOTIFICATIONS (SUPABASE EDGE FUNCTION -> RESEND)
========================================================= */
interface NotifyPayload {
  event: 'case_submitted' | 'b2b_inquiry' | 'report_ready';
  caseCode?: string;
  patientEmail?: string;
  clinicName?: string;
  workEmail?: string;
}

export async function triggerEmailNotification(
  payload: NotifyPayload
): Promise<{ sent: boolean; errorMessage?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke('notify', {
      body: payload,
    });
    if (error) {
      return { sent: false, errorMessage: error.message };
    }
    const result = data as { sent?: boolean; error?: string } | null;
    if (!result?.sent) {
      return {
        sent: false,
        errorMessage: result?.error || 'Email service not yet configured.',
      };
    }
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      errorMessage: err instanceof Error ? err.message : 'Email notification unavailable.',
    };
  }
}

export async function sendReportReadyEmail(
  caseCode: string
): Promise<{ sent: boolean; errorMessage?: string }> {
  return triggerEmailNotification({
    event: 'report_ready',
    caseCode,
  });
}

/* =========================================================
   RADIOLOGIST ADMIN PORTAL HELPERS (SUPABASE AUTH + RLS)
========================================================= */
export type CaseStatus = 'pending_verification' | 'under_review' | 'delivered';

export interface AdminCaseRow {
  id: string;
  case_code: string;
  tier: TierKey;
  modality: string;
  amount_php: number;
  patient_email: string;
  patient_mobile: string | null;
  payment_method: string;
  file_storage_key: string | null;
  status: CaseStatus;
  assigned_physician: string | null;
  physician_creds: string | null;
  report_pdf_key: string | null;
  consent_privacy: boolean;
  consent_ai: boolean;
  created_at: string;
  verified_at: string | null;
  delivered_at: string | null;
}

export interface AdminB2BRow {
  id: string;
  clinic_name: string;
  work_email: string;
  monthly_volume: string;
  preferred_tat: string;
  contact_name: string;
  contact_phone: string;
  modality_mix: string;
  created_at: string;
}

export async function signInAdmin(
  email: string,
  password: string
): Promise<{ ok: boolean; errorMessage?: string }> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) {
    return { ok: false, errorMessage: error.message };
  }
  return { ok: true };
}

export async function signOutAdmin(): Promise<void> {
  await supabase.auth.signOut();
}

export async function fetchAdminCases(): Promise<{
  cases: AdminCaseRow[];
  errorMessage?: string;
}> {
  const { data, error } = await supabase
    .from('cases')
    .select(
      'id, case_code, tier, modality, amount_php, patient_email, patient_mobile, payment_method, file_storage_key, status, assigned_physician, physician_creds, report_pdf_key, consent_privacy, consent_ai, created_at, verified_at, delivered_at'
    )
    .order('created_at', { ascending: false });

  if (error) {
    return { cases: [], errorMessage: error.message };
  }
  return { cases: (data ?? []) as AdminCaseRow[] };
}

export async function fetchAdminB2BInquiries(): Promise<{
  inquiries: AdminB2BRow[];
  errorMessage?: string;
}> {
  const { data, error } = await supabase
    .from('b2b_inquiries')
    .select(
      'id, clinic_name, work_email, monthly_volume, preferred_tat, contact_name, contact_phone, modality_mix, created_at'
    )
    .order('created_at', { ascending: false });

  if (error) {
    return { inquiries: [], errorMessage: error.message };
  }
  return { inquiries: (data ?? []) as AdminB2BRow[] };
}

export interface UpdateAdminCaseInput {
  id: string;
  status?: CaseStatus;
  assigned_physician?: string | null;
  physician_creds?: string | null;
  report_pdf_key?: string | null;
  verified_at?: string | null;
  delivered_at?: string | null;
}

export async function updateAdminCase(
  input: UpdateAdminCaseInput
): Promise<{ ok: boolean; errorMessage?: string }> {
  const updates: Record<string, string | null> = {};
  if (input.status !== undefined) updates.status = input.status;
  if (input.assigned_physician !== undefined) {
    updates.assigned_physician = input.assigned_physician;
  }
  if (input.physician_creds !== undefined) {
    updates.physician_creds = input.physician_creds;
  }
  if (input.report_pdf_key !== undefined) {
    updates.report_pdf_key = input.report_pdf_key;
  }
  if (input.verified_at !== undefined) updates.verified_at = input.verified_at;
  if (input.delivered_at !== undefined) updates.delivered_at = input.delivered_at;

  const { error } = await supabase.from('cases').update(updates).eq('id', input.id);
  if (error) {
    return { ok: false, errorMessage: error.message };
  }
  return { ok: true };
}

export async function uploadSignedReportPdf(
  caseCode: string,
  file: File
): Promise<{ ok: boolean; pdfKey?: string; errorMessage?: string }> {
  const isPdfType =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdfType) {
    return { ok: false, errorMessage: 'Only PDF files are accepted for signed reports.' };
  }
  if (file.size > 25 * 1024 * 1024) {
    return { ok: false, errorMessage: 'PDF must be 25 MB or smaller.' };
  }

  const safeCode = sanitizeStorageSegment(caseCode);
  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const pdfKey = `${safeCode}/${uniqueId}.pdf`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(pdfKey, file, {
      contentType: 'application/pdf',
      upsert: false,
      cacheControl: '300',
    });

  if (error) {
    return { ok: false, errorMessage: error.message };
  }
  return { ok: true, pdfKey };
}

export async function deleteAdminCase(
  caseId: string,
  reportPdfKey?: string | null
): Promise<{ ok: boolean; errorMessage?: string }> {
  if (reportPdfKey && !reportPdfKey.includes('..')) {
    await supabase.storage.from(STORAGE_BUCKET).remove([reportPdfKey]);
  }
  const { error } = await supabase.from('cases').delete().eq('id', caseId);
  if (error) {
    return { ok: false, errorMessage: error.message };
  }
  return { ok: true };
}

export async function deleteAdminB2BInquiry(
  id: string
): Promise<{ ok: boolean; errorMessage?: string }> {
  const { error } = await supabase.from('b2b_inquiries').delete().eq('id', id);
  if (error) {
    return { ok: false, errorMessage: error.message };
  }
  return { ok: true };
}

