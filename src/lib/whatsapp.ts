/**
 * Builds a clean WhatsApp chat deep link using the company phone configured in Site Settings.
 * Falls back to api.whatsapp.com/send?text=... when no phone number is configured yet so
 * WhatsApp launches cleanly with the pre-formatted project brief.
 */
export function buildWhatsAppChatUrl(phone: string | undefined, message: string): string {
  const digits = (phone || '').replace(/[^\d]/g, '');
  const encodedText = encodeURIComponent(message);
  if (digits.length >= 7) {
    return `https://wa.me/${digits}?text=${encodedText}`;
  }
  return `https://api.whatsapp.com/send?text=${encodedText}`;
}
