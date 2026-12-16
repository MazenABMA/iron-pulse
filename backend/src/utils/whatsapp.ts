/** Strip everything except digits (wa.me expects country code + number, digits only). */
export const normalizeWhatsapp = (input: string) => input.replace(/\D/g, '');

export function buildWhatsappUrl(number: string, orderReference: string, companyName: string): string | null {
  const digits = normalizeWhatsapp(number);
  if (digits.length < 8) return null;
  const text = `Hello ${companyName}, I have prepared order request #${orderReference}. I am sending my PDF receipt for confirmation.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
