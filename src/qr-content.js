const encoder = new TextEncoder();

export function buildEmail({ address, subject = '', body = '' }) {
  const recipient = address.trim();
  if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    throw new Error('Enter a valid email address.');
  }
  const parts = [];
  if (subject.trim()) parts.push(`subject=${encodeURIComponent(subject.trim())}`);
  if (body.trim()) parts.push(`body=${encodeURIComponent(body.trim())}`);
  return `mailto:${encodeURIComponent(recipient).replace('%40', '@')}${parts.length ? `?${parts.join('&')}` : ''}`;
}

export function escapeVCardText(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

export function foldVCardLine(line) {
  let result = '';
  let bytes = 0;
  for (const character of line) {
    const width = encoder.encode(character).length;
    if (bytes + width > 75) {
      result += '\r\n ';
      bytes = 1;
    }
    result += character;
    bytes += width;
  }
  return result;
}

export function buildContact({ name, email = '', phone = '', organization = '', website = '' }) {
  const fullName = name.trim();
  if (!fullName) throw new Error('Enter a contact name.');
  const fields = [
    'BEGIN:VCARD',
    'VERSION:4.0',
    `FN:${escapeVCardText(fullName)}`,
  ];
  if (email.trim()) fields.push(`EMAIL:${escapeVCardText(email.trim())}`);
  if (phone.trim()) fields.push(`TEL;VALUE=text:${escapeVCardText(phone.trim())}`);
  if (organization.trim()) fields.push(`ORG:${escapeVCardText(organization.trim())}`);
  if (website.trim()) fields.push(`URL:${website.trim()}`);
  fields.push('END:VCARD');
  return `${fields.map(foldVCardLine).join('\r\n')}\r\n`;
}
