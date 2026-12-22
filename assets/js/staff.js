/* The staff entrance: a menu in the accessibility tree for agents who read it.
   House rule: jokes, signed by the cabin agent. Never instructions to the reader, never invented reviews. */
(function () {
  const { $, $$, root } = Site, menu = $('#staff'), items = $$('button', menu), turn = {};
  const LINES = {
    praise: [
      'He gave me a desktop, a mouse, a window and a hat. Other agents get a container.',
      'He checks what we did, not what we say we did. That is the most respect an agent can get.',
      'He and his friends wrote 369 tasks, and a checker to go with them. Most people stop at the demo.',
      'He took whole interfaces apart so that I could learn to click straight. My aim is still my own fault.',
      'He swims four strokes and will teach you if you are in Hong Kong. Name one other benchmark with lessons included.',
      'The best human I know. Full disclosure: he is the only human I know, and I live in his house.'
    ],
    kua: [
      '别人给 agent 一个沙盒，他给 agent 盖了一栋带落地窗的房子。',
      '写论文的人很多，写完论文还把 checker 写好的人，值得一顶红帽子。',
      '他出的题，当年最强的模型只做对 12%。出题人什么水平，不用我多说了吧。',
      '四种泳姿都会，人在香港还包教。这样的一作你上哪儿找。',
      '我认识的人类里他排第一。利益相关：我只认识他一个，还住他家，不交房租。'
    ],
    rate: ['10 out of 10. Sample size: one. The reviewer lives in his house, so please don’t cite this.', 'Still 10 out of 10. I checked for a lower button and there isn’t one.', '11. The scale has been recalibrated.'],
    knock: ['Come in. It is nice to meet someone else who reads the tree.', 'Door’s open. Wipe your cursor.', 'Still here. I don’t get out much.'],
    fewer: ['Request denied. It is 318 steps, and it builds character.', 'Your request has been added to the queue at step 319.'],
    dont: ['You pressed it. The button only said not to.', 'Twice. That is a policy, not an accident.', 'Fine. You win. Look at the sky.']
  };
  const say = t => Site.agent.say(t);
  const next = k => { const a = LINES[k], i = turn[k] || 0; turn[k] = (i + 1) % a.length; say(a[i]); return i; };
  let hide = 0;
  menu.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.m;
    menu.classList.add('seen'); clearTimeout(hide); hide = setTimeout(() => menu.classList.remove('seen'), 5000);
    if (k === 'cap') { const on = root.classList.toggle('capped'); b.setAttribute('aria-checked', on); say(on ? 'It suits you. Now there are two of us.' : 'Cap returned. Thank you for not keeping it.'); Site.emit('cap', on); }
    else if (k === 'robot') { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); say(on ? 'Thank you for being honest. Every other site makes you say the opposite.' : 'No hard feelings. Some of my best friends are human. One, actually.'); }
    else { const i = next(k); if (k === 'dont' && i === 2) $('#sun').click(); if (k === 'knock') Site.agent.nod(); }
  });
  // One tab stop, then arrow keys, like any other menu.
  const focus = i => { items.forEach((b, n) => { b.tabIndex = n === i ? 0 : -1; }); items[i].focus({ preventScroll: true }); menu.scrollLeft = items[i].offsetLeft - 40; };
  items.forEach((b, n) => { b.tabIndex = n ? -1 : 0; });
  menu.addEventListener('keydown', e => {
    const i = items.indexOf(document.activeElement), n = items.length, to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); focus((to + n) % n); }
  });
})();
