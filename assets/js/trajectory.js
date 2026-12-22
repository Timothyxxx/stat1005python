/* Records the visit the way OSWorld records an agent: actions, coordinates, time. Stays in memory. */
(function () {
  const { $, nameOf, calm, sleep } = Site;
  const act = $('#act'), stepsEl = $('#steps'), T = [], t0 = performance.now();
  let steps = 0, clicks = 0, lastMove = 0, scrollT = 0, scrollFrom = scrollY, scrolled = 0, typing = null, playing = false, dirty = true;
  const now = () => Math.round(performance.now() - t0);
  const push = e => { T.push(Object.assign({ t: now(), sy: Math.round(scrollY) }, e)); if (T.length > 9000) T.splice(0, 1500); dirty = true; };
  function step(code, note, who) {
    if (who !== 'agent') { steps++; stepsEl.textContent = `${steps} ${steps === 1 ? 'step' : 'steps'}`; }
    act.textContent = code + (note ? `  # ${who === 'agent' ? 'agent: ' : ''}${note}` : '');
  }
  Site.logAction = step;
  addEventListener('pointermove', e => { if (!e.isTrusted || playing) return; const n = performance.now(); if (n - lastMove < 45) return; lastMove = n; push({ a: 'move', x: Math.round(e.clientX), y: Math.round(e.clientY) }); }, { passive: true });
  addEventListener('click', e => {
    if (!e.isTrusted || playing || e.target.closest('#strip,.t-btns')) return; clicks++;
    const el = e.target.closest('a,button,input,label,#shot,canvas,summary') || e.target, n = nameOf(el).slice(0, 44), x = Math.round(e.clientX), y = Math.round(e.clientY);
    push({ a: 'click', x, y, on: n }); step(`pyautogui.click(${x}, ${y})`, n);
  }, true);
  addEventListener('scroll', () => { if (playing || Site.busy) return; clearTimeout(scrollT); scrollT = setTimeout(() => { const d = Math.round(scrollFrom - scrollY); scrollFrom = scrollY; if (Math.abs(d) < 30) return; scrolled += Math.abs(d); push({ a: 'scroll', d }); step(`pyautogui.scroll(${d})`); }, 160); }, { passive: true });
  addEventListener('input', e => {
    if (!e.isTrusted || playing) return; const el = e.target;
    if (el.type === 'range') { act.textContent = `pyautogui.dragTo(...)  # ${nameOf(el)} = ${el.value}`; return; }
    clearTimeout(typing); typing = setTimeout(() => { push({ a: 'write', n: el.value.length }); step(`pyautogui.write("${'•'.repeat(Math.min(el.value.length, 18))}")`, 'the text itself is not recorded'); }, 500);
  }, true);

  /* Drawing in the lake */
  const cv = $('#traj'), sum = $('#t-sum');
  function path(c, ev, sx, sy) { c.beginPath(); let pen = false; ev.forEach(e => { if (e.x === undefined) return; pen ? c.lineTo(e.x * sx, e.y * sy) : c.moveTo(e.x * sx, e.y * sy); pen = true; }); }
  Site.loop(cv, () => {
    if (!dirty) return; dirty = false;
    const { c, w, h } = Site.fit(cv); c.clearRect(0, 0, w, h); const sx = w / innerWidth, sy = h / innerHeight;
    c.lineJoin = 'round'; c.strokeStyle = '#bfe6fa'; c.lineWidth = 1.500; c.setLineDash([5, 4]); path(c, T, sx, sy); c.stroke(); c.setLineDash([]);
    T.forEach(e => { if (e.a === 'click') { c.fillStyle = '#e95420'; c.strokeStyle = '#fff'; c.lineWidth = 1.500; c.beginPath(); c.arc(e.x * sx, e.y * sy, 4, 0, 7); c.fill(); c.stroke(); } });
    const s = Math.round(now() / 1000);
    if (T.length) sum.textContent = `${clicks} ${clicks === 1 ? 'click' : 'clicks'}, ${scrolled.toLocaleString('en-US')} px scrolled, ${s < 90 ? s + ' seconds' : Math.round(s / 60) + ' minutes'}.`;
  });

  /* Replay: ghost cursor and dashed path over the real page */
  const ghost = $('#ghost');
  async function replay() {
    if (playing) { playing = false; return; }
    const ev = T.slice(); if (ev.length < 8) { Site.toast('Move around a little first, then replay.'); return; }
    playing = true; ghost.style.display = 'block'; $('#replay').textContent = 'Stop'; const back = scrollY, trail = []; let prev = ev[0].t, cur = scrollY;
    for (let i = 0; i < ev.length && playing; i++) {
      const e = ev[i], gap = Math.min(260, e.t - prev) / 5; prev = e.t;
      if (Math.abs(e.sy - cur) > 4) { const from = cur, n = calm.matches ? 1 : Math.min(18, 4 + Math.abs(e.sy - from) / 120 | 0); for (let k = 1; k <= n && playing; k++) { cur = from + (e.sy - from) * (1 - (1 - k / n) ** 3); scrollTo({ top: cur, behavior: 'instant' }); draw(trail, cur); await sleep(16); } cur = e.sy; }
      if (e.x !== undefined) { trail.push({ x: e.x, y: e.y + e.sy, c: e.a === 'click' }); if (trail.length > 900) trail.shift(); draw(trail, cur); if (e.a === 'click') { act.textContent = `pyautogui.click(${e.x}, ${e.y})  # replay: ${e.on}`; await sleep(200); } else if (gap > 4) await sleep(gap); }
    }
    await sleep(playing ? 500 : 0); playing = false; ghost.style.display = 'none'; $('#replay').textContent = 'Replay'; act.textContent = 'DONE  # end of replay'; scrollTo({ top: back, behavior: 'instant' }); scrollFrom = scrollY;
  }
  function draw(tr, sy) {
    const { c, w, h } = Site.fit(ghost); c.clearRect(0, 0, w, h); c.lineJoin = 'round'; c.lineCap = 'round';
    for (const [col, lw] of [['#2c001e', 5], ['#fff', 2.500]]) { c.strokeStyle = col; c.lineWidth = lw; c.setLineDash([9, 8]); c.beginPath(); tr.forEach((p, i) => i ? c.lineTo(p.x, p.y - sy) : c.moveTo(p.x, p.y - sy)); c.stroke(); }
    c.setLineDash([]); tr.forEach(p => { if (p.c) { c.fillStyle = '#e95420'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y - sy, 9, 0, 7); c.fill(); c.stroke(); } });
    const l = tr[tr.length - 1]; if (!l) return; c.save(); c.translate(l.x, l.y - sy); c.fillStyle = '#fff'; c.strokeStyle = '#2c001e'; c.lineWidth = 3; c.beginPath(); [[0, 0], [0, 32], [8, 25], [13, 37], [19, 34], [14, 23], [24, 22]].forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  $('#replay').addEventListener('click', replay); $('#replay2').addEventListener('click', replay);
  addEventListener('keydown', e => { if (e.key === 'Escape') playing = false; }); addEventListener('wheel', () => { playing = false; }, { passive: true });
  $('#t-copy').addEventListener('click', () => {
    const out = T.map(e => JSON.stringify({ step_time_ms: e.t, action: e.a === 'move' ? `pyautogui.moveTo(${e.x}, ${e.y})` : e.a === 'click' ? `pyautogui.click(${e.x}, ${e.y})` : e.a === 'scroll' ? `pyautogui.scroll(${e.d})` : `pyautogui.write(<${e.n} characters>)`, target: e.on, scroll_y: e.sy })).join('\n');
    Site.copy(out, `${T.length} lines copied`);
  });
})();
