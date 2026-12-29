export const SAMPLE_SCALE = '4 8 12 16 24';

/** Three values are off the scale. A fourth comes from a variable, and the button padding is already right. */
export const SAMPLE_HTML = `<article class="card">
  <h2>Pottery for beginners</h2>
  <p>Four evenings at the wheel. You make two bowls and a mug, and we fire them for you.</p>
  <div class="facts"><span>Tuesdays, 19:00</span><span>6 places left</span></div>
  <div class="actions"><button class="button main">Book a place</button><button class="button">Ask a question</button></div>
</article>
`;

export const SAMPLE_CSS = `:root {
  --card-gap: 10px;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px;
  font: 16px/1.5 system-ui, sans-serif;
  color: #1c2333;
}

.card h2,
.card p {
  margin: 0;
}

.card h2 {
  font-size: 22px;
  line-height: 1.25;
}

.facts {
  display: flex;
  column-gap: var(--card-gap);
  font-size: 14px;
  color: #4a5468;
}

.actions {
  display: flex;
  gap: 10px;
}

.button {
  padding: 8px 16px;
  border: 1px solid #1c2333;
  border-radius: 6px;
  background: none;
  font: inherit;
  font-size: 14px;
  color: inherit;
}

.main {
  background: #1c2333;
  color: #fff;
}
`;
