// Supabase Edge Function: RadClear PH Email Notifications (via Resend)
// Deploy with: supabase functions deploy notify
// Required Supabase Secrets (Dashboard -> Edge Functions -> Secrets):
//   RESEND_API_KEY       = re_xxxxxxxxx (from resend.com)
//   ADMIN_ALERT_EMAIL    = terenceburgo@gmail.com
//   EMAIL_FROM           = RadClear PH <notifications@radclear.ph>  (verified domain in Resend)
//   SITE_URL             = https://radclear.ph
//   ALLOWED_ORIGIN       = https://radclear.ph  (optional; comma-separated origins)
// Automatically provided by Supabase runtime:
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

type NotifyEvent = 'case_submitted' | 'b2b_inquiry' | 'report_ready';

interface NotifyRequestBody {
  event?: NotifyEvent;
  caseCode?: string;
  patientEmail?: string;
  clinicName?: string;
  workEmail?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

function sanitizeSafeUrl(raw: string): string {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.toString()
      : 'https://radclear.ph';
  } catch {
    return 'https://radclear.ph';
  }
}

function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  const allowedEnv = (Deno.env.get('ALLOWED_ORIGIN') || '').trim();
  const allowedList = allowedEnv
    ? allowedEnv.split(',').map((s) => s.trim()).filter(Boolean)
    : [];

  let allowOrigin = allowedList[0] || '';
  if (!allowedList.length && origin) {
    allowOrigin = origin;
  } else if (origin && allowedList.includes(origin)) {
    allowOrigin = origin;
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin || 'https://radclear.ph',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

function wrapEmailLayout(title: string, badge: string, bodyHtml: string, siteUrl: string): string {
  const safeSite = escapeHtml(siteUrl);
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background:#F4F3F1;color:#0E0E0E;font-family:Inter,system-ui,-apple-system,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#FAF9F7;border:1px solid #1A1A1A;">
            <tr>
              <td style="padding:20px 24px;border-bottom:1px solid #D5D2CC;">
                <span style="font-size:13px;font-weight:600;letter-spacing:0.24em;color:#0E0E0E;">RADCLEAR</span>
                <span style="font-size:10px;letter-spacing:0.14em;color:#52524E;margin-left:6px;">PH</span>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 24px;">
                <div style="font-family:monospace;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#DF9E23;font-weight:600;margin-bottom:8px;">
                  ${escapeHtml(badge)}
                </div>
                <h1 style="margin:0 0 16px;font-size:22px;line-height:1.25;color:#0E0E0E;">
                  ${escapeHtml(title)}
                </h1>
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 24px;border-top:1px solid #D5D2CC;font-family:monospace;font-size:10px;color:#52524E;">
                RadClear PH · Encrypted Review · <a href="${safeSite}" style="color:#0E0E0E;">${safeSite}</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function sendResendEmail(params: {
  apiKey: string;
  from: string;
  to: string[];
  subject: string;
  html: string;
}): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: params.from,
      to: params.to,
      subject: params.subject,
      html: params.html,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    return { ok: false, error: `Resend API ${res.status}: ${text.slice(0, 200)}` };
  }
  return { ok: true };
}

