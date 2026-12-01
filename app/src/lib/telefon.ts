/** Telefonnummer für Links: tel:/sms: und WhatsApp (wa.me braucht internationale Schreibweise ohne +) */
export function telLink(t: string) {
  return 'tel:' + t.replace(/[^+\d]/g, '');
}

export function smsLink(t: string) {
  return 'sms:' + t.replace(/[^+\d]/g, '');
}

/** 0170 1234567 → 491701234567, +49 170 … → 49170…, 0043 … → 43… (Inland = Deutschland) */
export function whatsappLink(t: string) {
  let n = t.trim();
  if (n.startsWith('+')) n = n.slice(1);
  n = n.replace(/\D/g, '');
  if (n.startsWith('00')) n = n.slice(2);
  else if (n.startsWith('0')) n = '49' + n.slice(1);
  return 'https://wa.me/' + n;
}
