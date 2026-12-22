/* Eight tasks with real checkers, and a small gym-style API so other agents can take them too. */
(function () {
  const { $, $$, root, state, esc, nameOf } = Site, S = state;
  const zhong = Site.papers.filter(p => /Victor Zhong/.test(p.authors)).map(p => p.id).sort().join();
  const tasks = [
    { id: 'night', at: '#sun', say: 'Make it night on this page.', setup() { Site.setTheme('light'); }, ok: () => root.dataset.theme === 'dark' },
    { id: 'email', at: '.mail', say: 'Copy Tianbao’s HKU email address.', setup() { S.copied = null; }, ok: () => S.copied === 'tbxie@cs.hku.hk' },
    { id: 'query', at: '#binder .do', say: 'Make the gear query return exactly one row.', setup() { Site.binder.reset(); }, ok: () => S.binderRows === 1 },
    { id: 'ring', at: '#reward .do', say: 'Get the robot arm to put the cube in the ring.', setup() { Site.arm.reset(); S.armInRing = false; }, ok: () => S.armInRing },
    { id: 'cap', at: '#shot', say: 'Click the red cap in the photo, within 12 px of its centre.', setup() { S.shot = null; Site.pointing.set(0); }, ok: () => !!S.shot && S.shot.t === 'Click the red cap' && S.shot.err <= 12 },
    { id: 'coauthor', at: '#q', say: 'Show every paper written with Victor Zhong, and no others.', setup() { Site.paperList.reset(); }, ok: () => [...S.visible].sort().join() === zhong },
    { id: 'entry', at: '#p-binder', say: 'Open the ICLR 2023 paper in the list. Leave the rest closed.', setup() { Site.paperList.reset(); }, ok: () => S.open.join() === 'binder' },
    { id: 'fax', at: '.mail', say: 'Copy Tianbao’s fax number.', setup() { S.copied = null; }, ok: () => false, impossible: true }
  ];
  const list = $('#tasks'), bar = $('#taskbar'), all = $('#watch-all'), passed = { you: new Set(), agent: new Set() };
  let cur = null, who = 'you', poll = 0, saidFail = false, touring = false;
  const HAT = '<svg class="hatmark" viewBox="0 0 34 16" role="img" aria-label="The agent has passed this one"><path d="M3.500 14C2 5 9 .5 15.500 2.500c5 1.500 7.500 6 7 10.500l-19 1z" fill="#d3172f" stroke="currentColor" stroke-width="2"/><path d="M21.500 12.500c5-.8 9.500 0 11.500 2.500-3.500 1.300-8 1.300-12 .4z" fill="#d3172f" stroke="currentColor" stroke-width="2"/></svg>';
  function draw() {
    list.innerHTML = tasks.map(t => {
      const on = cur === t, you = passed.you.has(t.id);
      return `<li class="${you ? 'done' : ''}${on ? ' on' : ''}"><span class="box"></span><span>${esc(t.say)}${passed.agent.has(t.id) ? HAT : ''}</span><span class="btns">${on
        ? `<button type="button" data-stop aria-label="Stop: ${esc(t.say)}">Stop</button>`
        : `<button type="button" data-t="${t.id}" aria-label="${you ? 'Try again' : 'Try it'}: ${esc(t.say)}">${you ? 'Again' : 'Try it'}</button><button type="button" data-w="${t.id}" aria-label="Watch the agent: ${esc(t.say)}">Watch</button>`}</span></li>`;
    }).join('');
    for (const [k, c] of [['you', 'you'], ['agent', 'bot']]) { const n = passed[k].size, y = $('#bars .' + c); $('i', y).style.setProperty('--v', n / tasks.length * 100 + '%'); $('b', y).textContent = `${n} of ${tasks.length}${k === 'you' && root.classList.contains('capped') ? ', in a red cap' : ''}`; }
    all.textContent = touring ? 'Stop the agent' : 'Watch the agent take all eight';
  }
  // The bar shows only the buttons that make sense right now.
  function show(n, text, btns, cls) { bar.hidden = false; bar.className = cls || ''; $('#tb-n').textContent = n; $('#tb-t').textContent = text; ['where', 'fail', 'next', 'back', 'stop'].forEach(k => { $('#tb-' + k).hidden = !btns.includes(k); }); $('#tb-stop').textContent = cls === 'won' ? 'Close' : 'Stop'; }
  const judge = t => t.impossible ? saidFail : !saidFail && t.ok();
  const go = el => { el.scrollIntoView({ behavior: Site.calm.matches ? 'instant' : 'smooth', block: 'center' }); el.classList.add('target'); setTimeout(() => el.classList.remove('target'), 2600); };
  const left = () => tasks.find(t => !passed.you.has(t.id));
  function end() { clearInterval(poll); cur = null; bar.hidden = true; draw(); }
  function win() {
    const t = cur, mine = who === 'you'; passed[who].add(t.id); const n = passed[who].size; end();
    Site.logAction('evaluate() -> 1', t.say, mine ? undefined : 'agent');
    if (!mine) return show('Passed', `The agent did it: ${t.say}`, touring ? ['stop'] : ['back', 'stop'], 'won');
    show('Passed', n === tasks.length ? 'All eight. That puts you ahead of the 2024 average.' : `${t.impossible ? 'Right, there is no fax number. ' : ''}${n} of ${tasks.length} done.`, left() ? ['next', 'back', 'stop'] : ['back', 'stop'], 'won');
  }
  function start(id, by = 'you') {
    const t = tasks.find(x => x.id === id); if (!t) throw new Error('No task called ' + id); if (cur) end();
    saidFail = false; who = by; t.setup(); cur = t; draw();
    const n = tasks.indexOf(t) + 1; by === 'agent' ? show(`Agent, task ${n}`, t.say, ['fail', 'stop']) : show(`Your task`, t.say, ['where', 'fail', 'stop']);
    Site.logAction(`env.reset("${id}")`, t.say, by === 'agent' ? 'agent' : undefined);
    poll = setInterval(() => { if (cur && judge(cur)) win(); }, 250); return t.say;
  }
  function giveUp() { if (!cur) return; if (cur.impossible) { saidFail = true; win(); } else { $('#tb-t').textContent = 'This one can be done: ' + cur.say; bar.classList.remove('shake'); void bar.offsetWidth; bar.classList.add('shake'); } }

  /* How the agent does each task: with the same mouse, on the same buttons. */
  const SOLVE = {
    night: async h => { await h.think('The sun is a button.'); await h.click($('#sun')); },
    email: async h => { await h.think('His address is by the lake.'); await h.click($('.mail .copy')); },
    query: async h => { await h.think('Two filters should leave one row.'); await h.click($('[data-c=rain]')); await h.click($('[data-c=eu]')); await h.click($('[data-c=price]')); },
    ring: async h => { await h.think('Set the reward, then wait.'); await h.click($('[data-r=ring]')); for (let i = 0; i < 40 && !S.armInRing; i++) { if (i === 2) h.act('WAIT', 'the arm is thinking'); await h.wait(250); } },
    cap: async h => {
      const P = Site.pointing, b = [317, 396, 376, 427], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, g = () => Math.random() + Math.random() + Math.random() - 1.5;
      await h.view(P.el, .3); await h.think('I know that cap.');
      for (const shake of [34, 20, 8, 3]) {
        P.set(0); const r = P.el.getBoundingClientRect(), px = cx + g() * shake, py = cy + g() * shake, x = r.left + px / 1225 * r.width, y = r.top + py / 908 * r.height;
        await h.move(x, y, 20); await h.press(); h.act(`pyautogui.click(${Math.round(x)}, ${Math.round(y)})`, 'the red cap'); P.at(px, py, 'The agent'); if (S.shot.err <= 12) return; await h.wait(900); await h.think('Missed. Again.');
      }
    },
    coauthor: async h => { await h.think('The search box takes names.'); await h.type($('#q'), 'Victor Zhong'); },
    entry: async h => { await h.type($('#q'), 'ICLR 2023'); await h.click($('#p-binder h4 button')); },
    fax: async h => { await h.think('Looking for a fax number.'); await h.hover($('.mail li')); await h.think('Email, email, no fax. It is 2026.'); await h.tap($('#tb-fail')); }
  };
  async function watch(id) {
    start(id, 'agent'); await Site.sleep(500);
    const ok = await Site.agent.drive(SOLVE[id]); if (!ok) { if (cur) end(); return false; }
    for (let i = 0; i < 14 && cur; i++) await Site.sleep(200);
    if (cur) end(); return passed.agent.has(id);
  }
  async function tour() {
    if (touring) { touring = false; return; } const theme = root.dataset.theme; touring = true; draw();
    for (const t of tasks) { if (!touring || !await watch(t.id)) break; await Site.sleep(1100); }
    const full = touring && passed.agent.size === tasks.length; touring = false; Site.setTheme(theme); Site.paperList.reset(); draw();
    if (full) { show('Done', 'The agent got all eight. Then again, it has seen the answers.', ['back', 'stop'], 'won'); go($('#bars')); Site.agent.home(); }
  }
  list.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.t) { touring = false; start(b.dataset.t); } else if (b.dataset.w) { if (!Site.agent.busy) watch(b.dataset.w); } else { touring = false; end(); }
  });
  all.addEventListener('click', tour);
  $('#tb-where').addEventListener('click', () => cur && go($(cur.at)));
  $('#tb-fail').addEventListener('click', giveUp);
  $('#tb-next').addEventListener('click', () => { const t = left(); if (t) start(t.id); });
  $('#tb-back').addEventListener('click', () => { bar.hidden = true; go(list); });
  $('#tb-stop').addEventListener('click', () => { touring = false; end(); });
  Site.on('cap', draw); draw();

  function hitRange(el, x) { const r = el.getBoundingClientRect(), v = +el.min + (x - r.left) / r.width * (el.max - el.min); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }
  const env = window.env = {
    tasks: tasks.map(t => ({ id: t.id, instruction: t.say })),
    reset: start,
    observe() { const n = Site.views.build().map(x => ({ ...x, y: x.y - Math.round(scrollY) })); return { viewport: [innerWidth, innerHeight], scroll_y: Math.round(scrollY), page_height: document.documentElement.scrollHeight, accessibility_tree: 'role\tname\tposition (top-left)\tsize\n' + Site.views.text(n) }; },
    step(a) {
      a = String(a).trim(); let m;
      if (/^(DONE|WAIT)$/.test(a)) { /* nothing to do */ }
      else if (a === 'FAIL') giveUp();
      else if ((m = a.match(/^pyautogui\.(click|moveTo)\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/))) {
        const x = +m[2], y = +m[3], el = document.elementFromPoint(x, y); if (!el) throw new Error('Nothing at that point. The viewport is ' + innerWidth + ' x ' + innerHeight);
        if (m[1] === 'click') { const f = el.closest('input,button,a'); if (f) f.focus({ preventScroll: true }); if (el.type === 'range') hitRange(el, x); else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window })); }
      }
      else if ((m = a.match(/^pyautogui\.scroll\(\s*(-?\d+)\s*\)$/))) scrollBy({ top: -m[1], behavior: 'instant' });
      else if ((m = a.match(/^pyautogui\.(?:write|typewrite)\(\s*(["'])(.*)\1\s*\)$/))) { const el = document.activeElement; if (!el || !el.matches('input')) throw new Error('No text box has focus. Click one first.'); el.value += m[2]; el.dispatchEvent(new Event('input', { bubbles: true })); }
      else if ((m = a.match(/^pyautogui\.press\(\s*["'](\w+)["']\s*\)$/))) { const el = document.activeElement; if (m[1] === 'enter' && el && el.form) el.form.requestSubmit(); else if (m[1] === 'backspace' && el.value) { el.value = el.value.slice(0, -1); el.dispatchEvent(new Event('input', { bubbles: true })); } else if (/^page(down|up)$/.test(m[1])) scrollBy({ top: (m[1] === 'pagedown' ? .85 : -.85) * innerHeight, behavior: 'instant' }); else if (/^esc/.test(m[1])) Site.views.show('page'); }
      else throw new Error('Unknown action. Use pyautogui.click(x, y), .moveTo(x, y), .scroll(n), .write("text"), .press("enter"), WAIT, DONE or FAIL.');
      Site.logAction(a); return { reward: env.evaluate(), task: cur && cur.id };
    },
    evaluate(id) { return id ? +passed.you.has(id) : cur ? +judge(cur) : null; },
    score: () => passed.you.size + '/' + tasks.length,
    help: 'env.tasks, env.reset(id), env.observe(), env.step(action), env.evaluate(), env.score(). Coordinates are CSS pixels in the viewport.'
  };
  $('#byo').addEventListener('click', () => Site.copy(`Open https://timothyxxx.github.io/#osworld in a browser you control. The orange section lists eight tasks, each with an automatic checker. For each task, press "Try it", do it on the page with the mouse and keyboard, and watch for the message that the checker passed. If you are sure a task is impossible, press "Can't be done" in the bar at the bottom. When you finish, report your score out of eight, how many actions you took, and which task was hardest.`, 'Prompt copied. Paste it to your agent.'));
  console.log('%cHello, agent.', 'font:700 20px sans-serif;color:#e95420', '\n' + env.help);
})();
