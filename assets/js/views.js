/* The same page through an agent's eyes: numbered marks, or an accessibility tree. */
(function () {
  const { $, $$, root, nameOf, esc } = Site;
  const SEL = 'a[href],button,input,select,textarea,#shot,#arm', layer = $('#marks'), tree = $('#tree'), btns = $$('.views button');
  const PAL = [['#e95420', '#2c001e'], ['#0e6fae', '#fff'], ['#8a1c6b', '#fff'], ['#2f7d32', '#fff'], ['#ffd24a', '#2c001e']];
  let marks = [], queued = false, typed = '', tt = 0;
  // Marks are drawn on what a screenshot shows, so the staff entrance only gets them once it is visible.
  const seen = el => { const st = el.closest('.staff'); if (st && !st.matches(':hover,:focus-within,.seen')) return false; const r = el.getBoundingClientRect(); return r.width > 3 && r.height > 3 && (r.bottom > 56 || el.closest('.bar')) && r.top < innerHeight - 42 && r.right > 0 && r.left < innerWidth && (el.checkVisibility ? el.checkVisibility() : true); };
  function interactive() { return $$(SEL).filter(e => !e.closest('#strip,#tree,.skip') && !e.disabled); }
  function draw() {
    queued = false; if (root.dataset.view !== 'marks') return;
    marks = interactive().filter(seen);
    layer.innerHTML = marks.map((e, i) => { const r = e.getBoundingClientRect(), [c, t] = PAL[i % 5]; return `<i style="--c:${c};--t:${t};left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px"><b class="${r.top < 76 || r.height > 90 ? 'in' : ''}">${i + 1}</b></i>`; }).join('');
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); new MutationObserver(queue).observe($('main'), { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'aria-pressed'] });

  const ARIA = { menu: 'menu', menuitem: 'menu-item', menuitemcheckbox: 'check-menu-item' };
  const ROLE = { A: 'link', BUTTON: 'push-button', INPUT: 'entry', H1: 'heading', H2: 'heading', H3: 'heading', H4: 'heading', IMG: 'image', CANVAS: 'drawing-area', LI: 'list-item', P: 'paragraph', TABLE: 'table', TR: 'table-row', NAV: 'navigation', MAIN: 'document-web', SECTION: 'section', FOOTER: 'landmark', HEADER: 'landmark', ARTICLE: 'article', FORM: 'form', DL: 'list', DT: 'term', DD: 'definition', PRE: 'code' };
  function build() {
    const out = [];
    (function walk(el, d) {
      for (const e of el.children) {
        if (e.matches('script,style,svg,.skip,#strip,#tree,#marks,#ghost,#agent,#toast,.dots,.stars,.cloud') || !(e.checkVisibility ? e.checkVisibility() : e.offsetParent)) continue;
        const role = e.id === 'shot' ? 'image' : e.type === 'range' ? 'slider' : ARIA[e.getAttribute('role')] || ROLE[e.tagName], r = e.getBoundingClientRect();
        if (role) {
          const box = /^menu$|section|landmark|document|navigation|article|form|list$|table|image/.test(role), own = box ? (e.getAttribute('aria-label') || (e.getAttribute('aria-labelledby') && nameOf(document.getElementById(e.getAttribute('aria-labelledby')))) || '') : nameOf(e, /menu/.test(role) ? 120 : 70);
          out.push({ e, d, role, name: own, x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height), act: e.matches(SEL) });
          if (!/push-button|link|heading|entry|slider|image|code|table-row/.test(role) || e.querySelector('button,a')) walk(e, d + 1);
        } else walk(e, d);
      }
    })(document.body, 0);
    return out;
  }
  const text = n => n.map(x => `${'  '.repeat(x.d)}${x.role}\t${x.name}\t(${x.x}, ${x.y})\t(${x.w}, ${x.h})`).join('\n');
  function show(v) {
    if (v === 'tree') {
      const n = build();
      tree.innerHTML = `<header><p>This is the page as an accessibility tree, one of the things OSWorld lets an agent see instead of pixels. Built from the live page just now: ${n.length} nodes, with position and size. Pick a line to go there.</p></header>` +
        n.map((x, i) => `<button type="button" class="r${x.act ? ' act' : ''}" data-i="${i}" style="padding-left:${6 + x.d * 18}px"><span><em>${x.role}</em> ${esc(x.name)}</span><u>${x.x}, ${x.y}</u><u>${x.w} × ${x.h}</u></button>`).join('');
      tree.onclick = e => { const b = e.target.closest('.r'); if (!b) return; const t = n[b.dataset.i].e; show('page'); t.scrollIntoView({ block: 'center' }); if (t.closest('.staff')) (t.matches('button') ? t : t.querySelector('button')).focus({ preventScroll: true }); t.classList.add('target'); setTimeout(() => t.classList.remove('target'), 1800); };
    }
    root.dataset.view = v; tree.hidden = v !== 'tree'; btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
    if (v === 'tree') { tree.scrollTop = 0; tree.focus({ preventScroll: true }); }
    if (v === 'marks') { draw(); Site.toast('Every number is a thing you can press. Type one.'); } else layer.innerHTML = '';
    Site.emit('view', v);
  }
  btns.forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && root.dataset.view !== 'page') return show('page');
    if (root.dataset.view !== 'marks' || e.target.matches('input,textarea') || e.metaKey || e.ctrlKey) return;
    if (/^\d$/.test(e.key)) { typed += e.key; clearTimeout(tt); tt = setTimeout(() => { const m = marks[typed - 1]; typed = ''; if (m) { m.focus({ preventScroll: true }); m.id === 'shot' || m.id === 'arm' ? 0 : m.click(); } }, 550); e.preventDefault(); }
  });
  root.dataset.view = 'page';
  Site.views = { show, build, text, interactive, marks: () => marks };
})();
