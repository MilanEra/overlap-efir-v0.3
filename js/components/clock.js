/* ================================================================
   OVERLAP — js/components/clock.js
   Minimal browser clock in the header corner: HH:MM local time.
   Design will be revisited later; for now it's just digits + colon.
================================================================ */

import { $, pad2 } from '../utils.js';
import { t } from '../i18n/en.js';

export function initClock() {
  const node = $('#headerClock');
  if (!node) return;

  node.setAttribute('aria-label', t('clock.aria'));

  let last = '';

  function render() {
    const now = new Date();
    const text = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    if (text !== last) {
      last = text;
      node.textContent = text;
      node.setAttribute('datetime', now.toISOString());
    }
  }

  render();
  setInterval(render, 1000);
}