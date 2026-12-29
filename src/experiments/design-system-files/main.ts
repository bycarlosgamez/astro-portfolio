import { FILES, pathOf, REQUESTS, type FileId } from './files.ts';
import { readFiles, resultKey } from './state.ts';

type Point = [number, number];
const half = (n: number) => Math.round(n * 2) / 2;
const toPath = (points: Point[]) => `M${points.map(([x, y]) => `${half(x)} ${half(y)}`).join('L')}`;
/** From the result back to the upright part of the line that leads to it. */
const GUTTER_PX = 16;
/** How far inside the result's top and bottom the line may end. */
const INSET_PX = 24;

export function mountFiles(root: HTMLElement) {
  const find = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const row = (id: FileId) => find(`[data-file='${id}']`);
  const fileOf = (id: FileId) => FILES.find((file) => file.id === id)!;
  const path = find<SVGPathElement>('[data-path]');
  const guess = find<SVGPathElement>('[data-guess]');
  const toggle = find<HTMLButtonElement>('[data-toggle]');
  const status = find('[data-status]');

  const request = REQUESTS[0]!;
  let picked: FileId = 'agents';
  let away: FileId | null = null;

  const draw = () => {
    const frame = root.getBoundingClientRect();
    const box = (element: Element) => {
      const { x, y, width: w, height: h } = element.getBoundingClientRect();
      return { x: x - frame.x - root.clientLeft, y: y - frame.y - root.clientTop, w, h };
    };
    const numbers = readFiles(request, away).map((id) => box(row(id).querySelector('[data-number]')!));
    const top = box(find('[data-tree]')).y;
    const result = box(find('[data-outcome]'));
    const last = numbers.at(-1);
    // Side by side, the line goes on to what comes out. Stacked, it stays in the folder.
    const beside = result.x > box(find('[data-tree]')).x + 100;
    const gutter = result.x - GUTTER_PX;

    const points: Point[] = [];
    if (last) {
      const [x, y] = [last.x + last.w / 2, last.y + last.h / 2];
      points.push([x, top], [x, y]);
      if (beside) {
        const end = Math.min(Math.max(y, result.y + INSET_PX), result.y + result.h - INSET_PX);
        points.push([gutter, y], [gutter, end], [result.x, end]);
      }
    }
    path.setAttribute('d', points.length ? toPath(points) : '');
    // Nothing led anywhere: the request goes straight to a guess.
    const middle = result.y + result.h / 2;
    guess.setAttribute('d', !last && beside ? toPath([[gutter, top], [gutter, middle], [result.x, middle]]) : '');
  };

  const render = () => {
    const order = readFiles(request, away);
    for (const { id } of FILES) {
      const element = row(id);
      const at = order.indexOf(id);
      element.dataset.order = at < 0 ? '' : String(at + 1);
      element.toggleAttribute('data-away', id === away);
      element.setAttribute('aria-pressed', String(id === picked));
      element.querySelector('[data-number]')!.textContent = at < 0 ? '' : String(at + 1);
      element.querySelector('[data-said]')!.textContent = id === away ? 'taken away' : at < 0 ? 'not read' : `read ${at + 1} of ${order.length}`;
    }

    const file = fileOf(picked);
    const step = request.path.find((one) => one.file === picked);
    const leadsTo = (id: FileId) => request.path.find((one) => fileOf(one.file).pointsTo.includes(id))!.file;
    const says: Record<string, string> = {
      name: pathOf(file),
      job: file.job,
      like: `Like ${file.like}.`,
      when: file.when,
      takes: step?.takes ?? 'Not needed for this request. Leaving it closed keeps the AI on the subject.',
      from: picked === 'agents' ? 'Your AI tool, by itself' : pathOf(fileOf(leadsTo(picked))),
      to: picked === 'agents' ? 'Every other file' : file.pointsTo.length ? file.pointsTo.map((id) => pathOf(fileOf(id))).join(', ') : 'Nothing. It’s where the answers are.',
    };
    for (const [key, text] of Object.entries(says)) find(`[data-says='${key}']`).textContent = text;
    toggle.hidden = !step;
    toggle.textContent = picked === away ? 'Put it back' : 'Take it away';

    const key = resultKey(request, away);
    for (const result of root.querySelectorAll<HTMLElement>('[data-result]')) result.hidden = result.dataset.result !== key;
    find('[data-count]').textContent = `${order.length} of ${FILES.length} files read`;
    draw();
  };

  for (const { id } of FILES) {
    row(id).addEventListener('click', () => {
      picked = id;
      render();
    });
  }
  toggle.addEventListener('click', () => {
    away = away === picked ? null : picked;
    render();
    status.textContent = `${pathOf(fileOf(picked))} is ${away ? 'away' : 'back'}. ${request.results[resultKey(request, away)]}`;
  });

  const observer = new ResizeObserver(draw);
  for (const element of [root, find('[data-tree]'), find('[data-outcome]')]) observer.observe(element);
  void document.fonts.ready.then(draw);
  render();
  root.dataset.ready = '';
}
