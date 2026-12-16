import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Keyboard } from '@capacitor/keyboard';
import { Network } from '@capacitor/network';
import { Share } from '@capacitor/share';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';

const root = document.documentElement;
const safeFileName = name => String(name).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 't360-file';

async function openExternal(url) {
  const target = new URL(url, window.location.href);
  if (!['http:', 'https:'].includes(target.protocol)) throw new Error('Unsupported external URL');
  await Browser.open({ url: target.href });
}

async function saveFile(fileName, content, mimeType) {
  const name = safeFileName(fileName);
  const written = await Filesystem.writeFile({
    path: `t360-exports/${name}`,
    directory: Directory.Cache,
    data: String(content),
    encoding: Encoding.UTF8,
    recursive: true
  });
  await Share.share({ title: name, files: [written.uri], dialogTitle: name });
  return { fileName: name, mimeType };
}

async function shareListing({ title, url }) {
  const target = new URL(url);
  if (!['http:', 'https:'].includes(target.protocol)) throw new Error('Unsupported share URL');
  await Share.share({ title: title || 'Tregtari360', url: target.href, dialogTitle: title || 'Tregtari360' });
}

Object.defineProperty(window, 'T360NativeUI', {
  value: Object.freeze({ openExternal, saveFile, shareListing }),
  writable: false,
  configurable: false
});

document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = event.target.closest('a[href]');
  if (!anchor || anchor.hasAttribute('download')) return;
  const href = anchor.getAttribute('href');
  if (!href || href.startsWith('#')) return;
  let destination;
  try { destination = new URL(href, window.location.href); } catch { return; }
  if (!['http:', 'https:'].includes(destination.protocol)) return;
  if (destination.origin === window.location.origin && !anchor.target) return;
  event.preventDefault();
  openExternal(destination.href).catch(() => { window.location.href = destination.href; });
});

App.addListener('backButton', async ({ canGoBack }) => {
  const dialog = document.querySelector('#dialog');
  if (dialog?.open) {
    dialog.close();
    return;
  }
  const route = window.location.hash.slice(1) || 'home';
  if (route !== 'home') {
    if (canGoBack) window.history.back();
    else window.location.hash = 'home';
    return;
  }
  try { await App.minimizeApp(); } catch { await App.exitApp(); }
});

const appScheme = 'dev.ergys.tregtari360';
const handleAppUrl = async url => {
  let target;
  try { target = new URL(url); } catch { return; }
  if (target.protocol !== `${appScheme}:` && target.hostname !== 'tregtari360.ergys.dev') return;
  await Browser.close().catch(() => {});
  window.dispatchEvent(new CustomEvent('t360-app-url-open', { detail: { url: target.href } }));
};
App.addListener('appUrlOpen', ({ url }) => { handleAppUrl(url); });
App.getLaunchUrl().then(result => { if (result?.url) return handleAppUrl(result.url); }).catch(() => {});

const keyboardVisible = () => {
  root.classList.add('keyboard-open');
  setTimeout(() => {
    const active = document.activeElement;
    if (active?.matches('input, textarea, select')) active.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, 80);
};
const keyboardHidden = () => root.classList.remove('keyboard-open');
Keyboard.addListener('keyboardWillShow', keyboardVisible);
Keyboard.addListener('keyboardDidShow', keyboardVisible);
Keyboard.addListener('keyboardWillHide', keyboardHidden);
Keyboard.addListener('keyboardDidHide', keyboardHidden);

const publishNetwork = connected => window.dispatchEvent(new CustomEvent('t360-network', { detail: { connected } }));
Network.addListener('networkStatusChange', status => publishNetwork(Boolean(status.connected)));
Network.getStatus().then(status => publishNetwork(Boolean(status.connected))).catch(() => {});

SystemBars.setStyle({ style: SystemBarsStyle.Light }).catch(() => {});
