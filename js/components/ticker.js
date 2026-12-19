/* ================================================================
   OVERLAP — js/components/ticker.js
   LIVE ticker: seamless loop, pause on hover, keyboard accessible.
   Click handlers: eventId → open modal, goto → navigate to date.
================================================================ */

import { el, esc } from '../utils.js';
import { t } from '../i18n/en.js';

export function initTicker(items, actions) {
  const flow = document.getElementById('tickerFlow');
  const liveLabel = document.getElementById('tickerLiveLabel');
  if (liveLabel) liveLabel.textContent = t('ticker.live');
  if (!flow) return;
  flow.textContent = '';

  if (!items || !items.length) {
    flow.appendChild(el('span', 'tk-i', t('ticker.empty')));
    return;
  }

  /* two passes for seamless -50% loop */
  for (let pass = 0; pass < 2; pass++) {
    items.forEach(item => {
      const isLink = !!(item.eventId || item.goto);
      const span = el('span', 'tk-i' + (isLink ? ' link' : ''), esc(item.text));

      if (isLink) {
        span.tabIndex = 0;
        span.setAttribute('role', 'button');

        if (item.eventId) span.title = t('ticker.openEvent');
        else if (item.goto) span.title = t('ticker.showOnCalendar');

        const activate = () => {
          if (item.eventId) actions.openEvent(item.eventId);
          else if (item.goto) actions.gotoDate(item.goto);
        };

        span.addEventListener('click', activate);
        span.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activate();
          }
        });

        /* second pass: duplicate is invisible to screen readers */
        if (pass === 1) {
          span.setAttribute('aria-hidden', 'true');
          span.tabIndex = -1;
        }
      }

      flow.appendChild(span);
    });
  }
}