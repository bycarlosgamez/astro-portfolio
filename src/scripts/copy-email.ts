// One [data-copy-email] button and its [data-copy-status] text per page.
const button = document.querySelector<HTMLButtonElement>('[data-copy-email]');
const status = document.querySelector<HTMLElement>('[data-copy-status]');
const resting = status?.textContent ?? '';
let reset: number | undefined;

button?.addEventListener('click', async () => {
  const email = button.dataset.copyEmail ?? '';
  try {
    await navigator.clipboard.writeText(email);
  } catch {
    // No clipboard access (old browser, insecure page): open the mail app instead.
    window.location.href = `mailto:${email}`;
    return;
  }
  if (!status) return;
  status.textContent = 'Copied';
  status.setAttribute('data-copied', '');
  window.clearTimeout(reset);
  reset = window.setTimeout(() => {
    status.textContent = resting;
    status.removeAttribute('data-copied');
  }, 2500);
});