Deno.serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const resendApiKey = Deno.env.get('RESEND_API_KEY') || '';
  const adminEmail = (Deno.env.get('ADMIN_ALERT_EMAIL') || 'terenceburgo@gmail.com')
    .trim()
    .toLowerCase();
  const emailFrom = Deno.env.get('EMAIL_FROM') || 'RadClear PH <onboarding@resend.dev>';
  const siteUrl = sanitizeSafeUrl(Deno.env.get('SITE_URL') || 'https://radclear.ph');
  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

  if (!resendApiKey || !supabaseUrl || !serviceRoleKey) {
    return new Response(
      JSON.stringify({ sent: false, error: 'Email service secrets not configured yet.' }),
      { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  let body: NotifyRequestBody;
  try {
    body = (await req.json()) as NotifyRequestBody;
  } catch {
    return new Response(JSON.stringify({ sent: false, error: 'Invalid JSON body' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  try {
    if (body.event === 'case_submitted') {
      const caseCode = String(body.caseCode || '').trim().toUpperCase();
      const patientEmail = String(body.patientEmail || '').trim().toLowerCase();
      if (!caseCode || !isValidEmail(patientEmail)) {
        return new Response(JSON.stringify({ sent: false, error: 'Invalid case details' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Verify record actually exists & was recently created (prevents open email-relay abuse)
      const { data: row, error } = await adminClient
        .from('cases')
        .select('case_code, tier, modality, amount_php, payment_method, file_storage_key, patient_email, created_at')
        .eq('case_code', caseCode)
        .eq('patient_email', patientEmail)
        .maybeSingle();

      if (error || !row) {
        return new Response(JSON.stringify({ sent: false, error: 'Case not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const ageMs = Date.now() - new Date(row.created_at).getTime();
      if (ageMs > 15 * 60 * 1000) {
        return new Response(JSON.stringify({ sent: false, error: 'Confirmation window expired' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const adminUrl = `${siteUrl}/#admin`;
      const tierLabel = row.tier === 'tier1' ? 'Tier 1 — Report Interpretation' : 'Tier 2 — Full Second Opinion';
      const amountFmt = `₱${Number(row.amount_php).toLocaleString('en-PH')}`;

      const patientHtml = wrapEmailLayout(
        `Case ${row.case_code} received`,
        'Submission Logged',
        `<p style="font-size:14px;line-height:1.6;color:#52524E;margin:0 0 16px;">
          Thank you for submitting your case to RadClear PH. Your turnaround clock starts once payment and readable files are confirmed.
        </p>
        <div style="border:1px solid #1A1A1A;background:#F4F3F1;padding:16px;font-family:monospace;font-size:12px;line-height:1.7;">
          <div><strong>Case ID:</strong> ${escapeHtml(row.case_code)}</div>
          <div><strong>Service:</strong> ${escapeHtml(tierLabel)}</div>
          <div><strong>Modality:</strong> ${escapeHtml(row.modality)} (${escapeHtml(amountFmt)})</div>
          <div><strong>Payment:</strong> ${escapeHtml(row.payment_method)}</div>
          <div><strong>File ref:</strong> ${escapeHtml(row.file_storage_key || 'Pending Dropbox upload')}</div>
        </div>
        <p style="font-size:13px;line-height:1.6;color:#52524E;margin:16px 0 0;">
          Use your Case ID and this email address inside <strong>Track my case</strong> at <a href="${escapeHtml(siteUrl)}" style="color:#0E0E0E;">${escapeHtml(siteUrl)}</a>.
        </p>`,
        siteUrl
      );

      const adminHtml = wrapEmailLayout(
        `New Case: ${row.case_code}`,
        'Admin Queue Alert',
        `<div style="border:1px solid #1A1A1A;background:#F4F3F1;padding:16px;font-family:monospace;font-size:12px;line-height:1.7;">
          <div><strong>Case ID:</strong> ${escapeHtml(row.case_code)}</div>
          <div><strong>Patient:</strong> ${escapeHtml(row.patient_email)}</div>
          <div><strong>Service:</strong> ${escapeHtml(tierLabel)}</div>
          <div><strong>Modality:</strong> ${escapeHtml(row.modality)} (${escapeHtml(amountFmt)})</div>
          <div><strong>Payment:</strong> ${escapeHtml(row.payment_method)}</div>
          <div><strong>Dropbox Ref:</strong> ${escapeHtml(row.file_storage_key || 'Not recorded')}</div>
        </div>
        <p style="margin:20px 0 0;">
          <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#0E0E0E;color:#F4F3F1;text-decoration:none;padding:12px 20px;font-size:12px;font-weight:500;">Open Admin Portal →</a>
        </p>`,
        siteUrl
      );

      const [patientRes, adminRes] = await Promise.all([
        sendResendEmail({
          apiKey: resendApiKey,
          from: emailFrom,
          to: [patientEmail],
          subject: `RadClear PH — Case ${row.case_code} Received`,
          html: patientHtml,
        }),
        sendResendEmail({
          apiKey: resendApiKey,
          from: emailFrom,
          to: [adminEmail],
          subject: `[New Case] ${row.case_code} · ${row.modality} (${amountFmt})`,
          html: adminHtml,
        }),
      ]);

      return new Response(
        JSON.stringify({
          sent: patientRes.ok && adminRes.ok,
          patientSent: patientRes.ok,
          adminSent: adminRes.ok,
          error: patientRes.error || adminRes.error,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (body.event === 'b2b_inquiry') {
      const clinicName = String(body.clinicName || '').trim();
      const workEmail = String(body.workEmail || '').trim().toLowerCase();
      if (!clinicName || !isValidEmail(workEmail)) {
        return new Response(JSON.stringify({ sent: false, error: 'Invalid inquiry details' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: inq, error } = await adminClient
        .from('b2b_inquiries')
        .select('clinic_name, work_email, monthly_volume, preferred_tat, contact_name, contact_phone, modality_mix, created_at')
        .eq('clinic_name', clinicName)
        .eq('work_email', workEmail)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error || !inq) {
        return new Response(JSON.stringify({ sent: false, error: 'Inquiry not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const adminUrl = `${siteUrl}/#admin`;
      const adminHtml = wrapEmailLayout(
        `New B2B Rate Card Request`,
        'Partnerships Queue',
        `<div style="border:1px solid #1A1A1A;background:#F4F3F1;padding:16px;font-family:monospace;font-size:12px;line-height:1.7;">
          <div><strong>Clinic:</strong> ${escapeHtml(inq.clinic_name)}</div>
          <div><strong>Volume:</strong> ${escapeHtml(inq.monthly_volume)}</div>
          <div><strong>Preferred TAT:</strong> ${escapeHtml(inq.preferred_tat)}</div>
          <div><strong>Contact:</strong> ${escapeHtml(inq.contact_name)}</div>
          <div><strong>Email:</strong> ${escapeHtml(inq.work_email)}</div>
          <div><strong>Phone/Viber:</strong> ${escapeHtml(inq.contact_phone)}</div>
          <div><strong>Modalities:</strong> ${escapeHtml(inq.modality_mix)}</div>
        </div>
        <p style="margin:20px 0 0;">
          <a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#0E0E0E;color:#F4F3F1;text-decoration:none;padding:12px 20px;font-size:12px;font-weight:500;">View in Admin Portal →</a>
        </p>`,
        siteUrl
      );

      const adminRes = await sendResendEmail({
        apiKey: resendApiKey,
        from: emailFrom,
        to: [adminEmail],
        subject: `[B2B Lead] ${inq.clinic_name} (${inq.monthly_volume})`,
        html: adminHtml,
      });

      return new Response(JSON.stringify({ sent: adminRes.ok, error: adminRes.error }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (body.event === 'report_ready') {
      const authHeader = req.headers.get('authorization') || '';
      const token = authHeader.replace(/^Bearer\s+/i, '').trim();
      if (!token) {
        return new Response(JSON.stringify({ sent: false, error: 'Unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: userData, error: userErr } = await adminClient.auth.getUser(token);
      if (userErr || !userData.user || (userData.user.email || '').toLowerCase() !== adminEmail) {
        return new Response(JSON.stringify({ sent: false, error: 'Forbidden' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const caseCode = String(body.caseCode || '').trim().toUpperCase();
      if (!caseCode) {
        return new Response(JSON.stringify({ sent: false, error: 'Missing caseCode' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: row, error } = await adminClient
        .from('cases')
        .select('case_code, patient_email, modality, status, assigned_physician, report_pdf_key')
        .eq('case_code', caseCode)
        .maybeSingle();

      if (error || !row || !isValidEmail(row.patient_email)) {
        return new Response(JSON.stringify({ sent: false, error: 'Case not found' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const readyHtml = wrapEmailLayout(
        `Your signed report is ready`,
        `Case ${row.case_code} · Delivered`,
        `<p style="font-size:14px;line-height:1.6;color:#52524E;margin:0 0 16px;">
          Your radiology review for <strong style="color:#0E0E0E;">${escapeHtml(row.modality)}</strong> has been completed and signed.
        </p>
        <div style="border:1px solid #1A1A1A;background:#F4F3F1;padding:16px;font-family:monospace;font-size:12px;line-height:1.7;">
          <div><strong>Case ID:</strong> ${escapeHtml(row.case_code)}</div>
          <div><strong>Email:</strong> ${escapeHtml(row.patient_email)}</div>
          <div><strong>Reviewed by:</strong> ${escapeHtml(row.assigned_physician || 'PRC-Licensed Consultant Radiologist')}</div>
        </div>
        <p style="font-size:13px;line-height:1.6;color:#52524E;margin:16px 0 20px;">
          For your privacy under RA 10173, open <strong>Track my case</strong> on RadClear PH and enter both your Case ID and this email address to generate a secure <strong>15-minute signed PDF download link</strong>. Stored reports are permanently auto-deleted after 30 days.
        </p>
        <a href="${escapeHtml(siteUrl)}" style="display:inline-block;background:#0E0E0E;color:#F4F3F1;text-decoration:none;padding:12px 20px;font-size:12px;font-weight:500;">Open RadClear PH &amp; Track Case →</a>`,
        siteUrl
      );

      const sendRes = await sendResendEmail({
        apiKey: resendApiKey,
        from: emailFrom,
        to: [row.patient_email],
        subject: `RadClear PH — Signed Report Ready (${row.case_code})`,
        html: readyHtml,
      });

      return new Response(JSON.stringify({ sent: sendRes.ok, error: sendRes.error }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ sent: false, error: 'Unknown event' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        sent: false,
        error: err instanceof Error ? err.message : 'Internal error',
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
