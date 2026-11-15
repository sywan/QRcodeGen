const urlInput = document.querySelector('#url-input');
const urlStatus = document.querySelector('#url-status');
const downloadButton = document.querySelector('#download-button');
const copyButton = document.querySelector('#copy-button');
const canvas = document.querySelector('#qr-canvas');
const copyright = document.querySelector('.copyright');
const englishCopyright = copyright.textContent;

const strings = {
  'Destination URL': '目的地網址',
  Appearance: '外觀',
  'Color Theme': '色彩主題',
  'QR Style': 'QR 樣式',
  'Center Content': '中央內容',
  'Safe Center Area': '中央安全區',
  'Center Image': '中央圖片',
  'Icon Size': '圖示大小',
  'Inscription Layout': '文字配置',
  'Personal Inscription': '個人題字',
  'Text Color': '文字顏色',
  'Text Size': '文字大小',
  'Text X': '文字 X',
  'Text Y': '文字 Y',
  Auto: '自動',
  Clear: '清除',
  'Select or drop image': '選取或拖入圖片',
  'PNG, JPG, SVG, WebP': 'PNG、JPG、SVG、WebP',
  'Short message': '簡短題字',
  'Download PNG': '下載 PNG',
  'Copy PNG': '複製 PNG',
  'Install App': '安裝應用程式',
  Ink: '墨色', Forest: '森林', Plum: '梅紫', Ocean: '海洋', Ember: '暖焰', Graphite: '石墨',
  Square: '方形', Rounded: '圓角', Dotted: '圓點', Soft: '柔角', Mosaic: '馬賽克', Capsule: '膠囊',
  'Enter a URL to generate a QR code.': '輸入網址以產生 QR Code。',
  'Center area is 0%, so the center image is hidden.': '中央安全區為 0%，圖片目前不會顯示。',
  'Center area is 0%. Increase the safe center area or clear the inscription.': '中央安全區為 0%。請放大安全區或清除題字。',
  'Too large for the safe center area. Reduce text size, enlarge the safe area, shorten it, or clear the inscription.': '題字超出中央安全區。請縮小文字、放大安全區、縮短題字，或清除題字。',
  'PNG copy is not available in this browser.': '此瀏覽器無法複製 PNG。',
  'Clipboard permission was not granted.': '未取得剪貼簿權限。',
  'QR code copied as PNG.': '已複製 QR Code PNG。',
  'That image could not be loaded.': '無法載入這張圖片。',
  'Ink text': '墨色文字',
  'Warm white text': '暖白文字',
  'Teal text': '青綠文字',
  'Copper text': '銅色文字',
  'Blue text': '藍色文字',
  'Pick custom text color': '自訂文字顏色',
  'Color theme': '色彩主題',
  'QR style': 'QR 樣式',
  'Inscription color': '題字顏色',
  'Generated QR code': '已產生的 QR Code',
};

const staticNodes = [
  ...document.querySelectorAll('.field-label, .cluster-header h2, .text-button, .upload-title, .theme-button > span:last-child, .style-button > span:last-child, #download-button, #copy-button'),
];
for (const node of staticNodes) node.dataset.en = node.textContent.trim();

const attributes = [
  [urlInput, 'placeholder', 'https://your-site.com'],
  [document.querySelector('#inscription-input'), 'placeholder', 'Short message'],
  ...[...document.querySelectorAll('[aria-label]')].map((node) => [node, 'aria-label', node.getAttribute('aria-label')]),
];
const dynamicNodes = [urlStatus, document.querySelector('#inscription-status'), document.querySelector('#image-status'), document.querySelector('#safe-area-value')];
let language = localStorage.getItem('qr-studio-language') === 'zh-TW' ? 'zh-TW' : 'en';

function translate(value) {
  if (strings[value]) return strings[value];
  if (value.startsWith('Using ')) return `使用中：${value.slice(6)}`;
  if (value.startsWith('Auto ')) return `自動 ${value.slice(5)}`;
  return value;
}

function renderLanguage() {
  document.documentElement.lang = language;
  copyright.textContent = language === 'zh-TW'
    ? englishCopyright.replace('Copyright', '著作權').replace('Version', '版本')
    : englishCopyright;
  for (const node of staticNodes) node.textContent = language === 'zh-TW' ? translate(node.dataset.en) : node.dataset.en;
  for (const [node, attribute, english] of attributes) {
    if (!node) continue;
    node.setAttribute(attribute, language === 'zh-TW' ? translate(english) : english);
  }
  for (const node of dynamicNodes) {
    if (!node) continue;
    if (node.dataset.sourceEn === undefined) node.dataset.sourceEn = node.textContent;
    node.textContent = language === 'zh-TW' ? translate(node.dataset.sourceEn) : node.dataset.sourceEn;
  }
  document.querySelector('#install-app-button')?.setAttribute('data-language', language);
  const installButton = document.querySelector('#install-app-button');
  if (installButton) installButton.textContent = language === 'zh-TW' ? strings['Install App'] : 'Install App';
  languageButton.textContent = language === 'zh-TW' ? 'EN' : '繁中';
  languageButton.setAttribute('aria-label', language === 'zh-TW' ? 'Switch to English' : '切換至繁體中文');
  urlInput.dispatchEvent(new Event('input', { bubbles: true }));
  requestAnimationFrame(drawEmptyPrompt);
  window.dispatchEvent(new CustomEvent('qrstudio:languagechange', { detail: { language } }));
}

