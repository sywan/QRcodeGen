import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEmail, buildContact, escapeVCardText, foldVCardLine } from '../src/qr-content.js';

test('email builder encodes Unicode and reserved characters without form-style plus spaces', () => {
  assert.equal(
    buildEmail({ address: 'hello+team@example.com', subject: 'Coffee & 茶', body: 'Please reply today' }),
    'mailto:hello%2Bteam@example.com?subject=Coffee%20%26%20%E8%8C%B6&body=Please%20reply%20today',
  );
  assert.throws(() => buildEmail({ address: 'not-an-email' }), /valid email/);
});

test('vCard builder includes required fields and escapes user text', () => {
  const card = buildContact({ name: 'Wan, Shu; Yen', email: 'hello@example.com', phone: '+886 2 1234 5678', organization: 'QR\\Studio', website: 'https://example.com' });
  assert.match(card, /^BEGIN:VCARD\r\nVERSION:4\.0\r\nFN:Wan\\, Shu\\; Yen\r\n/);
  assert.match(card, /EMAIL:hello@example\.com\r\n/);
  assert.match(card, /TEL;VALUE=text:\+886 2 1234 5678\r\n/);
  assert.match(card, /ORG:QR\\\\Studio\r\n/);
  assert.match(card, /URL:https:\/\/example\.com\r\nEND:VCARD\r\n$/);
  assert.throws(() => buildContact({ name: ' ' }), /contact name/);
  assert.equal(escapeVCardText('A\nB'), 'A\\nB');
});

test('long UTF-8 lines fold without splitting a character', () => {
  const folded = foldVCardLine(`FN:${'林'.repeat(30)}`);
  assert.ok(folded.includes('\r\n '));
  for (const line of folded.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75);
  assert.equal(folded.replace(/\r\n /g, ''), `FN:${'林'.repeat(30)}`);
});
