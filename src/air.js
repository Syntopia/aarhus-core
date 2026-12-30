// The small panel for time of day and weather: two rows, one choice in each, and what holds now is marked. They are independent, so all sixteen go together.
const big = t => t[0].toUpperCase() + t.slice(1);
// rows: [title, names, the order they stand in, what holds now, how to choose]; button: what opens it
export function air({ el, button, rows, opened }) {
  const all = rows.flatMap(([title, names, order, now, choose]) => {
    const p = Object.assign(document.createElement('p'), { textContent: title, id: 'air-' + title.toLowerCase() }), row = document.createElement('div'); row.setAttribute('role', 'group'); row.setAttribute('aria-labelledby', p.id); el.append(p, row);
    return order.map(i => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: big(names[i]) }); b.onclick = e => { if (e.detail) b.blur(); if (now() !== i) choose(i); }; row.append(b); return [b, i, now]; });
  });
  const sync = () => { for (const [b, i, now] of all) b.setAttribute('aria-pressed', now() === i); }, open = (on = el.hidden) => { if (on === !el.hidden) return; el.hidden = !on; button.setAttribute('aria-expanded', on); if (on) opened?.(); };
  sync(); return { open, sync };
}