function drawEmptyPrompt() {
  if (language !== 'zh-TW' || urlInput.value.trim()) return;
  const context = canvas.getContext('2d');
  const color = context.getImageData(0, 0, 1, 1).data;
  context.fillStyle = `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
  context.fillRect(180, 315, 360, 90);
  context.fillStyle = '#6f7568';
  context.font = '500 28px Inter, system-ui, sans-serif';
  context.textAlign = 'center';
  context.fillText('輸入網址', 360, 368);
}

const languageButton = document.createElement('button');
languageButton.type = 'button';
languageButton.className = 'language-toggle';
document.querySelector('.brand-row').append(languageButton);
languageButton.addEventListener('click', () => {
  language = language === 'en' ? 'zh-TW' : 'en';
  localStorage.setItem('qr-studio-language', language);
  renderLanguage();
  clearFeedback();
});

for (const node of dynamicNodes) {
  if (!node) continue;
  node.dataset.sourceEn = node.textContent;
  new MutationObserver(() => {
    const current = node.textContent;
    const previous = node.dataset.sourceEn || '';
    if (current !== previous && current !== translate(previous)) {
      node.dataset.sourceEn = current;
    }
    const expected = language === 'zh-TW' ? translate(node.dataset.sourceEn) : node.dataset.sourceEn;
    if (current !== expected) node.textContent = expected;
  }).observe(node, { childList: true, characterData: true, subtree: true });
}

// The example is a hint, never QR content. Extension launches may supply a URL once.
const initialUrl = new URL(location.href);
const supplied = initialUrl.searchParams.get('url');
if (supplied !== null) {
  initialUrl.searchParams.delete('url');
  history.replaceState(null, '', `${initialUrl.pathname}${initialUrl.search}${initialUrl.hash}`);
}
urlInput.value = supplied && /^https?:\/\//i.test(supplied) ? supplied : '';
urlInput.dispatchEvent(new Event('input', { bubbles: true }));
urlInput.placeholder = 'https://example.com';
attributes[0][2] = 'https://example.com';
urlInput.addEventListener('input', () => requestAnimationFrame(drawEmptyPrompt));
document.querySelectorAll('.theme-button').forEach((button) => button.addEventListener('click', () => requestAnimationFrame(drawEmptyPrompt)));

const feedback = document.createElement('p');
feedback.className = 'action-feedback';
feedback.setAttribute('role', 'status');
feedback.setAttribute('aria-live', 'polite');
document.querySelector('.actions').after(feedback);
let feedbackTimer;
function clearFeedback() {
  clearTimeout(feedbackTimer);
  feedback.textContent = '';
  feedback.dataset.state = '';
  downloadButton.classList.remove('is-confirmed');
  copyButton.classList.remove('is-confirmed');
}
function showFeedback(button, english, chinese, state = 'success') {
  clearFeedback();
  feedback.textContent = language === 'zh-TW' ? chinese : english;
  feedback.dataset.state = state;
  if (state === 'success') button.classList.add('is-confirmed');
  feedbackTimer = setTimeout(clearFeedback, 3500);
}

downloadButton.addEventListener('click', async (event) => {
  event.stopImmediatePropagation();
  if (downloadButton.disabled) return;
  try {
    if (window.QRStudioFeatures?.download) {
      await window.QRStudioFeatures.checkBeforeExport();
      await window.QRStudioFeatures.download();
      showFeedback(downloadButton, 'Download started', '已開始下載');
      return;
    }
    const link = document.createElement('a');
    link.download = 'qr-code.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    showFeedback(downloadButton, 'Download started', '已開始下載');
  } catch {
    showFeedback(downloadButton, 'Could not start download', '無法開始下載', 'error');
  }
}, true);

copyButton.addEventListener('click', async (event) => {
  event.stopImmediatePropagation();
  if (copyButton.disabled) return;
  if (!navigator.clipboard?.write || !window.ClipboardItem) {
    showFeedback(copyButton, 'PNG copying is unavailable here', '此處無法複製 PNG', 'error');
    return;
  }
  try {
    await window.QRStudioFeatures?.checkBeforeExport?.();
    const output = window.QRStudioFeatures?.getExportCanvas?.() || canvas;
    const blob = await new Promise((resolve, reject) => output.toBlob((result) => result ? resolve(result) : reject(new Error('PNG encoding failed')), 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    showFeedback(copyButton, 'Copied PNG to clipboard', 'PNG 已複製到剪貼簿');
  } catch {
    showFeedback(copyButton, 'Could not copy PNG. Check clipboard permission.', '無法複製 PNG，請檢查剪貼簿權限。', 'error');
  }
}, true);

document.querySelector('#qr-form').addEventListener('submit', (event) => event.preventDefault());
new MutationObserver(() => {
  const installButton = document.querySelector('#install-app-button');
  if (installButton && !installButton.dataset.localized) {
    installButton.dataset.localized = 'true';
    installButton.textContent = language === 'zh-TW' ? strings['Install App'] : 'Install App';
  }
}).observe(document.querySelector('.actions'), { childList: true });
renderLanguage();
