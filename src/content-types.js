import QRCode from 'qrcode';
import { buildEmail, buildContact } from './qr-content.js';

const urlInput = document.querySelector('#url-input');
const urlLabel = document.querySelector('label[for="url-input"]');
const urlDrop = document.querySelector('#url-drop');
const urlStatus = document.querySelector('#url-status');
const selector = document.createElement('div');
selector.className = 'content-type-control';
selector.setAttribute('role', 'group');
selector.setAttribute('aria-label', 'Content Type');
selector.innerHTML = '<button type="button" data-type="web" aria-pressed="true">Web link</button><button type="button" data-type="email" aria-pressed="false">Email</button><button type="button" data-type="contact" aria-pressed="false">Contact card</button>';
urlLabel.parentElement.prepend(selector);

const fields = document.createElement('div');
fields.className = 'content-fields';
fields.innerHTML = `
  <div class="content-field-grid" data-content="email" hidden>
    <label><span data-key="recipient">To</span><input id="email-address" type="email" autocomplete="email" placeholder="name@example.com" maxlength="200"></label>
    <label><span data-key="subject">Subject</span><input id="email-subject" type="text" maxlength="120"></label>
    <label class="content-field-wide"><span data-key="message">Message</span><textarea id="email-body" rows="2" maxlength="400"></textarea></label>
  </div>
  <div class="content-field-grid" data-content="contact" hidden>
    <label><span data-key="name">Name</span><input id="contact-name" type="text" autocomplete="name" maxlength="80"></label>
    <label><span data-key="email">Email</span><input id="contact-email" type="email" autocomplete="email" maxlength="200"></label>
    <label><span data-key="phone">Phone</span><input id="contact-phone" type="tel" autocomplete="tel" maxlength="40"></label>
    <label><span data-key="organization">Organization</span><input id="contact-organization" type="text" autocomplete="organization" maxlength="80"></label>
    <label class="content-field-wide"><span data-key="website">Website</span><input id="contact-website" type="url" autocomplete="url" placeholder="https://example.com" maxlength="200"></label>
  </div>
  <p id="content-status" role="status" aria-live="polite" hidden></p>
  <details id="encoded-content" hidden><summary>Encoded content</summary><pre></pre></details>`;
urlStatus.after(fields);
let currentType = 'web';
const status = fields.querySelector('#content-status');
const encoded = fields.querySelector('#encoded-content');
const get = (id) => fields.querySelector(id).value.trim();
const zh = () => document.documentElement.lang === 'zh-TW';
const tr = (en, tw) => zh() ? tw : en;

function refresh() {
  const type = currentType;
  for (const button of selector.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.type === type));
  window.QRStudioContentType = type;
  urlLabel.hidden = urlInput.hidden = urlDrop.hidden = urlStatus.hidden = type !== 'web';
  for (const panel of fields.querySelectorAll('[data-content]')) panel.hidden = panel.dataset.content !== type;
  status.hidden = encoded.hidden = type === 'web';
  window.QRStudioEmptyLabel = type === 'email' ? 'Add an email address' : type === 'contact' ? 'Add a contact name' : 'Add a URL';
  window.QRStudioEmptyLabelZh = type === 'email' ? '輸入電子郵件地址' : type === 'contact' ? '輸入聯絡人姓名' : '輸入網址';
  if (type === 'web') {
    window.QRStudioPayload = undefined;
  } else {
    try {
      let payload;
      if (type === 'email') {
        payload = buildEmail({ address: get('#email-address'), subject: get('#email-subject'), body: get('#email-body') });
      } else {
        const email = get('#contact-email');
        const website = get('#contact-website');
        if (email && !fields.querySelector('#contact-email').checkValidity()) throw new Error('Enter a valid contact email address.');
        if (website && !/^https?:\/\//i.test(website)) throw new Error('Website must start with https:// or http://.');
        if (website && !fields.querySelector('#contact-website').checkValidity()) throw new Error('Enter a valid website URL.');
        payload = buildContact({ name: get('#contact-name'), email, phone: get('#contact-phone'), organization: get('#contact-organization'), website });
      }
      QRCode.create(payload, { errorCorrectionLevel: 'H' });
      window.QRStudioPayload = payload;
      status.textContent = tr('Ready to generate.', '可以產生 QR Code。');
      status.dataset.state = 'ready';
      encoded.querySelector('pre').textContent = payload;
      encoded.hidden = false;
    } catch (error) {
      window.QRStudioPayload = '';
      const message = error.message;
      status.textContent = message.includes('amount of data') || message.includes('too big')
        ? tr('Content is too long for this QR code. Shorten the text.', '內容過長，請縮短文字。')
        : tr(message, ({
          'Enter a valid email address.': '請輸入有效的電子郵件地址。',
          'Enter a contact name.': '請輸入聯絡人姓名。',
          'Enter a valid contact email address.': '請輸入有效的聯絡人電子郵件。',
          'Website must start with https:// or http://.': '網站網址須以 https:// 或 http:// 開頭。',
          'Enter a valid website URL.': '請輸入有效的網站網址。',
        })[message] || '無法產生 QR Code，請縮短內容。');
      status.dataset.state = 'error';
      encoded.hidden = true;
      encoded.querySelector('pre').textContent = '';
    }
  }
  urlInput.dispatchEvent(new Event('input', { bubbles: true }));
  window.dispatchEvent(new CustomEvent('qrstudio:contentchange', { detail: { type } }));
}

selector.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-type]');
  if (!button || button.dataset.type === currentType) return;
  currentType = button.dataset.type;
  refresh();
});
fields.addEventListener('input', refresh);
window.addEventListener('qrstudio:languagechange', () => {
  selector.setAttribute('aria-label', tr('Content Type', '內容類型'));
  selector.querySelector('[data-type="web"]').textContent = tr('Web link', '網頁連結');
  selector.querySelector('[data-type="email"]').textContent = tr('Email', '電子郵件');
  selector.querySelector('[data-type="contact"]').textContent = tr('Contact card', '電子名片');
  const labels = { recipient: ['To', '收件者'], subject: ['Subject', '主旨'], message: ['Message', '內容'], name: ['Name', '姓名'], email: ['Email', '電子郵件'], phone: ['Phone', '電話'], organization: ['Organization', '單位'], website: ['Website', '網站'] };
  for (const node of fields.querySelectorAll('[data-key]')) node.textContent = tr(...labels[node.dataset.key]);
  encoded.querySelector('summary').textContent = tr('Encoded content', '編碼內容');
  refresh();
});
refresh();
