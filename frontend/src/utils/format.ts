export function formatMoney(value: number, currency = 'USD') {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export const formatDate = (iso: string, withTime = false) =>
  new Date(iso).toLocaleString(undefined, withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' });

export const cn = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');

export function waLink(number: string, text?: string) {
  const digits = number.replace(/\D/g, '');
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
