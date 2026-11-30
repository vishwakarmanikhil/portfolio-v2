// Client-safe helpers for enquiries.

/** Digits for a wa.me link; 10-digit numbers are treated as Indian (+91). */
export function whatsappNumber(phone) {
    const digits = String(phone ?? '').replace(/\D/g, '');
    return digits.length === 10 ? `91${digits}` : digits;
}
