/* ================================================================
   OVERLAP — js/components/toast.js
   Single toast notification, bottom-right. Auto-hides.
================================================================ */

let timer = null;

export function toast(msg, ms = 2600) {
  const node = document.getElementById('toastNotice');
  if (!node) return;
  node.textContent = msg;
  node.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => node.classList.remove('show'), ms);
}