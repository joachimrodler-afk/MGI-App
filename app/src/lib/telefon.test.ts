import { describe, expect, it } from 'vitest';
import { smsLink, telLink, whatsappLink } from './telefon';

describe('Telefon-Links', () => {
  it('baut WhatsApp-Links in internationaler Schreibweise', () => {
    expect(whatsappLink('0170 1234567')).toBe('https://wa.me/491701234567');
    expect(whatsappLink('+49 (170) 123-4567')).toBe('https://wa.me/491701234567');
    expect(whatsappLink('0043 660 1234567')).toBe('https://wa.me/436601234567');
  });
  it('baut tel:/sms:-Links', () => {
    expect(telLink('0170 / 123 45 67')).toBe('tel:01701234567');
    expect(smsLink('+49 170 1234567')).toBe('sms:+491701234567');
  });
});
