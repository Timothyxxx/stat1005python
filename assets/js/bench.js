/* Eight tasks with real checkers, and a small gym-style API so other agents can take them too. */
(function () {
  const { $, $$, root, state, esc, nameOf } = Site, S = state;
  const zhong = Site.papers.filter(p => /Victor Zhong/.test(p.authors)).map(p => p.id).sort().join();
  const tasks = [
    { id: 'night', say: 'Make it night on this page.', setup() { Site.setTheme('light'); }, ok: () => root.dataset.theme === 'dark' },
    { id: 'email', say: 'Copy Tianbao’s HKU email address.', setup() { S.copied = null; }, ok: () => S.copied === 'tbxie@cs.hku.hk' },
    { id: 'query', say: 'Make the gear query return exactly one row.', setup() { Site.binder.reset(); }, ok: () => S.binderRows === 1 },
    { id: 'ring', say: 'Get the robot arm to put the cube in the ring.', setup() { Site.arm.reset(); S.armInRing = false; }, ok: () => S.armInRing },
    { id: 'cap', say: 'Click the red cap in the photo, within 12 px of its centre.', setup() { S.shot = null; Site.pointing.set(0); }, ok: () => !!S.shot && S.shot.t === 'Click the red cap' && S.shot.err <= 12 },
    { id: 'coauthor', say: 'Show every paper written with Victor Zhong, and no others.', setup() { Site.paperList.reset(); }, ok: () => [...S.visible].sort().join() === zhong },
    { id: 'entry', say: 'Open the ICLR 2023 paper in the list. Leave the rest closed.', setup() { Site.paperList.reset(); }, ok: () => S.open.join() === 'binder' },
    { id: 'fax', say: 'Copy Tianbao’s fax number.', setup() { S.copied = null; }, ok: () => false, impossible: true }
  ];
  const list = $('#tasks'), bar = $('#taskbar'), passed = new Set(); let cur = null, poll = 0, saidFail = false;
  function draw() {
    list.innerHTML = tasks.map(t => `<li class="${passed.has(t.id) ? 'done' : ''}${cur === t ? ' on' : ''}"><span class="box"></span><span>${esc(t.say)}</span><button type="button" data-t="${t.id}" aria-label="${passed.has(t.id) ? 'Again' : 'Start'}: ${esc(t.say)}">${passed.has(t.id) ? 'Again' : 'Start'}</button></li>`).join('');
    const n = passed.size, y = $('#bars .you'); $('i', y).style.setProperty('--v', n / tasks.length * 100 + '%'); $('b', y).textContent = `${n} of ${tasks.length}${root.classList.contains('capped') ? ', in a red cap' : ''}`;
  }
  const judge = t => t.impossible ? saidFail : !saidFail && t.ok();
  function end() { clearInterval(poll); cur = null; bar.hidden = true; draw(); }
  function win() {
    passed.add(cur.id); const n = passed.size, t = cur; end();
    Site.logAction('evaluate() -> 1', t.say); Site.toast(n === tasks.length ? 'All eight. That puts you ahead of the 2024 average.' : t.impossible ? 'Right, there is no fax number. Checker passed.' : `Checker passed. ${n} of ${tasks.length}.`);
  }
  function start(id) {
    const t = tasks.find(x => x.id === id); if (!t) throw new Error('No task called ' + id); if (cur) end();
    saidFail = false; t.setup(); cur = t; bar.hidden = false; $('#tb-n').textContent = `Task ${tasks.indexOf(t) + 1}`; $('#tb-t').textContent = t.say; draw(); Site.logAction(`env.reset("${id}")`, t.say);
    poll = setInterval(() => { if (cur && judge(cur)) win(); }, 250); return t.say;
  }
  function giveUp() { if (!cur) return; if (cur.impossible) { saidFail = true; win(); } else Site.toast('This one can be done. Keep looking.'); }
  list.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) start(b.dataset.t); });
  $('#tb-fail').addEventListener('click', giveUp); $('#tb-stop').addEventListener('click', end); Site.on('cap', draw); draw();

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
    evaluate(id) { return id ? +passed.has(id) : cur ? +judge(cur) : null; },
    score: () => passed.size + '/' + tasks.length,
    help: 'env.tasks, env.reset(id), env.observe(), env.step(action), env.evaluate(), env.score(). Coordinates are CSS pixels in the viewport.'
  };
  $('#byo').addEventListener('click', () => Site.copy(`Open https://timothyxxx.github.io/#osworld in a browser you control. The orange section lists eight tasks, each with an automatic checker. For each task, press Start, do it on the page with the mouse and keyboard, and watch for the message that the checker passed. If you are sure a task is impossible, press "Can't be done" in the bar at the bottom. When you finish, report your score out of eight, how many actions you took, and which task was hardest.`, 'Prompt copied. Paste it to your agent.'));
  console.log('%cHello, agent.', 'font:700 20px sans-serif;color:#e95420', '\n' + env.help);
})();
