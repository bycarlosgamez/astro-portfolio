// Marks, in the primitives, the two colours the open role points to.
const root = document.querySelector<HTMLElement>('[data-token-structure]');
if (root) {
  const readout = root.querySelector<HTMLElement>('.ts-readout')!;
  const roles = [...root.querySelectorAll<HTMLDetailsElement>('.ts-role')];
  const show = () => {
    const role = roles.find((r) => r.open);
    const { name, light, dark } = role?.dataset ?? {};
    for (const step of root.querySelectorAll<HTMLElement>('.ts-ramp i')) {
      const { key } = step.dataset;
      const mark = [key === light && 'L', key === dark && 'D'].filter(Boolean).join('');
      if (mark) step.dataset.mark = mark;
      else delete step.dataset.mark;
    }
    readout.hidden = !role;
    readout.textContent = role ? `${name}: ${light} in light, ${dark} in dark` : '';
  };
  // One role at a time, also where the shared name attribute isn't supported.
  for (const role of roles)
    role.addEventListener('toggle', () => {
      if (role.open) for (const other of roles) if (other !== role) other.open = false;
      show();
    });
  show();
}
