import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('Chrome link menu opens the editor for HTTP(S) links only', () => {
  const handlers = {};
  const menus = [];
  const tabs = [];
  const event = (name) => ({ addListener(callback) { handlers[name] = callback; } });
  const chrome = {
    contextMenus: {
      onClicked: event('clicked'),
      removeAll(callback) { callback(); },
      create(menu) { menus.push(menu); },
    },
    runtime: {
      onInstalled: event('installed'),
      onStartup: event('startup'),
      onUpdateAvailable: event('update'),
      onMessage: event('message'),
      getURL(path) { return `chrome-extension://test/${path}`; },
      getManifest() { return { version: '1.3.0' }; },
    },
    tabs: { create(tab) { tabs.push(tab); } },
    storage: { local: { async get() { return {}; }, async remove() {} } },
    action: { setBadgeText() {}, setBadgeBackgroundColor() {} },
  };
  runInNewContext(readFileSync(new URL('../chrome-extension/background.js', import.meta.url), 'utf8'), { chrome, URL, Date });
  handlers.installed();
  assert.equal(menus.length, 1);
  assert.deepEqual(Array.from(menus[0].contexts), ['link']);
  handlers.clicked({ menuItemId: menus[0].id, linkUrl: 'https://example.org/a?b=1' });
  assert.equal(tabs[0].url, 'chrome-extension://test/app/index.html?url=https%3A%2F%2Fexample.org%2Fa%3Fb%3D1');
  handlers.clicked({ menuItemId: menus[0].id, linkUrl: 'javascript:alert(1)' });
  handlers.clicked({ menuItemId: 'other', linkUrl: 'https://example.org' });
  assert.equal(tabs.length, 1);
});
