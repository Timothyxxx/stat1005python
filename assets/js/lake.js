/* A swimmer who still remembers all four strokes. */
(function () {
  const { $, $$, calm } = Site, cv = $('#swim');
  const ST = { butterfly: [92, 5.200], backstroke: [62, 4.200], breaststroke: [56, 3.600], freestyle: [84, 5.600] };
  let s = 'freestyle', x = -60, ph = 0, rings = [], last = 0;
  $$('#strokes button').forEach(b => b.addEventListener('click', () => { s = b.dataset.s; $$('#strokes button').forEach(o => o.setAttribute('aria-pressed', o === b)); }));
  const SKIN = '#f3c9a5', INK = '#2c001e';
  function limb(c, pts, w) { c.lineCap = c.lineJoin = 'round'; for (const [col, lw] of [[INK, w + 4.500], [SKIN, w]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); } }
  function arm(c, sh, th, len, bend) { const e = [sh[0] + Math.cos(th) * len * .5, sh[1] + Math.sin(th) * len * .5], t2 = th + bend; limb(c, [sh, e, [e[0] + Math.cos(t2) * len * .5, e[1] + Math.sin(t2) * len * .5]], 7); }
  function swimmer(c) {
    const fly = s === 'butterfly', br = s === 'breaststroke', bk = s === 'backstroke', u = fly ? Math.sin(ph) : 0, sh = [20, -1 - (fly ? 5 * Math.max(0, -Math.sin(ph - .4)) : br ? 6 * Math.max(0, Math.sin(ph)) : 0)];
    const hip = [-24, 3 + u * 5], over = a => Math.sin(a) < 0 ? .35 : -.25;
    if (!br && !fly) arm(c, sh, ph + Math.PI, 42, bk ? 0 : over(ph + Math.PI));
    if (fly) arm(c, [sh[0] - 3, sh[1]], ph + .12, 40, .15);
    if (br) { const k = .25 + 1.250 * (1 + Math.sin(ph)) / 2; arm(c, sh, k, 38, -.5); }
    const kick = Math.sin(ph * (fly ? 1 : 2.600)) * (br ? 0 : 6);
    if (br) { const f = Math.max(0, Math.sin(ph + 1)); limb(c, [hip, [-42 + f * 6, 8 + f * 12], [-64 + f * 12, 6 + f * 4]], 7.500); } else { limb(c, [hip, [-44, 5 - kick * .6], [-64, 5 - kick]], 7.500); limb(c, [hip, [-44, 5 + kick * .6], [-64, 5 + kick]], 7.500); }
    limb(c, [sh, hip], 15); c.strokeStyle = '#e95420'; c.lineWidth = 15; c.lineCap = 'butt'; c.beginPath(); c.moveTo(-14, 2 + u * 3); c.lineTo(-29, 3.500 + u * 5); c.stroke();
    const hx = sh[0] + 19, hy = sh[1] - 5 + (fly ? 4 * Math.sin(ph + .6) : 0); c.lineWidth = 2.500; c.strokeStyle = INK; c.fillStyle = SKIN; c.beginPath(); c.arc(hx, hy, 10.500, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#d3172f'; c.beginPath(); bk ? c.arc(hx, hy, 10.500, -.6, 1.900) : c.arc(hx, hy, 10.500, Math.PI * .92, Math.PI * 1.980); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = INK; c.beginPath(); bk ? c.arc(hx - 1, hy - 5.500, 1.700, 0, 7) : c.arc(hx + 5.500, hy + 2.500, 1.700, 0, 7); c.fill();
    if (!br && !fly) arm(c, sh, ph, 42, bk ? 0 : over(ph)); if (fly) arm(c, sh, ph, 42, .15); if (br) arm(c, sh, .12 + 1.250 * (1 + Math.sin(ph)) / 2, 40, -.5);
  }
  function frame(dt, t) {
    const { c, w, h } = Site.fit(cv), [v, om] = ST[s], y = h * .5 + 4 * Math.sin(t * 1.600), k = Math.min(1.500, .95 + w / 2400); c.clearRect(0, 0, w, h);
    const surge = s === 'breaststroke' ? 1 + .7 * Math.sin(ph + 1.600) : s === 'butterfly' ? 1 + .4 * Math.sin(ph) : 1; x += v * surge * dt; ph = (ph + om * dt) % (Math.PI * 2000); if (x > w + 120) { x = -120; rings = []; }
    c.lineWidth = 2; for (let i = 0; i < 9; i++) { const yy = 24 + i * (h - 30) / 9; c.strokeStyle = `rgba(255,255,255,${.1 + .05 * (i % 3)})`; c.beginPath(); for (let X = (i * 137 % 90) - 60; X < w; X += 260 + i * 17) { const o = 14 * Math.sin(t * .5 + i); c.moveTo(X + o, yy); c.quadraticCurveTo(X + 40 + o, yy - 7, X + 84 + o, yy); } c.stroke(); }
    if (t - last > .42) { last = t; rings.push({ x: x + 40 * k, r: 6, a: .55 }, { x: x - 62 * k, r: 3, a: .4 }); }
    rings = rings.filter(r => r.a > .02); rings.forEach(r => { r.r += 34 * dt; r.a -= .26 * dt; c.strokeStyle = `rgba(255,255,255,${Math.max(0, r.a)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(r.x, y + 6, r.r * 1.700, r.r * .42, 0, 0, 7); c.stroke(); });
    const wl = y + 5; c.save(); c.beginPath(); c.rect(0, wl, w, h); c.clip(); c.globalAlpha = .32; c.translate(x, y); c.scale(k, k); swimmer(c); c.restore();
    c.save(); c.beginPath(); c.rect(0, 0, w, wl); c.clip(); c.translate(x, y); c.scale(k, k); swimmer(c); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.500; c.beginPath(); c.moveTo(x - 74 * k, wl); c.quadraticCurveTo(x - 20 * k, wl + 5, x + 54 * k, wl); c.stroke();
  }
  if (calm.matches) { x = 220; ph = 5.200; const f = () => frame(0, 0); requestAnimationFrame(f); addEventListener('resize', f); $$('#strokes button').forEach(b => b.addEventListener('click', f)); }
  else Site.loop(cv, frame);
})();
