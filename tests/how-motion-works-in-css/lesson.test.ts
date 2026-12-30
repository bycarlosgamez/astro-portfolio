import assert from 'node:assert/strict';
import test from 'node:test';
import { codeFor, cssFor, difference, dotsOf, FINISHED, goal, LAST, LEVELS, matches, open, progress, scoped, START, textOf, understand, yours } from '../../src/experiments/how-motion-works-in-css/lesson.ts';

test('every level starts wrong, and says what is different for every word it lists', () => {
  LEVELS.forEach(({ key, words = {} }, i) => {
    const state = open(i + 1);
    assert.ok(!matches(state) && difference(key, state.pick), key);
    if (LEVELS[i]!.words) assert.ok(FINISHED[key] in words);
    for (const word of Object.keys(words)) {
      assert.deepEqual(understand(key, word), { value: word });
      if (word !== FINISHED[key]) assert.ok(difference(key, word), word);
    }
    assert.deepEqual(understand(key, FINISHED[key]), { value: FINISHED[key] });
  });
});

test('what people write is read kindly, and never gets into the page as anything else', () => {
  const value = (key: 'end' | 'what' | 'ms' | 'ease' | 'less', text: string) => { const read = understand(key, text); return 'value' in read ? read.value : null; };
  assert.deepEqual([value('end', ' 200PX; '), value('ms', '0.3s'), value('ms', '.3s'), value('ease', 'Ease-Out'), value('less', 'none;')], ['200px', '300ms', '300ms', 'ease-out', 'none']);
  for (const [key, text, says] of [['end', '', /empty/], ['end', '200', /Add px.*200px/], ['end', '200 px', /space/], ['end', '50%', /Use px/], ['ms', '300', /Add ms/], ['ms', '-5ms', /less than 0/], ['ms', '99999ms', /long wait/], ['ease', 'easeout', /spelling/], ['what', 'transalte', /spelling/]] as const) {
    const read = understand(key, text);
    assert.ok('problem' in read && says.test(read.problem), `${key} ${text}: ${JSON.stringify(read)}`);
  }
  for (const key of ['end', 'what', 'ms', 'ease', 'less'] as const) for (const text of ['0px} body{display:none', 'url(x)', 'none}*{}', '1px;color:red', '</style><script>', 'constructor', 'toString']) assert.equal(value(key, text), null, `${key} ${text}`);
});

test('a level changes one value, and the answer is where the next level starts', () => {
  LEVELS.forEach(({ key }, i) => {
    const state = open(i + 1);
    const [now, then] = [yours(state), goal(state)];
    assert.deepEqual(Object.keys(now).filter((one) => now[one as 'end'] !== then[one as 'end']), [key]);
    assert.equal(codeFor(i + 1, now).flatMap(({ parts }) => parts).filter((part) => typeof part !== 'string').length, 1);
    assert.deepEqual(yours({ ...state, pick: FINISHED[key] }), then);
    if (LEVELS[i + 1]) assert.deepEqual(yours(open(i + 2)), then);
  });
  assert.deepEqual(yours(open(LAST)), FINISHED);
  assert.deepEqual(yours(START), FINISHED);
});

test('the finished code', () => {
  assert.equal(cssFor(LAST, FINISHED), `/* off: where it starts */
.knob {
  translate: 0px;
  transition: translate 300ms ease-out;
}
/* on: where it ends */
.on .knob {
  translate: 200px;
}
/* for people who ask for less motion */
@media (prefers-reduced-motion: reduce) {
  .knob { transition: none; }
}`);
  assert.equal(codeFor(1, yours(open(1))).map(textOf).some((line) => /transition/.test(line)), false);
});

test('each switch only gets its own code', () => {
  const css = scoped(cssFor(5, FINISHED), 'yours', true);
  assert.equal(css.match(/\.knob/g)!.length, css.match(/\[data-side='yours'\](\.on)? \.knob/g)!.length);
  assert.match(css, /@media all/);
  assert.match(css, /\[data-side='yours'\]\.on \.knob/);
});

test('the dots show the speed', () => {
  const gaps = (ease: 'linear' | 'ease-out' | 'ease-in') => { const dots = dotsOf({ ...FINISHED, ease }).map(({ x }) => x); assert.deepEqual([dots.length, dots[0], dots.at(-1)], [7, 0, 200]); return dots.slice(1).map((x, i) => x - dots[i]!); };
  for (const gap of gaps('linear')) assert.ok(Math.abs(gap - 200 / 6) < 1e-9);
  assert.deepEqual(gaps('ease-out'), [...gaps('ease-out')].sort((a, b) => b - a));
  assert.deepEqual(gaps('ease-in'), [...gaps('ease-in')].sort((a, b) => a - b));
  assert.equal(dotsOf({ ...FINISHED, what: 'opacity' }).length, 2);
  assert.deepEqual(dotsOf({ ...FINISHED, ms: '120ms' }).map(({ ms }) => ms), [0, 50, 100, 120]);
  assert.deepEqual(dotsOf({ ...FINISHED, ms: '0ms' }).map(({ x }) => x), [200]);
  assert.ok(progress('ease-out', 0.25) > 0.35);
});

test('a number can be worked out from the goal, and is never given', () => {
  const measured = LEVELS.filter(({ gauge }) => gauge);
  assert.deepEqual(measured.map(({ key }) => key), ['end', 'ms']);
  for (const { key, gauge, title, why, saw, hint } of measured) {
    const answer = parseInt(FINISHED[key]);
    assert.ok(Number.isInteger(answer / gauge!.step) && answer <= gauge!.step * gauge!.lines);
    assert.ok(!gauge!.names.includes(answer));
    assert.ok(![title, why, saw, hint, gauge!.help].join(' ').includes(String(answer)), key);
  }
  for (const { key } of LEVELS.filter(({ gauge, words }) => !gauge && !words)) assert.fail(`${key} has to be guessed`);
});
