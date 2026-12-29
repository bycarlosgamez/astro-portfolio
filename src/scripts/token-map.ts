// Token map: choosing a token highlights its path from raw value to component.
// Without JS the map is still complete: every component lists the tokens it uses.
const SVG = 'http://www.w3.org/2000/svg';

for (const map of document.querySelectorAll<HTMLElement>('[data-token-map]')) {
  const node = (id: string) =>
    map.querySelector<HTMLElement>(`[data-node="${id}"]`)!;
  const nameOf = (el: HTMLElement) => el.querySelector('b')!.textContent!;

  const paths = [...map.querySelectorAll<HTMLElement>('[data-token]')].map(
    (item) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.append(...item.childNodes);
      item.append(button);
      return {
        item,
        button,
        from: node(item.dataset.from!),
        to: item.dataset.to!.split(' ').map(node),
        lines: [] as SVGPathElement[],
      };
    },
  );

  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  for (const path of paths) {
    path.lines = [path.from, ...path.to].map(() =>
      svg.appendChild(document.createElementNS(SVG, 'path')),
    );
  }
  map.prepend(svg);

  const status = document.createElement('p');
  status.className = 'token-map__status';
  status.setAttribute('role', 'status');
  map.append(status);

  const select = (chosen: (typeof paths)[number]) => {
    const on = new Set([chosen.from, chosen.item, ...chosen.to]);
    for (const el of map.querySelectorAll('li')) {
      el.classList.toggle('is-on', on.has(el));
    }
    for (const path of paths) {
      path.button.setAttribute('aria-pressed', String(path === chosen));
      for (const line of path.lines) {
        line.classList.toggle('is-on', path === chosen);
        // The chosen path is drawn on top.
        if (path === chosen) svg.append(line);
      }
    }
    status.textContent = `${nameOf(chosen.from)} → ${nameOf(chosen.item)} → ${chosen.to.map(nameOf).join(', ')}`;
  };

  const draw = () => {
    const box = map.getBoundingClientRect();
    const curve = (a: HTMLElement, b: HTMLElement) => {
      const [from, to] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
      const [x1, x2] = [from.right - box.left, to.left - box.left];
      const y1 = from.top + from.height / 2 - box.top;
      const y2 = to.top + to.height / 2 - box.top;
      const mid = (x1 + x2) / 2;
      return `M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`;
    };
    for (const { from, item, to, lines } of paths) {
      lines[0].setAttribute('d', curve(from, item));
      to.forEach((el, i) => lines[i + 1].setAttribute('d', curve(item, el)));
    }
  };

  for (const path of paths) {
    path.button.addEventListener('click', () => select(path));
  }
  select(paths[0]);
  new ResizeObserver(draw).observe(map);
}
