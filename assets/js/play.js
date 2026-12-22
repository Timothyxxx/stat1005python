/* Small, honest versions of the papers. */
(function () {
  const { $, $$, state, clamp, sleep, calm, esc } = Site;

  /* ---- Pointing at a photo (the OSWorld-G task) ---- */
  (function () {
    // Boxes in the pixels of the original 1225 x 908 photo.
    const T = [
      { say: 'Click the red cap', n: 'the red cap', b: [317, 396, 376, 427] },
      { say: 'Click the upstairs window', n: 'the upstairs window', b: [815, 88, 1023, 174] },
      { say: 'Click the glove on his shoulder', n: 'the glove', b: [642, 393, 730, 484] },
      { say: 'Click the chimney', none: 'There is no chimney.' },
      { say: 'Click the thing in his hands', n: 'the thing in his hands', b: [578, 819, 612, 872] },
      { say: 'Click the glasses', n: 'the glasses', b: [470, 344, 583, 384] },
      { say: 'Click the dog', none: 'There is no dog.' },
      { say: 'Click the trekking pole', n: 'the trekking pole', b: [802, 846, 1022, 880] }
    ];
    const shot = $('#shot'), svg = $('#g-svg'), out = $('#g-out'), task = $('#g-task');
    let i = 0, hits = 0, tries = 0, wait = 0, kx = 612, ky = 454;
    const cur = () => T[i];
    function show() { task.textContent = cur().say; svg.innerHTML = ''; }
    function next() { clearTimeout(wait); wait = setTimeout(() => { i = (i + 1) % T.length; show(); wait = 0; }, 1900); }
    function box(b, c) { return `<rect x="${b[0] - 5}" y="${b[1] - 5}" width="${b[2] - b[0] + 10}" height="${b[3] - b[1] + 10}" fill="none" stroke="#fff" stroke-width="9"/><rect x="${b[0] - 5}" y="${b[1] - 5}" width="${b[2] - b[0] + 10}" height="${b[3] - b[1] + 10}" fill="none" stroke="${c}" stroke-width="4.500"/>`; }
    function at(x, y, who = 'You') {
      if (wait) { clearTimeout(wait); wait = 0; i = (i + 1) % T.length; show(); return; }
      const t = cur(); tries++;
      const dot = `<path d="M${x - 22} ${y}H${x + 22}M${x} ${y - 22}V${y + 22}" stroke="#fff" stroke-width="8"/><path d="M${x - 22} ${y}H${x + 22}M${x} ${y - 22}V${y + 22}" stroke="#2c001e" stroke-width="3.500"/>`;
      if (t.none) { svg.innerHTML = dot; out.textContent = `(${Math.round(x)}, ${Math.round(y)}). ${t.none} The right answer was to say so.`; state.shot = { t: t.say, err: Infinity }; }
      else {
        const cx = (t.b[0] + t.b[2]) / 2, cy = (t.b[1] + t.b[3]) / 2, err = Math.hypot(x - cx, y - cy), hit = x >= t.b[0] && x <= t.b[2] && y >= t.b[1] && y <= t.b[3];
        if (hit) hits++;
        svg.innerHTML = box(t.b, hit ? '#12a150' : '#d3172f') + (hit ? '' : `<path d="M${x} ${y}L${cx} ${cy}" stroke="#fff" stroke-width="4" stroke-dasharray="12 9"/>`) + dot;
        out.textContent = `${who} clicked (${Math.round(x)}, ${Math.round(y)}). ${hit ? 'Hit' : 'Missed'}, ${Math.round(err)} px from the centre. ${hits} of ${tries} so far.`;
        state.shot = { t: t.say, err, hit };
      }
      Site.emit('shot'); next();
    }
    function none(who = 'You') {
      if (wait) return; const t = cur(); tries++;
      if (t.none) { hits++; out.textContent = `Right. ${t.none} Knowing when to stop is part of the test. ${hits} of ${tries} so far.`; }
      else { svg.innerHTML = box(t.b, '#d3172f'); out.textContent = `It is there, in the box. ${hits} of ${tries} so far.`; }
      next();
    }
    shot.addEventListener('click', e => { const r = shot.getBoundingClientRect(); at((e.clientX - r.left) / r.width * 1225, (e.clientY - r.top) / r.height * 908); });
    shot.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = e.shiftKey ? 4 : 22;
      if (d) { kx = clamp(kx + d[0] * s, 0, 1225); ky = clamp(ky + d[1] * s, 0, 908); if (!wait) svg.innerHTML = `<path d="M${kx - 26} ${ky}H${kx + 26}M${kx} ${ky - 26}V${ky + 26}" stroke="#fff" stroke-width="7"/><path d="M${kx - 26} ${ky}H${kx + 26}M${kx} ${ky - 26}V${ky + 26}" stroke="#e95420" stroke-width="3"/>`; e.preventDefault(); }
      else if (e.key === 'Enter' || e.key === ' ') { at(kx, ky); e.preventDefault(); }
    });
    $('#g-none').addEventListener('click', () => none());
    $('#g-agent').addEventListener('click', () => Site.agent && Site.agent.point());
    Site.pointing = { cur, at, none, set(n) { clearTimeout(wait); wait = 0; i = n; show(); }, el: shot };
    show();
  })();

  /* ---- Binder: SQL with calls to a language model ---- */
  (function () {
    const cols = [['item', 'Item'], ['from', 'Made in'], ['note', 'Notes'], ['price', 'Price']];
    // The two answer columns are what a model would say, written in by hand.
    const D = [
      ['Shell jacket', 'Vietnam', 'Taped seams, 20k membrane', 1680, 1, 0], ['Trail shoes', 'Italy', 'Mesh upper, dries fast', 980, 0, 1],
      ['Sun cap', 'China', 'UPF 50 cotton', 160, 0, 0], ['Dry bag', 'Philippines', 'Roll-top, coated nylon', 240, 1, 0],
      ['Wool gloves', 'Norway', 'Merino, fingerless', 310, 0, 1], ['Poncho', 'Thailand', 'Silnylon, packs to a fist', 390, 1, 0]
    ];
    const on = { price: false, rain: true, eu: false }, sql = $('#b-sql'), head = $('#b-table thead'), body = $('#b-table tbody'), out = $('#b-out');
    let run = 0;
    async function draw() {
      const me = ++run, w = [];
      if (on.price) w.push('price &lt; 500');
      if (on.rain) w.push('<i>f("Does it keep rain out?"; notes)</i> = \'yes\'');
      if (on.eu) w.push('<i>f("Is this in Europe?"; made_in)</i> = \'yes\'');
      sql.innerHTML = `<b>SELECT</b> item <b>FROM</b> gear\n${w.map((x, i) => `<b>${i ? '  AND' : 'WHERE'}</b> ${x}`).join('\n')}${w.length ? '\n' : ''}<b>ORDER BY</b> price`;
      const lm = [on.rain && ['Rain?', 4], on.eu && ['Europe?', 5]].filter(Boolean);
      head.innerHTML = '<tr>' + cols.map(c => `<th${c[0] === 'price' ? ' class="num"' : ''}>${c[1]}</th>`).join('') + lm.map(l => `<th>${l[0]}</th>`).join('') + '</tr>';
      const rows = [...D].sort((a, b) => a[3] - b[3]);
      body.innerHTML = rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td class="num">$${r[3].toLocaleString('en-US')}</td>${lm.map(() => '<td class="lm"></td>').join('')}</tr>`).join('');
      out.textContent = 'Running'; state.binderRows = -1;
      let calls = 0, kept = 0;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i], tr = body.rows[i]; let ok = !(on.price && r[3] >= 500);
        for (let k = 0; k < lm.length && ok; k++) {      // cheap filters first, so the model is asked less
          if (!calm.matches) await sleep(90); if (me !== run) return;
          const a = r[lm[k][1]], td = tr.cells[4 + k]; td.textContent = a ? 'yes' : 'no'; td.className = 'lm ' + (a ? 'yes' : 'no'); calls++; ok = !!a;
        }
        tr.classList.toggle('out', !ok); if (ok) kept++;
      }
      state.binderRows = kept;
      out.textContent = `${kept} ${kept === 1 ? 'row' : 'rows'} back. ${calls ? `The model was asked ${calls} ${calls === 1 ? 'question' : 'questions'}.` : 'Plain SQL, so the model was never asked.'}`;
      Site.emit('binder');
    }
    function set(k, v) { on[k] = v; $(`#b-toggles [data-c=${k}]`).setAttribute('aria-pressed', v); draw(); }
    $$('#b-toggles button').forEach(b => b.addEventListener('click', () => set(b.dataset.c, !on[b.dataset.c])));
    Site.binder = { reset() { on.price = on.eu = false; on.rain = true; $$('#b-toggles button').forEach(b => b.setAttribute('aria-pressed', on[b.dataset.c])); draw(); } };
    draw();
  })();

  /* ---- Text2Reward: an arm that climbs whatever reward the code says ---- */
  (function () {
    const cv = $('#arm'), code = $('#r-code');
    const terms = [
      { k: 'reach', t: '-dist(hand, cube)' }, { k: 'place', t: '-dist(cube, ring)' },
      { k: 'wave', t: '-dist(hand, sin(t))' }, { k: 'rest', t: '-effort(joints)' }
    ];
    const presets = { touch: [1, 0, 0, .2], ring: [1, 2, 0, .2], wave: [0, 0, 2, .1], rest: [0, 0, 0, 1.600] };
    const w = { reach: 1, place: 0, wave: 0, rest: .2 };
    const L = [118, 104, 72], REST = [-1.95, 1.500, 1.050];
    let q = [...REST], vel = [0, 0, 0], W = 640, H = 340, cube = { x: 430, y: 0, vy: 0 }, held = false, drag = false, time = 0, open = 1, hist = [];
    const S = () => Math.min(W / 640, H / 340), G = () => H / S() - 34, base = { x: 190 }, ring = () => ({ x: base.x + 196, y: G() - 184 });   // inside the arm's reach of 294
    const fk = a => { let x = base.x, y = G() - 26, s = 0; const p = [[x, y]]; a.forEach((v, i) => { s += v; x += L[i] * Math.cos(s); y += L[i] * Math.sin(s); p.push([x, y]); }); return p; };
    const d = (ax, ay, bx, by) => Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2 + 60) / 100;   // smooth near zero
    function reward(a) {
      const h = fk(a)[3], c = held ? { x: h[0], y: h[1] } : cube, r = ring(); let v = 0;
      if (w.reach) v -= w.reach * (held ? 0 : d(h[0], h[1], cube.x, cube.y - 6));
      if (w.place) v -= w.place * d(c.x, c.y, r.x, r.y);
      if (w.wave) v -= w.wave * d(h[0], h[1], base.x + 60 + 95 * Math.sin(time * 3.200), G() - 262 + 12 * Math.cos(time * 6.400));
      if (w.rest) v -= w.rest * .35 * a.reduce((s, t, i) => s + (t - REST[i]) ** 2, 0) * (w.reach || w.place || w.wave ? .12 : 1);
      fk(a).forEach(p => { if (p[1] > G() - 6) v -= (p[1] - G() + 6) / 12; });   // the table is solid
      return v;
    }
    function step(dt) {
      time += dt; const g = q.map((_, i) => { const a = [...q], b = [...q]; a[i] += .002; b[i] -= .002; return (reward(a) - reward(b)) / .004; });
      const lim = 2.600 / (1 + w.rest * .5); vel = vel.map((v, i) => v + (clamp(g[i] * 3.400, -lim, lim) - v) * Math.min(1, dt * 14)); q = q.map((v, i) => v + vel[i] * dt);
      const h = fk(q)[3], near = Math.hypot(h[0] - cube.x, h[1] - cube.y + 6);
      if (!held && !drag && near < 13 && w.reach > 0 && w.place > 0) held = true;
      if (held && (w.place <= 0 || drag)) held = false;
      if (held) { cube.x = h[0]; cube.y = h[1]; cube.vy = 0; }
      else if (!drag) { cube.vy += 900 * dt; cube.y = Math.min(G() - 13, cube.y + cube.vy * dt); if (cube.y >= G() - 13) cube.vy = 0; }
      open += ((held ? .35 : 1) - open) * Math.min(1, dt * 12);
      const r = ring(), inR = held && Math.hypot(cube.x - r.x, cube.y - r.y) < 16;
      if (inR !== state.armInRing) { state.armInRing = inR; Site.emit('arm'); }
      hist.push(reward(q)); if (hist.length > 170) hist.shift();
      note(near);
    }
    let last = '';
    function note(near) {
      const v = hist[hist.length - 1] || 0; let m = '';
      if (w.place > 0 && w.reach <= 0 && !held) m = 'The arm never touches the cube, so this reward never changes.';
      else if (state.armInRing) m = 'Done. The cube is in the ring.';
      else if (held) m = 'Holding the cube.';
      else if (w.reach > 0 && near < 14) m = 'Touching the cube. Drag it somewhere else.';
      const s = `<b>reward = ${v.toFixed(1)}</b>  ${m}`; if (s !== last) { last = s; cm.innerHTML = s; }
    }
    function draw() {
      const { c, w: cw, h: ch } = Site.fit(cv); W = cw; H = ch; const s = S(); c.clearRect(0, 0, W, H); c.save(); c.scale(s, s);
      const dark = Site.root.dataset.theme === 'dark', ink = dark ? '#f8ecf3' : '#2c001e', g = G(), ww = W / s;
      c.fillStyle = dark ? '#56752a' : '#8db43f'; c.fillRect(0, g, ww, 40);
      const r = ring(); c.lineWidth = 5; c.strokeStyle = state.armInRing ? '#12a150' : (dark ? '#c9ec7a' : '#5f8a1c'); c.setLineDash(state.armInRing ? [] : [9, 7]); c.beginPath(); c.arc(r.x, r.y, 27, 0, 7); c.stroke(); c.setLineDash([]);
      // reward over time
      if (hist.length > 2) {
        const lo = Math.min(...hist), hi = Math.max(...hist, lo + .3), x0 = 24, y0 = 26, hh = 46; c.strokeStyle = ink; c.lineWidth = 2; c.beginPath();
        hist.forEach((v, i) => c.lineTo(x0 + i * .8, y0 + hh - (v - lo) / (hi - lo) * hh)); c.stroke();
        c.fillStyle = ink; c.font = '600 14px "Ubuntu Sans",sans-serif'; c.fillText('Reward', x0, 18);
      }
      const p = fk(q); c.fillStyle = ink; c.beginPath(); c.roundRect(base.x - 34, g - 20, 68, 20, 4); c.fill();
      c.lineCap = 'round'; c.lineJoin = 'round';
      const col = ['#e95420', '#e95420', '#c93f10'];
      for (let i = 0; i < 3; i++) { c.strokeStyle = ink; c.lineWidth = 26 - i * 4; c.beginPath(); c.moveTo(...p[i]); c.lineTo(...p[i + 1]); c.stroke(); c.strokeStyle = col[i]; c.lineWidth = 19 - i * 4; c.stroke(); }
      p.slice(0, 3).forEach((a, i) => { c.fillStyle = '#fff'; c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.arc(a[0], a[1], 8 - i, 0, 7); c.fill(); c.stroke(); });
      const th = q[0] + q[1] + q[2]; c.save(); c.translate(...p[3]); c.rotate(th); c.translate(-9, 0); c.strokeStyle = ink; c.lineWidth = 5; const o = 9 + 7 * open;
      c.beginPath(); c.moveTo(-4, 0); c.lineTo(-2, -o); c.lineTo(17, -o); c.moveTo(-4, 0); c.lineTo(-2, o); c.lineTo(17, o); c.stroke(); c.restore();
      c.fillStyle = '#d3172f'; c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.roundRect(cube.x - 12, cube.y - 12, 24, 24, 3); c.fill(); c.stroke();
      c.restore();
    }
    code.innerHTML = '<div>reward =</div>' + terms.map((t, i) => `<label>${i ? '+ ' : '&nbsp; '}${esc(t.t)}<input type="range" min="0" max="2" step="0.1" data-k="${t.k}" aria-label="Weight of ${esc(t.t)}"><output></output></label>`).join('') + '<div class="cm" aria-live="off"></div>';
    const cm = $('.cm', code), inputs = $$('input', code);
    function sync() { inputs.forEach(i => { i.value = w[i.dataset.k]; i.nextElementSibling.textContent = w[i.dataset.k].toFixed(1); i.parentElement.classList.toggle('off', !w[i.dataset.k]); }); hist = []; }
    inputs.forEach(i => i.addEventListener('input', () => { w[i.dataset.k] = +i.value; $$('#r-tasks button').forEach(b => b.setAttribute('aria-pressed', false)); sync(); }));
    function preset(k) { terms.forEach((t, i) => { w[t.k] = presets[k][i]; }); $$('#r-tasks button').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === k)); sync(); }
    $$('#r-tasks button').forEach(b => b.addEventListener('click', () => preset(b.dataset.r)));
    const pos = e => { const r = cv.getBoundingClientRect(), s = S(); return [(e.clientX - r.left) / s, (e.clientY - r.top) / s]; };
    cv.addEventListener('pointerdown', e => { const [x, y] = pos(e); if (Math.hypot(x - cube.x, y - cube.y) < 34) { drag = true; cv.setPointerCapture(e.pointerId); e.preventDefault(); } });
    cv.addEventListener('pointermove', e => { const [x, y] = pos(e); cv.style.cursor = Math.hypot(x - cube.x, y - cube.y) < 34 ? 'grab' : ''; if (drag) { cube.x = clamp(x, 16, W / S() - 16); cube.y = clamp(y, 16, G() - 13); cube.vy = 0; } });
    ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => { drag = false; }));
    cv.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
    Site.arm = { preset, step, draw, reset() { held = false; q = [...REST]; cube = { x: 430, y: 0, vy: 0 }; preset('touch'); } };
    sync(); Site.loop(cv, dt => { for (let i = 0; i < 3; i++) step(dt / 3); draw(); });
  })();

  /* ---- Jedi: an interface in four layers ---- */
  (function () {
    const iso = $('#iso'), pull = $('#pull'), out = $('#iso-out');
    const O = '#e95420', A = '#2c001e';
    // layer, x, y, w, h (in % of the window), style, text, what a model would be asked
    const P = [
      [0, 0, 0, 100, 100, 'background:#fff;border:2px solid #2c001e;border-radius:6px', '', 'The Trail Planner window'],
      [1, 0, 0, 100, 13, `background:${A};border-radius:5px 5px 0 0`, '', 'The title bar'], [1, 0, 13, 27, 87, 'background:#efd3e0;border-radius:0 0 0 5px', '', 'The sidebar'],
      [1, 29.5, 17, 68, 50, 'background:#c4e9fb', '', 'The map panel'], [1, 29.5, 71, 68, 25, 'background:#f1f1ee', '', 'The details panel'],
      [2, 1.500, 2.200, 30, 8.600, 'background:#2c001e;color:#fff;font-weight:700;border-radius:3px;display:flex;align-items:center;padding-left:8px', 'Trail Planner', 'The window title'], [2, 3, 18, 21, 9, `background:${O};color:#fff;border-radius:4px;display:grid;place-items:center;font-weight:700`, 'New trip', 'Start a new trip'],
      [2, 3, 32, 21, 7, 'color:#2c001e;padding-top:4px', 'Saturday', 'Open the Saturday trip'], [2, 3, 41, 21, 7, 'color:#2c001e;padding-top:4px;font-weight:700', 'Dragon’s Back', 'Open Dragon’s Back'], [2, 3, 50, 21, 7, 'color:#2c001e;padding-top:4px', 'Lantau Peak', 'Open Lantau Peak'],
      [2, 33, 21, 30, 8.500, 'background:#fff;border:2px solid #2c001e;border-radius:4px;padding:5px 8px;color:#6b4a60', 'Search trails', 'Search for a trail'],
      [2, 32, 75, 40, 7, 'font-weight:700;color:#2c001e', 'Dragon’s Back, 8.5 km', 'The name of the route'], [2, 78, 80, 16, 10, `background:${A};color:#fff;border-radius:4px;display:grid;place-items:center;font-weight:700`, 'Save', 'Save this route'],
      [2, 32, 86, 32, 5, `background:linear-gradient(90deg,${O} 62%,#d8c6d0 62%);border-radius:9px`, '', 'Drag the difficulty slider'],
      [3, 93, 2.500, 5, 7.500, 'background:#2c001e;border-radius:3px;color:#fff;display:grid;place-items:center;font-size:17px;font-weight:700', '×', 'Close the window'], [3, 86.500, 2.500, 5, 7.500, 'background:#2c001e;border-radius:3px;color:#fff;display:grid;place-items:center;font-size:17px', '–', 'Minimise the window'],
      [3, 73, 33, 6, 11, `background:${O};border:2px solid #2c001e;border-radius:50% 50% 50% 0;rotate:-45deg`, '', 'The pin on the map'],
      [3, 91, 47, 5, 7.500, 'background:#fff;border:2px solid #2c001e;border-radius:4px;display:grid;place-items:center;color:#2c001e;font-weight:700', '+', 'Zoom in on the map'], [3, 91, 56, 5, 7.500, 'background:#fff;border:2px solid #2c001e;border-radius:4px;display:grid;place-items:center;color:#2c001e;font-weight:700', '−', 'Zoom out of the map'],
      [3, 4, 88, 6, 9, `border:3px solid ${A};border-radius:50%`, '', 'Open settings'], [3, 58, 22.800, 3.200, 4.800, `border:3px solid ${A};border-radius:50%`, '', 'The magnifier in the search box']
    ];
    const kind = ['window', 'layout', 'component', 'icon'], Lx = ['Screenshot', 'Layouts', 'Components', 'Icons'].map(t => { const l = iso.appendChild(document.createElement('div')); l.dataset.t = t; return l; });
    P.forEach((p, n) => { const s = document.createElement('span'); s.style.cssText = `left:${p[1]}%;top:${p[2]}%;width:${p[3]}%;height:${p[4]}%;${p[5]}`; s.textContent = p[6]; s.dataset.n = n; Lx[p[0]].append(s); });
    let hit;
    const show = e => { const s = e.target.closest && e.target.closest('[data-n]'); if (!s || s === hit) return; if (hit) hit.classList.remove('hit'); hit = s; s.classList.add('hit'); const p = P[s.dataset.n]; out.textContent = `${kind[p[0]]}: “${p[7]}” (${Math.round((p[1] + p[3] / 2) * 12.800)}, ${Math.round((p[2] + p[4] / 2) * 8.400)})`; };
    iso.addEventListener('pointerover', show); iso.addEventListener('click', show);
    pull.addEventListener('input', () => iso.style.setProperty('--p', pull.value / 100));
  })();

  /* ---- OSWorld 2.0: how long 318 steps feels ---- */
  (function () {
    const N = 318, box = $('#dots'), btn = $('#hold'), out = $('#h-out'); let n = 0, on = false, t0 = 0, done = false;
    box.innerHTML = Array.from({ length: N }, (_, i) => `<i${i < 30 ? ' class="a"' : ''}></i>`).join('');
    const dots = [...box.children];
    const paint = k => { while (n < k) dots[n++].classList.add('on'); while (n > k) dots[--n].classList.remove('on'); };
    const words = k => k < 30 ? 'Working.' : k < 80 ? 'That was one OSWorld task. This one keeps going.' : k < 160 ? 'An email just changed the requirements.' : k < 240 ? 'Do you still remember the first instruction?' : k < N ? 'Nearly there. Have you checked your work?' : 'One task done. 107 to go.';
    function tick(t) { if (!on) return; const k = Math.min(N, Math.floor((t - t0) / 58)); paint(k); out.textContent = `${k} of ${N} steps. ${words(k)}`; if (k >= N) { on = false; done = true; Site.emit('held'); return; } requestAnimationFrame(tick); }
    function start(e) { if (on) return; e.preventDefault(); if (e.pointerId !== undefined) try { btn.setPointerCapture(e.pointerId); } catch (_) { } done = false; paint(0); on = true; t0 = performance.now(); requestAnimationFrame(tick); }
    function stop() { if (!on) return; on = false; const k = n; paint(0); out.textContent = k < 30 ? 'Hold it down. Let go and you lose your place.' : `You let go at step ${k}. Back to the start, like most agents.`; }
    btn.addEventListener('pointerdown', start); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(k => btn.addEventListener(k, stop));
    btn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); else if (e.key === ' ') e.preventDefault(); }); btn.addEventListener('keyup', stop); btn.addEventListener('blur', stop);
    btn.addEventListener('contextmenu', e => e.preventDefault());
  })();
})();
