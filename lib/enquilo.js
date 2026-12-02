// Imported only by server actions (app/actions), so the key never reaches the browser.
import crypto from 'node:crypto';

/**
 * Sends a website enquiry to Enquilo (the lead inbox, https://app.enquilo.com) through its API.
 * Server-side only: the key never reaches the browser.
 *
 * Settings (env): ENQUILO_API_KEY (Enquilo → Settings → API & websites → Create key → "My website's server",
 * starts with enq_sk_), ENQUILO_API_URL (default below), ENQUILO_FORM (which Enquilo form, default "enquiries").
 *
 * Returns { ok, status, error, message }. ok = Enquilo saved it (202 queued, or 200 already received).
 * One retry on no answer, 429 or a server error, with the same Idempotency-Key so it never makes two leads.
 * Failures are logged without the visitor's details.
 */
export async function sendToEnquilo(lead) {
    const url = process.env.ENQUILO_API_URL || 'https://app.enquilo.com/api/v1/leads.php';
    const key = process.env.ENQUILO_API_KEY || process.env.ENQUIRO_API_KEY;   // ENQUIRO_*: the product's old name
    const form = process.env.ENQUILO_FORM || process.env.ENQUIRO_FORM || 'enquiries';
    if (!key) {
        console.error('Enquilo: not_configured (ENQUILO_API_KEY is missing)');
        return { ok: false, status: 0, error: 'not_configured', message: 'ENQUILO_API_KEY is missing.' };
    }
    const body = JSON.stringify({ form, ...lead });
    const idempotencyKey = `web-${crypto.randomBytes(12).toString('hex')}`;

    let last = { ok: false, status: 0, error: 'unreachable', message: '' };
    for (let attempt = 1; attempt <= 2; attempt++) {
        try {
            const res = await fetch(url, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: 'application/json',
                    'Idempotency-Key': idempotencyKey,
                },
                body,
                cache: 'no-store',
                signal: AbortSignal.timeout(8000),
            });
            const json = await res.json().catch(() => ({}));
            if (res.status === 202 || res.status === 200) return { ok: true, status: res.status, error: '', message: json.message ?? '' };
            last = { ok: false, status: res.status, error: json.error ?? `http_${res.status}`, message: json.message ?? '' };
            if (res.status !== 429 && res.status < 500) break;   // a wrong key or field won't fix itself
        } catch (error) {
            last = { ok: false, status: 0, error: 'unreachable', message: String(error?.message ?? error) };
        }
        if (attempt === 1) await new Promise(r => setTimeout(r, 700));
    }
    console.error(`Enquilo: ${form} ${last.status || 'no-answer'} ${last.error} — ${last.message}`);
    return last;
}
