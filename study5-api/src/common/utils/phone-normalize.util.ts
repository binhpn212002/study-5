export function toE164VN(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("84")) {
    return `+${digits}`;
  }
  if (digits.startsWith("0")) {
    return `+84${digits.slice(1)}`;
  }
  return `+84${digits}`;
}

export function normalizePhoneDigitsForCompare(s: string): string {
  const d = s.replace(/\D/g, "");
  if (d.length >= 9) {
    return d.slice(-9);
  }
  return d;
}
