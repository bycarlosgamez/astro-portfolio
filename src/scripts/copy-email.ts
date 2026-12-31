// One [data-copy-email] button and its [data-copy-status] text per page. It never opens a mail app.
export {};

const button = document.querySelector<HTMLButtonElement>('[data-copy-email]');
const status = document.querySelector<HTMLElement>('[data-copy-status]');
const resting = status?.textContent ?? '';
let reset: number | undefined;

button?.addEventListener('click', async () => {
  const email = button.dataset.copyEmail ?? '';
  try {
    await navigator.clipboard.writeText(email);
  } catch {
    // Copying isn't allowed (old browser, insecure page). Home doesn't show the address, About does.
    const address = document.querySelector('[data-address]');
    if (!address) window.location.href = '/about/';
    else {
      window.getSelection()?.selectAllChildren(address);
      if (status) status.textContent = 'Selected, to copy by hand';
    }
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
