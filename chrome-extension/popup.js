const currentPageButton = document.querySelector('#current-page');
const openButton = document.querySelector('#open-app');
const status = document.querySelector('#page-status');
const languageButton = document.querySelector('#popup-language');
const versionText = document.querySelector('#extension-version');
const updateNotice = document.querySelector('#update-notice');
const ignoreUpdateButton = document.querySelector('#ignore-update');
const applyUpdateButton = document.querySelector('#apply-update');
const currentVersion = chrome.runtime.getManifest().version;
const SOURCE_KEY = 'qrStudioSourcePage';
const SOURCE_MAX_AGE = 30 * 60 * 1000;
let language = localStorage.getItem('qr-studio-language') === 'zh-TW' ? 'zh-TW' : 'en';
let availableVersion = '';
let sourcePage = null;

versionText.textContent = currentVersion;

const words = {
  description: ['Generate polished QR codes with icons and inscriptions.', '製作具有圖示與題字的精美 QR Code。'],
  current: ['Create QR for this page', '為這個網頁建立 QR'],
  previous: ['Create QR for last webpage', '為剛才的網頁建立 QR'],
  open: ['Open Blank Studio', '開啟空白工作室'],
  unavailable: ['This page has no shareable web URL. Open a regular website and try again.', '這個頁面沒有可分享的網址。請開啟一般網站後再試。'],
  readError: ['Could not read the current page URL.', '無法讀取目前分頁網址。'],
  update: ['Update available', '有新版本'],
  ignore: ['Ignore', '忽略'],
  upgrade: ['Upgrade', '更新'],
  upgrading: ['Upgrading...', '更新中…'],
  version: ['Version', '版本'],
};

const localize = (key) => words[key][language === 'zh-TW' ? 1 : 0];
function renderLanguage() {
  document.documentElement.lang = language;
  document.querySelector('#popup-description').textContent = localize('description');
  currentPageButton.textContent = localize(sourcePage?.isPrevious ? 'previous' : 'current');
  openButton.textContent = localize('open');
  document.querySelector('#update-heading').textContent = localize('update');
  ignoreUpdateButton.textContent = localize('ignore');
  applyUpdateButton.textContent = applyUpdateButton.disabled ? localize('upgrading') : localize('upgrade');
  document.querySelector('#version-label').textContent = localize('version');
  document.querySelector('#update-description').textContent = language === 'zh-TW'
    ? `QR Studio ${availableVersion} 已就緒，可立即更新擴充功能。`
    : `QR Studio version ${availableVersion} is ready. Upgrade now to use the latest extension build.`;
  languageButton.textContent = language === 'zh-TW' ? 'EN' : '繁中';
  languageButton.setAttribute('aria-label', language === 'zh-TW' ? 'Switch to English' : '切換至繁體中文');
}

function isWebUrl(value) {
  try { return ['http:', 'https:'].includes(new URL(value).protocol); }
  catch { return false; }
}

async function rememberCurrentPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (isWebUrl(tab?.url)) {
    const page = { url: tab.url, title: tab.title || '', capturedAt: Date.now() };
    await chrome.storage.session.set({ [SOURCE_KEY]: page });
    sourcePage = { ...page, isPrevious: false };
  } else {
    const stored = (await chrome.storage.session.get(SOURCE_KEY))[SOURCE_KEY];
    sourcePage = stored && isWebUrl(stored.url) && Date.now() - stored.capturedAt < SOURCE_MAX_AGE
      ? { ...stored, isPrevious: true } : null;
  }
  currentPageButton.disabled = !sourcePage;
  renderLanguage();
}

languageButton.addEventListener('click', () => {
  language = language === 'en' ? 'zh-TW' : 'en';
  localStorage.setItem('qr-studio-language', language);
  status.textContent = '';
  renderLanguage();
});

const sendRuntimeMessage = (message) =>
  new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => resolve(response));
  });

const showUpdateNotice = (notice) => {
  if (!notice || notice.ignored || notice.version === currentVersion) {
    updateNotice.hidden = true;
    return;
  }

  availableVersion = notice.version;
  renderLanguage();
  updateNotice.hidden = false;
};

const refreshUpdateNotice = async () => {
  const response = await sendRuntimeMessage({ type: 'get-update-notice' });
  showUpdateNotice(response?.notice);
};

openButton?.addEventListener('click', async () => {
  try { await rememberCurrentPage(); } catch { /* The blank editor still works. */ }
  chrome.tabs.create({ url: chrome.runtime.getURL('app/index.html') });
});

currentPageButton.addEventListener('click', async () => {
  status.textContent = '';
  try {
    await rememberCurrentPage();
    if (!sourcePage) {
      status.textContent = localize('unavailable');
      return;
    }
    const appUrl = new URL(chrome.runtime.getURL('app/index.html'));
    appUrl.searchParams.set('url', sourcePage.url);
    await chrome.tabs.create({ url: appUrl.href });
  } catch {
    status.textContent = localize('readError');
  }
});

ignoreUpdateButton?.addEventListener('click', async () => {
  await sendRuntimeMessage({ type: 'ignore-update' });
  updateNotice.hidden = true;
});

applyUpdateButton?.addEventListener('click', async () => {
  applyUpdateButton.disabled = true;
  applyUpdateButton.textContent = localize('upgrading');
  await sendRuntimeMessage({ type: 'apply-update' });
});

renderLanguage();
refreshUpdateNotice();
rememberCurrentPage().catch(() => {
  currentPageButton.disabled = true;
  status.textContent = localize('readError');
});
