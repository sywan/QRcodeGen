import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { buildVectorSvg } from './vector-export.js';

const urlInput = document.querySelector('#url-input');
const sourceCanvas = document.querySelector('#qr-canvas');
const downloadButton = document.querySelector('#download-button');
const sourceKey = 'qrStudioSourcePage';
const sourceMaxAge = 30 * 60 * 1000;
const isChinese = () => document.documentElement.lang === 'zh-TW';
const t = (english, chinese) => isChinese() ? chinese : english;

function normalizedUrl() {
  const value = urlInput.value.trim();
  if (!value) return '';
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(candidate);
    return ['http:', 'https:', 'mailto:', 'tel:', 'sms:'].includes(url.protocol) ? candidate : '';
  } catch { return ''; }
}

const sourceButton = document.createElement('button');
sourceButton.type = 'button';
sourceButton.className = 'source-page-button';
sourceButton.hidden = true;
document.querySelector('#url-drop').after(sourceButton);
let sourcePage = null;

function sourceLabel() {
  const host = new URL(sourcePage.url).host;
  sourceButton.textContent = t(`Use last webpage: ${host}`, `帶入剛才的網頁：${host}`);
  sourceButton.title = t('Replace the destination URL with this webpage', '將目的地網址改為這個網頁');
}

async function loadSourcePage() {
  if (location.protocol !== 'chrome-extension:' || !globalThis.chrome?.storage?.session) return;
  try {
    const stored = (await chrome.storage.session.get(sourceKey))[sourceKey];
    if (!stored || Date.now() - stored.capturedAt > sourceMaxAge) return;
    const url = new URL(stored.url);
    if (!['http:', 'https:'].includes(url.protocol)) return;
    sourcePage = stored;
    sourceButton.hidden = false;
    sourceLabel();
  } catch { /* A blank editor remains usable without a remembered page. */ }
}

sourceButton.addEventListener('click', () => {
  if (!sourcePage) return;
  if (urlInput.value.trim() && urlInput.value.trim() !== sourcePage.url && !confirm(t('Replace the current URL?', '要取代目前的網址嗎？'))) return;
  urlInput.value = sourcePage.url;
  urlInput.dispatchEvent(new Event('input', { bubbles: true }));
  urlInput.focus();
});
loadSourcePage();

if (location.protocol === 'http:' || location.protocol === 'https:') {
  const storeLink = document.createElement('a');
  storeLink.className = 'extension-link';
  storeLink.href = 'https://chromewebstore.google.com/detail/qr-studio/gelmpodijjkgliekdidklkjgabjfpoao';
  storeLink.target = '_blank';
  storeLink.rel = 'noopener noreferrer';
  document.querySelector('.copyright').after(storeLink);
  function updateStoreLink() { storeLink.textContent = t('Get the Chrome extension ↗', '安裝 Chrome 擴充功能 ↗'); }
  window.addEventListener('qrstudio:languagechange', updateStoreLink);
  updateStoreLink();
}

const presetsPanel = document.createElement('details');
presetsPanel.className = 'control-cluster presets-panel';
presetsPanel.innerHTML = `
  <summary id="presets-heading">Saved Designs</summary>
  <div class="presets-body">
    <div class="preset-save-row">
      <input id="preset-name" type="text" maxlength="40" placeholder="Design name" aria-label="Design name" />
      <button id="preset-save" type="button">Save</button>
    </div>
    <div class="preset-load-row">
      <select id="preset-list" aria-label="Saved designs"></select>
      <button id="preset-apply" type="button">Apply</button>
      <button id="preset-delete" type="button" title="Delete saved design" aria-label="Delete saved design">×</button>
    </div>
    <p id="preset-status" role="status" aria-live="polite"></p>
  </div>`;
document.querySelector('#qr-form').after(presetsPanel);
const presetName = presetsPanel.querySelector('#preset-name');
const presetList = presetsPanel.querySelector('#preset-list');
const presetStatus = presetsPanel.querySelector('#preset-status');
const presetSave = presetsPanel.querySelector('#preset-save');
const presetApply = presetsPanel.querySelector('#preset-apply');
const presetDelete = presetsPanel.querySelector('#preset-delete');
let currentImageFile = null;
let presetMessage = null;
function showPresetStatus(english, chinese) {
  presetMessage = [english, chinese];
  presetStatus.textContent = t(english, chinese);
}
const imageInput = document.querySelector('#image-input');
imageInput.addEventListener('change', () => { currentImageFile = imageInput.files?.[0] || null; });
document.querySelector('#image-drop').addEventListener('drop', (event) => {
  currentImageFile = [...event.dataTransfer.files].find((file) => file.type.startsWith('image/')) || null;
});
document.querySelector('#clear-icon').addEventListener('click', () => { currentImageFile = null; });

function openPresetDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('qr-studio-designs', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('presets', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function presetRequest(mode, action) {
  const db = await openPresetDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('presets', mode);
      const request = action(transaction.objectStore('presets'));
      let result;
      request.onsuccess = () => { result = request.result; };
      request.onerror = () => reject(request.error);
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally { db.close(); }
}

async function refreshPresets(selectedId) {
  const designs = (await presetRequest('readonly', (store) => store.getAll())).sort((a, b) => b.savedAt - a.savedAt);
  presetList.replaceChildren();
  for (const design of designs) {
    const option = document.createElement('option');
    option.value = design.id;
    option.textContent = design.name;
    presetList.append(option);
  }
  if (selectedId) presetList.value = selectedId;
  presetApply.disabled = presetDelete.disabled = designs.length === 0;
  presetsPanel.dataset.count = String(designs.length);
  return designs;
}

async function reducedImage(file) {
  if (!file) return null;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
    const reduced = document.createElement('canvas');
    reduced.width = Math.max(1, Math.round(bitmap.width * scale));
    reduced.height = Math.max(1, Math.round(bitmap.height * scale));
    reduced.getContext('2d').drawImage(bitmap, 0, 0, reduced.width, reduced.height);
    bitmap.close();
    return await new Promise((resolve, reject) => reduced.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Image encoding failed')), 'image/png'));
  } catch {
    if (file.size <= 2 * 1024 * 1024) return file;
    throw new Error('Image is too large to save');
  }
}

function currentDesign() {
  const selected = (selector) => document.querySelector(selector);
  return {
    theme: selected('.theme-button[aria-checked="true"]')?.dataset.theme || 'ink',
    style: selected('.style-button[aria-checked="true"]')?.dataset.style || 'square',
    safeArea: selected('#reset-safe-area').disabled ? null : Number(selected('#safe-area-size').value),
    iconScale: Number(selected('#icon-scale').value),
    inscription: selected('#inscription-input').value,
    inscriptionSize: Number(selected('#inscription-size').value),
    inscriptionX: Number(selected('#inscription-x').value),
    inscriptionY: Number(selected('#inscription-y').value),
    inscriptionColor: selected('.color-swatch.is-selected')?.dataset.color || selected('#custom-inscription-color').value,
  };
}

presetSave.addEventListener('click', async () => {
  const name = presetName.value.trim();
  if (!name) { presetName.focus(); showPresetStatus('Enter a design name.', '請輸入設計名稱。'); return; }
  presetSave.disabled = true;
  try {
    const designs = await refreshPresets();
    if (designs.length >= 20) { showPresetStatus('20 designs maximum. Delete one first.', '最多儲存 20 個設計，請先刪除一個。'); return; }
    const icon = document.querySelector('#image-drop').classList.contains('has-image') ? await reducedImage(currentImageFile) : null;
    const design = { id: crypto.randomUUID(), name, savedAt: Date.now(), ...currentDesign(), icon };
    await presetRequest('readwrite', (store) => store.put(design));
    await refreshPresets(design.id);
    presetName.value = '';
    showPresetStatus('Design saved locally.', '設計已儲存在此裝置。');
  } catch { showPresetStatus('Could not save this design.', '無法儲存這個設計。'); }
  finally { presetSave.disabled = false; }
});

async function waitForImage() {
  if (document.querySelector('#image-drop').classList.contains('has-image')) return;
  await new Promise((resolve, reject) => {
    const target = document.querySelector('#image-drop');
    const observer = new MutationObserver(() => {
      if (target.classList.contains('has-image')) { clearTimeout(timer); observer.disconnect(); resolve(); }
    });
    const timer = setTimeout(() => { observer.disconnect(); reject(new Error('Image load timed out')); }, 5000);
    observer.observe(target, { attributes: true, attributeFilter: ['class'] });
  });
}

async function applyDesign(design) {
  document.querySelector('#clear-icon').click();
  if (design.icon) {
    const file = new File([design.icon], `${design.name}.png`, { type: design.icon.type || 'image/png' });
    const transfer = new DataTransfer();
    transfer.items.add(file);
    imageInput.files = transfer.files;
    imageInput.dispatchEvent(new Event('change', { bubbles: true }));
    await waitForImage();
  }
  document.querySelector(`.theme-button[data-theme="${design.theme}"]`)?.click();
  document.querySelector(`.style-button[data-style="${design.style}"]`)?.click();
  const setRange = (id, value) => {
    const input = document.querySelector(id);
    input.value = String(value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  if (design.safeArea === null) document.querySelector('#reset-safe-area').click();
  else setRange('#safe-area-size', design.safeArea);
  if (design.icon) setRange('#icon-scale', design.iconScale);
  const inscription = document.querySelector('#inscription-input');
  inscription.value = design.inscription;
  inscription.dispatchEvent(new Event('input', { bubbles: true }));
  setRange('#inscription-size', design.inscriptionSize);
  setRange('#inscription-x', design.inscriptionX);
  setRange('#inscription-y', design.inscriptionY);
  const swatch = [...document.querySelectorAll('.color-swatch')].find((item) => item.dataset.color.toLowerCase() === design.inscriptionColor.toLowerCase());
  if (swatch) swatch.click();
  else {
    const picker = document.querySelector('#custom-inscription-color');
    picker.value = design.inscriptionColor;
    picker.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

presetApply.addEventListener('click', async () => {
  const design = await presetRequest('readonly', (store) => store.get(presetList.value));
  if (!design) return;
  try {
    await applyDesign(design);
    showPresetStatus('Design applied. Destination URL was not changed.', '已套用設計；目的地網址沒有變更。');
  } catch { showPresetStatus('Could not load the saved image.', '無法載入儲存的圖片。'); }
});

presetDelete.addEventListener('click', async () => {
  if (!presetList.value || !confirm(t('Delete this saved design?', '刪除這個設計嗎？'))) return;
  try {
    await presetRequest('readwrite', (store) => store.delete(presetList.value));
    await refreshPresets();
    showPresetStatus('Design deleted.', '設計已刪除。');
  } catch { showPresetStatus('Could not delete this design.', '無法刪除這個設計。'); }
});
refreshPresets().catch(() => { showPresetStatus('Local design storage is unavailable.', '無法使用本機設計儲存空間。'); });

const exportOptions = document.createElement('div');
exportOptions.className = 'export-options';
exportOptions.innerHTML = `
  <label><span id="format-label">Format</span><select id="export-format"><option value="png">PNG</option><option value="svg">SVG</option></select></label>
  <label><span id="size-label">Size</span><select id="export-size"><option value="720">720 px</option><option value="1024">1024 px</option><option value="2048">2048 px</option><option value="4096">4096 px</option></select></label>
  <label><span id="margin-label">Print Margin</span><select id="export-margin"><option value="2">2 modules</option><option value="4" selected>4 modules</option><option value="8">8 modules</option></select></label>`;
document.querySelector('.actions').before(exportOptions);
const formatSelect = exportOptions.querySelector('#export-format');
const sizeSelect = exportOptions.querySelector('#export-size');
const marginSelect = exportOptions.querySelector('#export-margin');
const scanStatus = document.createElement('p');
scanStatus.className = 'scan-status';
scanStatus.setAttribute('role', 'status');
scanStatus.setAttribute('aria-live', 'polite');
document.querySelector('#qr-stage').after(scanStatus);

function exportColors() {
  const swatch = document.querySelector('.theme-button[aria-checked="true"] .swatch');
  return {
    foreground: swatch?.style.getPropertyValue('--fg').trim() || '#111827',
    background: swatch?.style.getPropertyValue('--bg').trim() || '#fffaf0',
  };
}

function getExportCanvas(size = Number(sizeSelect.value)) {
  const url = normalizedUrl();
  if (!url) throw new Error('Destination URL is empty');
  const count = QRCode.create(url, { errorCorrectionLevel: 'H' }).modules.size;
  const margin = Number(marginSelect.value);
  const unit = size / (count + 2 * margin);
  const extra = (margin - 2) * unit;
  const output = document.createElement('canvas');
  output.width = output.height = size;
  const context = output.getContext('2d');
  context.fillStyle = exportColors().background;
  context.fillRect(0, 0, size, size);
  context.drawImage(sourceCanvas, extra, extra, size - 2 * extra, size - 2 * extra);
  return output;
}

function checkScan() {
  if (!normalizedUrl()) { scanStatus.textContent = ''; scanStatus.dataset.state = ''; return false; }
  if (downloadButton.disabled) {
    scanStatus.textContent = t('Adjust the inscription before exporting.', '請先調整題字，再匯出。');
    scanStatus.dataset.state = 'warning';
    return false;
  }
  try {
    const output = getExportCanvas(720);
    const pixels = output.getContext('2d').getImageData(0, 0, 720, 720);
    const result = jsQR(pixels.data, 720, 720, { inversionAttempts: 'attemptBoth' });
    if (result?.data === normalizedUrl()) {
      scanStatus.textContent = t('Scan check passed. Test the final print with a phone.', '解碼檢查通過；印刷前仍請用手機試掃。');
      scanStatus.dataset.state = 'pass';
      return true;
    }
  } catch { /* Treat decoder or canvas failures as unverified, not as proof of invalidity. */ }
  scanStatus.textContent = t('Scan could not be verified. Try Square style, stronger contrast, a smaller center area or shorter URL.', '無法驗證掃描。請試用方形樣式、提高對比、縮小中央區或縮短網址。');
  scanStatus.dataset.state = 'warning';
  return false;
}

let scanTimer;
function scheduleScan() {
  clearTimeout(scanTimer);
  scanTimer = setTimeout(checkScan, 320);
}
document.querySelector('#qr-form').addEventListener('input', scheduleScan);
document.querySelector('#qr-form').addEventListener('change', scheduleScan);
document.querySelector('.control-panel').addEventListener('click', scheduleScan);
document.querySelector('#qr-frame').addEventListener('pointerup', scheduleScan);
new MutationObserver(scheduleScan).observe(document.querySelector('#image-status'), { childList: true, characterData: true, subtree: true });

function saveFile(blob, name) {
  const link = document.createElement('a');
  const objectUrl = URL.createObjectURL(blob);
  link.href = objectUrl;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
}

async function download() {
  if (formatSelect.value === 'svg') {
    const colors = exportColors();
    const shape = document.querySelector('.style-button[aria-checked="true"]')?.dataset.style || 'square';
    const svg = buildVectorSvg({ url: normalizedUrl(), canvas: sourceCanvas, size: Number(sizeSelect.value), margin: Number(marginSelect.value), shape, ...colors });
    saveFile(new Blob([svg], { type: 'image/svg+xml' }), 'qr-code.svg');
    return;
  }
  const output = getExportCanvas();
  const blob = await new Promise((resolve, reject) => output.toBlob((value) => value ? resolve(value) : reject(new Error('PNG encoding failed')), 'image/png'));
  saveFile(blob, 'qr-code.png');
}

window.QRStudioFeatures = { getExportCanvas, checkBeforeExport: checkScan, download };

function renderFeatureLanguage() {
  presetsPanel.querySelector('#presets-heading').textContent = t('Saved Designs', '已存設計');
  presetName.placeholder = t('Design name', '設計名稱');
  presetName.setAttribute('aria-label', presetName.placeholder);
  presetList.setAttribute('aria-label', t('Saved designs', '已存設計'));
  presetSave.textContent = t('Save', '儲存');
  presetApply.textContent = t('Apply', '套用');
  presetDelete.title = t('Delete saved design', '刪除設計');
  presetDelete.setAttribute('aria-label', presetDelete.title);
  if (presetMessage) presetStatus.textContent = t(...presetMessage);
  exportOptions.querySelector('#format-label').textContent = t('Format', '格式');
  exportOptions.querySelector('#size-label').textContent = t('Size', '尺寸');
  exportOptions.querySelector('#margin-label').textContent = t('Print Margin', '印刷留白');
  [...marginSelect.options].forEach((option) => { option.textContent = t(`${option.value} modules`, `${option.value} 格`); });
  downloadButton.textContent = t(`Download ${formatSelect.value.toUpperCase()}`, `下載 ${formatSelect.value.toUpperCase()}`);
  if (sourcePage) sourceLabel();
  if (scanStatus.textContent) checkScan();
}
formatSelect.addEventListener('change', renderFeatureLanguage);
window.addEventListener('qrstudio:languagechange', renderFeatureLanguage);
renderFeatureLanguage();
scheduleScan();
