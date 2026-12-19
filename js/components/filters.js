/* ================================================================
   OVERLAP — js/components/filters.js
   Sport filter row: multi-select. ALL resets. More dropdown stays
   open for picking multiple extra sports. Tint via CSS color-mix.
================================================================ */

import { el, esc, applyVars } from '../utils.js';
import { t } from '../i18n/en.js';

export function initFilters(ctx, store) {
  const row = document.getElementById('sportRow');
  if (!row) return;
  row.textContent = '';

  row.appendChild(el('span', 'sp-label', t('filters.label')));

  const all = el('button', 'sp-chip all', t('filters.all'));
  all.type = 'button';
  all.dataset.sport = '';
  all.setAttribute('aria-pressed', 'true');
  row.appendChild(all);

  const featured = Object.entries(ctx.sports).filter(([, sp]) => sp.featured);
  const extra = Object.entries(ctx.sports).filter(([, sp]) => !sp.featured);

  featured.forEach(([key, sp]) => {
    const count = ctx.events.filter(ev => ev.sport === key).length;
    const chip = makeChip(key, sp, count);
    chip.classList.add('sp-chip');
    row.appendChild(chip);
  });

  let menu = null;
  let moreBtn = null;
  let open = false;

  if (extra.length) {
    const wrap = el('div', 'sp-more-wrap');

    moreBtn = el('button', 'sp-more-btn');
    moreBtn.type = 'button';
    moreBtn.setAttribute('aria-haspopup', 'true');
    moreBtn.setAttribute('aria-expanded', 'false');
    wrap.appendChild(moreBtn);

    menu = el('div', 'sp-more-menu');
    menu.hidden = true;

    extra.forEach(([key, sp]) => {
      const count = ctx.events.filter(ev => ev.sport === key).length;
      const item = makeChip(key, sp, count);
      item.classList.add('sp-more-item');
      menu.appendChild(item);
    });

    wrap.appendChild(menu);
    row.appendChild(wrap);

    moreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!open);
    });

    menu.addEventListener('click', (e) => {
      const item = e.target.closest('.sp-more-item');
      if (!item) return;
      toggleSport(item.dataset.sport);
    });

    document.addEventListener('click', (e) => {
      if (!open) return;
      if (!wrap.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && open) setOpen(false);
    });
  }

  function setOpen(next) {
    open = next;
    if (menu) menu.hidden = !open;
    if (moreBtn) moreBtn.setAttribute('aria-expanded', String(open));
  }

  function toggleSport(key) {
    if (!key) return;
    const current = store.get().sportFilters || [];
    const next = current.includes(key)
      ? current.filter(k => k !== key)
      : [...current, key];
    store.patch({ sportFilters: next });
  }

  row.addEventListener('click', (e) => {
    const chip = e.target.closest('.sp-chip');
    if (!chip) return;
    const key = chip.dataset.sport || null;
    if (key === null) {
      store.patch({ sportFilters: [] });
    } else {
      toggleSport(key);
    }
  });

  function sync(state) {
    const activeList = state.sportFilters || [];

    row.querySelectorAll('.sp-chip').forEach(chip => {
      const chipKey = chip.dataset.sport || null;
      const active = chipKey === null
        ? activeList.length === 0
        : activeList.includes(chipKey);
      chip.classList.toggle('active', active);
      chip.setAttribute('aria-pressed', String(active));
    });

    if (menu) {
      menu.querySelectorAll('.sp-more-item').forEach(item => {
        const itemKey = item.dataset.sport || null;
        item.classList.toggle('active', itemKey !== null && activeList.includes(itemKey));
      });
    }

    if (moreBtn) {
      moreBtn.textContent = '';

      const activeExtras = extra.filter(([k]) => activeList.includes(k));

      if (activeExtras.length === 1) {
        const sp = activeExtras[0][1];
        applyVars(moreBtn, {
          '--c': sp.color,
          '--cd': sp.ink || '#F2F5FA',
        });
        moreBtn.classList.add('active');
        moreBtn.appendChild(el('i', 'p-dot'));
        moreBtn.appendChild(el('span', '', t('filters.moreActive', { label: sp.label })));
        moreBtn.appendChild(el('span', 'sp-caret', '▾'));
      } else if (activeExtras.length > 1) {
        moreBtn.classList.add('active');
        moreBtn.style.removeProperty('--c');
        moreBtn.style.removeProperty('--cd');
        moreBtn.appendChild(el('span', '', t('filters.moreCount', { n: activeExtras.length })));
        moreBtn.appendChild(el('span', 'sp-caret', '▾'));
      } else {
        moreBtn.classList.remove('active');
        moreBtn.style.removeProperty('--c');
        moreBtn.style.removeProperty('--cd');
        moreBtn.appendChild(el('span', '', t('filters.more')));
        moreBtn.appendChild(el('span', 'sp-caret', '▾'));
      }
    }
  }

  store.subscribe(sync);
  sync(store.get());
}

function makeChip(key, sp, count) {
  const chip = el('button');
  chip.type = 'button';
  chip.dataset.sport = key;
  chip.setAttribute('aria-pressed', 'false');
  applyVars(chip, {
    '--c': sp.color,
    '--cd': sp.ink || '#F2F5FA',
  });
  chip.appendChild(el('i', 'p-dot'));
  chip.appendChild(el('span', '', esc(sp.label)));
  chip.appendChild(el('span', 'sp-n', '· ' + count));
  chip.title = 'Filter: ' + sp.label;
  return chip;
}