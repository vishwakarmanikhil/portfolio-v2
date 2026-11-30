'use server';

import { enquirySchema, sendEnquiryAlert } from '@/lib/enquiries';
import { sendToEnquiro } from '@/lib/enquiro';

const MIN_FILL_SECONDS = 3;

/**
 * Handles the public enquiry form (used with React's useActionState): checks it, then sends it to Enquiro,
 * where enquiries are managed (nothing is stored on this site). Enquiro keeps one lead per person when the same
 * person sends again within a short time, and limits how often the key may be used.
 * Returns { ok: true, name } on success, or { ok: false, errors | failed, message, values } to show in the form
 * (`errors` = fields to fix; `failed` = the enquiry could not be sent).
 */
export async function submitEnquiry(_previousState, formData) {
    const values = Object.fromEntries(
        ['name', 'phone', 'email', 'message', 'topic', 'sourcePage']
            .map(key => [key, String(formData.get(key) ?? '')]),
    );

    // Spam traps: a hidden field real people leave empty, and a minimum time to fill the form.
    // Bots get a normal-looking success so they don't adapt.
    const honeypot = String(formData.get('website') ?? '');
    const startedAt = Number(formData.get('startedAt') ?? 0);
    if (honeypot || (startedAt && Date.now() - startedAt < MIN_FILL_SECONDS * 1000)) {
        return { ok: true };
    }

    const parsed = enquirySchema.safeParse(values);
    if (!parsed.success) {
        const errors = {};
        for (const issue of parsed.error.issues) errors[issue.path[0]] ??= issue.message;
        return { ok: false, errors, message: 'Please check the highlighted fields.', values };
    }

    const enquiry = parsed.data;
    const sent = await sendToEnquiro({
        name: enquiry.name,
        phone: enquiry.phone,
        ...(enquiry.email && { email: enquiry.email }),
        fields: { ...(enquiry.topic && { interest: enquiry.topic }), ...(enquiry.message && { message: enquiry.message }) },
        utm: { source: 'portfolio', ...(enquiry.sourcePage && { page: enquiry.sourcePage }) },
    });
    if (!sent.ok) {
        if (sent.status === 429) return { ok: false, failed: true, message: 'You have sent several enquiries in the last few minutes. Please wait a little and try again, or email me directly.', values };
        return { ok: false, failed: true, message: 'Something went wrong on my side. Please try again in a moment, or email me directly.', values };
    }
    await sendEnquiryAlert(enquiry);   // optional email copy; never blocks the enquiry
    return { ok: true, name: enquiry.name };
}
