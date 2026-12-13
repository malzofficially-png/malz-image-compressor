'use strict';
const $ = id => document.getElementById(id);
const scope = document.body.dataset.app + ':';
const escapeText = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
let dismiss;
function notify(message) {
  $('notice').textContent = message;
  clearTimeout(dismiss);
  dismiss = setTimeout(() => $('notice').textContent = '', 3600);
}
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(scope + key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(scope + key, JSON.stringify(value)); return true; }
  catch { notify('Storage unavailable. Export your work before leaving.'); return false; }
}
function theme(mode) {
  document.documentElement.dataset.theme = mode;
  $('theme').setAttribute('aria-label', 'Use ' + (mode === 'dark' ? 'light' : 'dark') + ' mode');
  $('sun').hidden = mode !== 'dark';
  $('moon').hidden = mode === 'dark';
}
theme(read('theme', 'dark'));
$('theme').onclick = () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  theme(next);
  save('theme', next);
};
async function copy(value) {
  try { await navigator.clipboard.writeText(value); notify('Copied to clipboard'); }
  catch { notify('Copy unavailable. Select the text and copy manually.'); }
}
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function reveal(nodes) {
  nodes.forEach((element, i) => {
    element.style.setProperty('--delay', Math.min(i, 9) * 55 + 'ms');
    element.classList.add('enter');
  });
}
reveal(document.querySelectorAll('header,.intro,.card,.card > *,footer'));
window.addEventListener('load', () => document.body.classList.remove('loading'));
window.addEventListener('error', () => notify('Something went wrong. Please reload and try again.'));
