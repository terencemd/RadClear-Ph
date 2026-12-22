import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { RADIOLOGIST_PROFILE, formatPHP } from '../data/radclearData';
import {
  AdminB2BRow,
  AdminCaseRow,
  CaseStatus,
  DROPBOX_FILE_REQUEST_URL,
  createSignedReportUrl,
  deleteAdminB2BInquiry,
  deleteAdminCase,
  fetchAdminB2BInquiries,
  fetchAdminCases,
  sendReportReadyEmail,
  signInAdmin,
  signOutAdmin,
  supabase,
  updateAdminCase,
  uploadSignedReportPdf,
} from '../lib/supabaseClient';

interface AdminPortalProps {
  onExit: () => void;
}

type StatusFilter = 'all' | CaseStatus;
type AdminTab = 'cases' | 'b2b';

const STATUS_LABEL: Record<CaseStatus, string> = {
  pending_verification: 'Pending Verification',
  under_review: 'Under Review',
  delivered: 'Delivered',
};

function formatManilaDateTime(iso: string | null): string {
  if (!iso) return '—';
  try {
    return (
      new Date(iso).toLocaleString('en-PH', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'Asia/Manila',
      }) + ' PHT'
    );
  } catch {
    return '—';
  }
}

export function AdminPortal({ onExit }: AdminPortalProps) {
  const [authChecking, setAuthChecking] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('cases');
  const [cases, setCases] = useState<AdminCaseRow[]>([]);
  const [inquiries, setInquiries] = useState<AdminB2BRow[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState('');

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCaseId, setExpandedCaseId] = useState<string | null>(null);

  const [physicianDrafts, setPhysicianDrafts] = useState<Record<string, string>>({});
  const [credsDrafts, setCredsDrafts] = useState<Record<string, string>>({});
  const [busyCaseId, setBusyCaseId] = useState<string | null>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [confirmDeleteCaseId, setConfirmDeleteCaseId] = useState<string | null>(null);
  const [confirmDeleteB2BId, setConfirmDeleteB2BId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setUserEmail(data.session?.user?.email ?? null);
      setAuthChecking(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email ?? null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const loadPortalData = useCallback(async () => {
    setLoadingData(true);
    setDataError('');
    const [caseRes, b2bRes] = await Promise.all([
      fetchAdminCases(),
      fetchAdminB2BInquiries(),
    ]);

    const errors: string[] = [];
    if (caseRes.errorMessage) errors.push(`Cases: ${caseRes.errorMessage}`);
    if (b2bRes.errorMessage) errors.push(`B2B: ${b2bRes.errorMessage}`);

    setCases(caseRes.cases);
    setInquiries(b2bRes.inquiries);
    setDataError(errors.join(' · '));
    setLoadingData(false);
  }, []);

  useEffect(() => {
    if (userEmail) {
      void loadPortalData();
    } else {
      setCases([]);
      setInquiries([]);
      setPreviewUrls({});
      setExpandedCaseId(null);
    }
  }, [userEmail, loadPortalData]);

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginBusy(true);
    const res = await signInAdmin(loginEmail, loginPassword);
    setLoginBusy(false);
    if (!res.ok) {
      setLoginError(res.errorMessage || 'Invalid email or password.');
      return;
    }
    setLoginPassword('');
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    setUserEmail(null);
    setFeedbackBanner('');
  };

  const showToast = (msg: string) => {
    setFeedbackBanner(msg);
    window.setTimeout(() => {
      setFeedbackBanner((prev) => (prev === msg ? '' : prev));
    }, 4500);
  };

  const getPhysicianName = (c: AdminCaseRow) =>
    physicianDrafts[c.id] ?? c.assigned_physician ?? RADIOLOGIST_PROFILE.name;

  const getPhysicianCreds = (c: AdminCaseRow) =>
    credsDrafts[c.id] ?? c.physician_creds ?? RADIOLOGIST_PROFILE.creds;

  const handleStatusUpdate = async (c: AdminCaseRow, nextStatus: CaseStatus) => {
    setBusyCaseId(c.id);
    setDataError('');
    const nowIso = new Date().toISOString();
    const physicianName = getPhysicianName(c).trim() || RADIOLOGIST_PROFILE.name;
    const physicianCreds = getPhysicianCreds(c).trim() || RADIOLOGIST_PROFILE.creds;

    const payload = {
      id: c.id,
      status: nextStatus,
      assigned_physician:
        nextStatus === 'pending_verification' ? c.assigned_physician : physicianName,
      physician_creds:
        nextStatus === 'pending_verification' ? c.physician_creds : physicianCreds,
      verified_at:
        nextStatus === 'under_review'
          ? c.verified_at || nowIso
          : nextStatus === 'delivered'
          ? c.verified_at || nowIso
          : c.verified_at,
      delivered_at: nextStatus === 'delivered' ? nowIso : null,
    };

    const res = await updateAdminCase(payload);
    setBusyCaseId(null);

    if (!res.ok) {
      setDataError(res.errorMessage || 'Failed to update case status.');
      return;
    }

    setCases((prev) =>
      prev.map((row) => (row.id === c.id ? { ...row, ...payload } : row))
    );

    if (nextStatus === 'delivered') {
      const emailRes = await sendReportReadyEmail(c.case_code);
      if (emailRes.sent) {
        showToast(`${c.case_code} delivered — report-ready email sent to ${c.patient_email}.`);
      } else {
        showToast(
          `${c.case_code} marked Delivered. (Email not sent yet — deploy the notify Edge Function & Resend key to enable auto-emails.)`
        );
      }
      return;
    }

    showToast(`${c.case_code} updated to ${STATUS_LABEL[nextStatus]}.`);
  };

  const handleSendReportReadyEmail = async (c: AdminCaseRow) => {
    setBusyCaseId(c.id);
    setDataError('');
    const emailRes = await sendReportReadyEmail(c.case_code);
    setBusyCaseId(null);
    if (emailRes.sent) {
      showToast(`Report-ready email sent to ${c.patient_email}.`);
    } else {
      setDataError(
        `Email not sent: ${emailRes.errorMessage || 'Deploy supabase/functions/notify and set RESEND_API_KEY in Supabase Secrets.'}`
      );
    }
  };

  const handleSaveCredentials = async (c: AdminCaseRow) => {
    setBusyCaseId(c.id);
    setDataError('');
    const assigned_physician = getPhysicianName(c).trim() || null;
    const physician_creds = getPhysicianCreds(c).trim() || null;
    const res = await updateAdminCase({
      id: c.id,
      assigned_physician,
      physician_creds,
    });
    setBusyCaseId(null);
    if (!res.ok) {
      setDataError(res.errorMessage || 'Failed to save physician details.');
      return;
    }
    setCases((prev) =>
      prev.map((row) =>
        row.id === c.id ? { ...row, assigned_physician, physician_creds } : row
      )
    );
    showToast(`Saved credentials for ${c.case_code}.`);
  };

  const handleUploadPdf = async (c: AdminCaseRow, file: File | undefined) => {
    if (!file) return;
    setBusyCaseId(c.id);
    setDataError('');

    const uploadRes = await uploadSignedReportPdf(c.case_code, file);
    if (!uploadRes.ok || !uploadRes.pdfKey) {
      setBusyCaseId(null);
      setDataError(uploadRes.errorMessage || 'PDF upload failed.');
      return;
    }

    const updateRes = await updateAdminCase({
      id: c.id,
      report_pdf_key: uploadRes.pdfKey,
    });
    setBusyCaseId(null);

    if (!updateRes.ok) {
      setDataError(
        updateRes.errorMessage ||
          'PDF uploaded, but failed to link it to the case record.'
      );
      return;
    }

    setCases((prev) =>
      prev.map((row) =>
        row.id === c.id ? { ...row, report_pdf_key: uploadRes.pdfKey! } : row
      )
    );
    setPreviewUrls((prev) => {
      const next = { ...prev };
      delete next[c.id];
      return next;
    });
    showToast(`Signed PDF uploaded for ${c.case_code}. Click "Deliver Report" when ready.`);
  };

  const handlePreviewPdf = async (c: AdminCaseRow) => {
    if (!c.report_pdf_key) return;
    setBusyCaseId(c.id);
    setDataError('');
    const res = await createSignedReportUrl(c.report_pdf_key);
    setBusyCaseId(null);
    if (!res.signedUrl) {
      setDataError(res.errorMessage || 'Unable to generate preview URL.');
      return;
    }
    setPreviewUrls((prev) => ({ ...prev, [c.id]: res.signedUrl! }));
  };

  const handleDeleteCase = async (c: AdminCaseRow) => {
    setBusyCaseId(c.id);
    setDataError('');
    const res = await deleteAdminCase(c.id, c.report_pdf_key);
    setBusyCaseId(null);
    setConfirmDeleteCaseId(null);
    if (!res.ok) {
      setDataError(res.errorMessage || 'Failed to delete case.');
      return;
    }
    setCases((prev) => prev.filter((row) => row.id !== c.id));
    if (expandedCaseId === c.id) setExpandedCaseId(null);
    showToast(`Purged ${c.case_code} and linked report PDF.`);
  };

  const handleDeleteInquiry = async (inq: AdminB2BRow) => {
    setBusyCaseId(inq.id);
    setDataError('');
    const res = await deleteAdminB2BInquiry(inq.id);
    setBusyCaseId(null);
    setConfirmDeleteB2BId(null);
    if (!res.ok) {
      setDataError(res.errorMessage || 'Failed to delete inquiry.');
      return;
    }
    setInquiries((prev) => prev.filter((row) => row.id !== inq.id));
    showToast(`Removed inquiry from ${inq.clinic_name}.`);
  };

  const handleCopyText = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard blocked in restricted iframe context
    }
  };

  const stats = useMemo(() => {
    const pending = cases.filter((c) => c.status === 'pending_verification').length;
    const active = cases.filter((c) => c.status === 'under_review').length;
    const delivered = cases.filter((c) => c.status === 'delivered').length;
    return {
      total: cases.length,
      pending,
      active,
      delivered,
    };
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cases.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.case_code.toLowerCase().includes(q) ||
        c.patient_email.toLowerCase().includes(q) ||
        c.modality.toLowerCase().includes(q) ||
        c.payment_method.toLowerCase().includes(q) ||
        (c.file_storage_key ?? '').toLowerCase().includes(q)
      );
    });
  }, [cases, statusFilter, searchQuery]);

  if (authChecking) {
    return (
      <div className="min-h-screen bg-paper text-ink flex items-center justify-center p-6">
        <div className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
          Checking session...
        </div>
      </div>
    );
  }

  /* =========================================================
     UNAUTHENTICATED SIGN-IN VIEW
  ========================================================== */
  if (!userEmail) {
    return (
      <div className="min-h-screen bg-paper text-ink flex flex-col">
        <header className="border-b border-rule bg-surface">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
            <span className="font-sans font-semibold tracking-[0.22em] text-sm text-ink">
              RADCLEAR{' '}
              <span className="font-mono text-[10px] tracking-[0.16em] text-muted uppercase">
                / Admin Portal
              </span>
            </span>
            <button
              type="button"
              onClick={onExit}
              className="font-mono text-xs text-ink underline underline-offset-4 hover:text-amber-signal cursor-pointer"
            >
              ← Back to Site
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="w-full max-w-md border border-rule bg-surface p-6 sm:p-8 space-y-6">
            <div className="border-b border-hairline pb-4 space-y-1">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-signal font-semibold">
                Restricted · Consultant Access Only
              </div>
              <h1 className="font-sans font-bold text-2xl text-ink tracking-tight">
                Radiologist Admin Sign In
              </h1>
              <p className="text-xs text-muted leading-relaxed">
                Sign in with your Supabase Auth administrator account to verify payments, upload signed PDF reports, and manage case queues.
              </p>
            </div>

            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="terenceburgo@gmail.com"
                  className="w-full px-3 py-2.5 border border-ink bg-paper text-sm text-ink focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3 py-2.5 border border-ink bg-paper text-sm text-ink focus:outline-none"
                />
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="border border-ink bg-tint px-3.5 py-2.5 text-xs text-ink font-medium"
                >
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={loginBusy}
                className="w-full py-3.5 bg-ink text-paper text-sm font-medium hover:bg-ink/85 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loginBusy ? 'Signing In...' : 'Sign In to Admin Portal →'}
              </button>
            </form>

            <div className="border-t border-hairline pt-4 text-[11px] text-muted leading-relaxed space-y-1">
              <div className="font-mono text-[10px] uppercase tracking-wider text-ink font-semibold">
                First-Time Setup
              </div>
              <p>
                In your Supabase Dashboard, open <strong>Authentication → Users → Add user</strong> to create your login email and password, and keep public sign-ups disabled.
              </p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  /* =========================================================
     AUTHENTICATED ADMIN WORKSPACE
  ========================================================== */
  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <header className="sticky top-0 z-40 border-b border-rule bg-surface/95 backdrop-blur-sm">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-sans font-semibold tracking-[0.22em] text-sm text-ink shrink-0">
              RADCLEAR
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted border-l border-hairline pl-3 truncate">
              Admin Portal · {userEmail}
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => void loadPortalData()}
              disabled={loadingData}
              className="px-2.5 py-1.5 border border-hairline bg-paper font-mono text-[11px] text-ink hover:border-ink transition-colors cursor-pointer disabled:opacity-60"
            >
              {loadingData ? 'Refreshing...' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={onExit}
              className="px-2.5 py-1.5 border border-hairline bg-paper font-mono text-[11px] text-ink hover:border-ink transition-colors cursor-pointer"
            >
              Public Site
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="px-2.5 py-1.5 bg-ink text-paper font-mono text-[11px] hover:bg-ink/85 transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-8 space-y-8">
        {/* Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-rule bg-surface divide-y lg:divide-y-0 divide-x divide-hairline">
          <div className="p-5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1">
              Total Cases
            </div>
            <div className="font-sans font-bold text-2xl sm:text-3xl text-ink tabular-nums">
              {stats.total}
            </div>
          </div>
          <div className="p-5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1">
              Pending Verification
            </div>
            <div className="font-sans font-bold text-2xl sm:text-3xl text-amber-signal tabular-nums">
              {stats.pending}
            </div>
          </div>
          <div className="p-5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1">
              Under Review
            </div>
            <div className="font-sans font-bold text-2xl sm:text-3xl text-ink tabular-nums">
              {stats.active}
            </div>
          </div>
          <div className="p-5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1">
              Delivered
            </div>
            <div className="font-sans font-bold text-2xl sm:text-3xl text-ink tabular-nums">
              {stats.delivered}
            </div>
          </div>
        </div>

        {/* Status Feedback / Errors */}
        {feedbackBanner && (
          <div
            role="status"
            className="border-l-2 border-amber-signal bg-surface border border-hairline px-4 py-3 font-mono text-xs text-ink"
          >
            {feedbackBanner}
          </div>
        )}

        {dataError && (
          <div
            role="alert"
            className="border border-ink bg-tint px-4 py-3 text-xs text-ink space-y-1"
          >
            <div className="font-mono font-semibold uppercase text-[10px] tracking-wider">
              Database Access Notice
            </div>
            <div>{dataError}</div>
            <div className="font-mono text-[10px] text-muted">
              Verify your Supabase RLS admin policies match <strong>{userEmail}</strong> and that your account exists in Supabase Authentication.
            </div>
          </div>
        )}

        {/* Tab Bar + Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-rule pb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('cases')}
              className={`px-4 py-2 font-mono text-xs uppercase tracking-wider border transition-colors cursor-pointer ${
                activeTab === 'cases'
                  ? 'border-ink bg-ink text-paper font-semibold'
                  : 'border-hairline bg-surface text-muted hover:border-ink hover:text-ink'
              }`}
            >
              Cases Queue ({cases.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('b2b')}
              className={`px-4 py-2 font-mono text-xs uppercase tracking-wider border transition-colors cursor-pointer ${
                activeTab === 'b2b'
                  ? 'border-ink bg-ink text-paper font-semibold'
                  : 'border-hairline bg-surface text-muted hover:border-ink hover:text-ink'
              }`}
            >
              B2B Inquiries ({inquiries.length})
            </button>
          </div>

          <a
            href={DROPBOX_FILE_REQUEST_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-xs text-ink underline underline-offset-4 hover:text-amber-signal self-start sm:self-auto"
          >
            Open Dropbox Request Link ↗
          </a>
        </div>

        {/* =========================================================
            TAB 1: CASES QUEUE
        ========================================================== */}
        {activeTab === 'cases' && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['all', 'All'],
                    ['pending_verification', 'Pending'],
                    ['under_review', 'Under Review'],
                    ['delivered', 'Delivered'],
                  ] as Array<[StatusFilter, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStatusFilter(key)}
                    className={`px-3 py-1.5 font-mono text-[11px] border transition-colors cursor-pointer ${
                      statusFilter === key
                        ? 'border-ink bg-paper text-ink font-semibold'
                        : 'border-hairline bg-surface text-muted hover:border-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Case ID, email, modality, ref..."
                className="w-full md:w-72 px-3 py-2 border border-hairline bg-surface font-mono text-xs text-ink focus:outline-none focus:border-ink"
              />
            </div>

            {loadingData && cases.length === 0 ? (
              <div className="border border-hairline bg-surface p-10 text-center font-mono text-xs text-muted">
                Loading cases from Supabase...
              </div>
            ) : filteredCases.length === 0 ? (
              <div className="border border-hairline bg-surface p-10 text-center space-y-1">
                <div className="font-mono text-xs font-semibold text-ink">
                  No cases match your filter
                </div>
                <p className="text-xs text-muted">
                  New patient submissions from the intake form will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="border border-rule bg-surface divide-y divide-hairline">
                {filteredCases.map((c) => {
                  const isExpanded = expandedCaseId === c.id;
                  const isBusy = busyCaseId === c.id;
                  const statusTone =
                    c.status === 'pending_verification'
                      ? 'text-amber-signal font-semibold'
                      : c.status === 'delivered'
                      ? 'text-ink font-semibold'
                      : 'text-ink';

                  return (
                    <article key={c.id} className="bg-surface">
                      {/* Summary Row */}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCaseId((prev) => (prev === c.id ? null : c.id))
                        }
                        className="w-full px-4 sm:px-6 py-4 text-left hover:bg-tint/60 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="font-mono text-sm font-semibold text-ink">
                              {c.case_code}
                            </span>
                            <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                              {c.tier === 'tier1' ? 'Tier 1' : 'Tier 2'}
                            </span>
                            <span className={`font-mono text-[10px] uppercase tracking-wider ${statusTone}`}>
                              · {STATUS_LABEL[c.status]}
                            </span>
                            {c.report_pdf_key && (
                              <span className="font-mono text-[10px] uppercase text-ink border border-ink px-1.5 py-0.5">
                                PDF Ready
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-medium text-ink">
                            {c.modality}{' '}
                            <span className="font-mono text-xs text-muted font-normal tabular-nums">
                              · {formatPHP(c.amount_php)}
                            </span>
                          </div>
                          <div className="font-mono text-[11px] text-muted truncate">
                            {c.patient_email}
                            {c.patient_mobile ? ` · ${c.patient_mobile}` : ''} ·{' '}
                            {formatManilaDateTime(c.created_at)}
                          </div>
                        </div>

                        <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0">
                          <div className="font-mono text-[11px] text-muted lg:text-right max-w-[260px] truncate">
                            {c.payment_method}
                          </div>
                          <span className="font-mono text-xs text-ink shrink-0">
                            {isExpanded ? '−' : '+'}
                          </span>
                        </div>
                      </button>

                      {/* Expanded Management Drawer */}
                      {isExpanded && (
                        <div className="px-4 sm:px-6 pb-6 pt-4 bg-paper border-t border-hairline space-y-5">
                          {/* Info Grid */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            <div className="border border-hairline bg-surface p-3.5 space-y-1.5">
                              <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                                Patient Contact
                              </div>
                              <div className="font-mono text-ink break-all">
                                {c.patient_email}
                              </div>
                              <div className="font-mono text-muted">
                                {c.patient_mobile || 'No mobile provided'}
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleCopyText(`${c.id}-email`, c.patient_email)}
                                className="font-mono text-[10px] underline underline-offset-2 text-ink hover:text-amber-signal cursor-pointer"
                              >
                                {copiedId === `${c.id}-email` ? 'Copied email' : 'Copy email'}
                              </button>
                            </div>

                            <div className="border border-hairline bg-surface p-3.5 space-y-1.5">
                              <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                                Payment Reference
                              </div>
                              <div className="font-mono text-ink break-words">
                                {c.payment_method}
                              </div>
                              <div className="font-mono text-[11px] text-muted tabular-nums">
                                Amount due: {formatPHP(c.amount_php)}.00
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleCopyText(`${c.id}-pay`, c.payment_method)}
                                className="font-mono text-[10px] underline underline-offset-2 text-ink hover:text-amber-signal cursor-pointer"
                              >
                                {copiedId === `${c.id}-pay` ? 'Copied ref' : 'Copy payment ref'}
                              </button>
                            </div>

                            <div className="border border-hairline bg-surface p-3.5 space-y-1.5">
                              <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                                Dropbox File / Folder Reference
                              </div>
                              <div className="font-mono text-ink break-all">
                                {c.file_storage_key || 'Not recorded'}
                              </div>
                              <div className="font-mono text-[10px] text-muted">
                                Verified: {formatManilaDateTime(c.verified_at)}
                              </div>
                              <div className="font-mono text-[10px] text-muted">
                                Delivered: {formatManilaDateTime(c.delivered_at)}
                              </div>
                            </div>
                          </div>

                          {/* Physician Credentials Assignment */}
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                            <div className="md:col-span-5">
                              <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                                Assigned Physician
                              </label>
                              <input
                                type="text"
                                value={getPhysicianName(c)}
                                onChange={(e) =>
                                  setPhysicianDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: e.target.value,
                                  }))
                                }
                                className="w-full px-3 py-2 border border-hairline bg-surface text-xs text-ink focus:outline-none focus:border-ink"
                              />
                            </div>
                            <div className="md:col-span-5">
                              <label className="block font-mono text-[10px] uppercase text-muted mb-1">
                                Credentials Line
                              </label>
                              <input
                                type="text"
                                value={getPhysicianCreds(c)}
                                onChange={(e) =>
                                  setCredsDrafts((prev) => ({
                                    ...prev,
                                    [c.id]: e.target.value,
                                  }))
                                }
                                className="w-full px-3 py-2 border border-hairline bg-surface text-xs text-ink focus:outline-none focus:border-ink"
                              />
                            </div>
                            <div className="md:col-span-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleSaveCredentials(c)}
                                className="w-full py-2 border border-ink bg-surface text-ink font-mono text-[11px] hover:bg-tint transition-colors cursor-pointer disabled:opacity-60"
                              >
                                Save Creds
                              </button>
                            </div>
                          </div>

                          {/* Signed PDF Report Upload & Preview */}
                          <div className="border border-hairline bg-surface p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="space-y-1 min-w-0">
                              <div className="font-mono text-[10px] uppercase tracking-wider text-muted">
                                Signed PDF Report (`radclear-reports` Private Bucket)
                              </div>
                              <div className="font-mono text-xs text-ink truncate">
                                {c.report_pdf_key
                                  ? `Linked: ${c.report_pdf_key}`
                                  : 'No signed PDF uploaded yet'}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <label className="px-3.5 py-2 border border-ink bg-paper text-ink font-mono text-[11px] hover:bg-tint transition-colors cursor-pointer">
                                <input
                                  type="file"
                                  accept="application/pdf,.pdf"
                                  className="hidden"
                                  disabled={isBusy}
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    e.target.value = '';
                                    void handleUploadPdf(c, file);
                                  }}
                                />
                                {isBusy
                                  ? 'Working...'
                                  : c.report_pdf_key
                                  ? 'Replace PDF ↑'
                                  : 'Upload Signed PDF ↑'}
                              </label>

                              {c.report_pdf_key && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handlePreviewPdf(c)}
                                  className="px-3.5 py-2 border border-hairline bg-paper text-ink font-mono text-[11px] hover:border-ink transition-colors cursor-pointer disabled:opacity-60"
                                >
                                  Create 15-min Preview Link
                                </button>
                              )}

                              {previewUrls[c.id] && (
                                <a
                                  href={previewUrls[c.id]}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-3.5 py-2 border border-amber-signal bg-tint text-ink font-mono text-[11px] font-semibold hover:bg-paper transition-colors"
                                >
                                  Open PDF ↗
                                </a>
                              )}
                            </div>
                          </div>

                          {/* Status Transitions & Purge Controls */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-hairline">
                            <div className="flex flex-wrap items-center gap-2">
                              {c.status !== 'under_review' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleStatusUpdate(c, 'under_review')}
                                  className="px-4 py-2 border border-ink bg-surface text-ink text-xs font-medium hover:bg-tint transition-colors cursor-pointer disabled:opacity-60"
                                >
                                  Confirm Payment &amp; Start Clock
                                </button>
                              )}
                              {c.status !== 'delivered' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleStatusUpdate(c, 'delivered')}
                                  className="px-4 py-2 bg-ink text-paper text-xs font-medium hover:bg-ink/85 transition-colors cursor-pointer disabled:opacity-60"
                                >
                                  Mark Delivered {c.report_pdf_key ? '(With PDF)' : ''} →
                                </button>
                              )}
                              {c.status === 'delivered' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleSendReportReadyEmail(c)}
                                  className="px-4 py-2 border border-ink bg-surface text-ink text-xs font-medium hover:bg-tint transition-colors cursor-pointer disabled:opacity-60"
                                >
                                  Send Report-Ready Email ↗
                                </button>
                              )}
                              {c.status !== 'pending_verification' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    void handleStatusUpdate(c, 'pending_verification')
                                  }
                                  className="px-3 py-2 font-mono text-[11px] text-muted underline underline-offset-2 hover:text-ink cursor-pointer disabled:opacity-60"
                                >
                                  Revert to Pending
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              {confirmDeleteCaseId === c.id ? (
                                <>
                                  <span className="font-mono text-[10px] text-ink">
                                    Purge case &amp; PDF?
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleDeleteCase(c)}
                                    className="px-3 py-1.5 bg-ink text-paper font-mono text-[10px] uppercase cursor-pointer"
                                  >
                                    Confirm Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteCaseId(null)}
                                    className="px-2.5 py-1.5 border border-hairline font-mono text-[10px] text-muted hover:text-ink cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteCaseId(c.id)}
                                  className="font-mono text-[10px] uppercase tracking-wider text-muted hover:text-ink underline underline-offset-2 cursor-pointer"
                                >
                                  Purge / Delete (RA 10173)
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* =========================================================
            TAB 2: B2B INQUIRIES
        ========================================================== */}
        {activeTab === 'b2b' && (
          <div className="space-y-4">
            {inquiries.length === 0 ? (
              <div className="border border-hairline bg-surface p-10 text-center space-y-1">
                <div className="font-mono text-xs font-semibold text-ink">
                  No B2B clinic inquiries yet
                </div>
                <p className="text-xs text-muted">
                  Rate card requests from diagnostic centers will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="border border-rule bg-surface divide-y divide-hairline">
                {inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <h3 className="font-sans font-bold text-base text-ink">
                          {inq.clinic_name}
                        </h3>
                        <span className="font-mono text-[10px] uppercase text-amber-signal font-semibold">
                          {inq.monthly_volume}
                        </span>
                      </div>
                      <div className="font-mono text-xs text-ink">
                        {inq.contact_name || 'Contact'} · {inq.work_email}
                        {inq.contact_phone ? ` · ${inq.contact_phone}` : ''}
                      </div>
                      <div className="font-mono text-[11px] text-muted">
                        TAT: {inq.preferred_tat} · Modalities: {inq.modality_mix}
                      </div>
                      <div className="font-mono text-[10px] text-muted">
                        Received: {formatManilaDateTime(inq.created_at)}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(`${inq.id}-b2b`, inq.work_email)
                        }
                        className="px-3 py-1.5 border border-ink bg-paper font-mono text-[11px] text-ink hover:bg-tint cursor-pointer"
                      >
                        {copiedId === `${inq.id}-b2b` ? 'Copied' : 'Copy Email'}
                      </button>

                      {confirmDeleteB2BId === inq.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyCaseId === inq.id}
                            onClick={() => void handleDeleteInquiry(inq)}
                            className="px-2.5 py-1.5 bg-ink text-paper font-mono text-[10px] uppercase cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteB2BId(null)}
                            className="px-2 py-1.5 border border-hairline font-mono text-[10px] text-muted cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteB2BId(inq.id)}
                          className="font-mono text-[10px] uppercase text-muted hover:text-ink underline underline-offset-2 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
