/* The paper list: filter, search, expand, BibTeX. */
(function () {
  const { $, $$, papers, state } = Site;
  const list = $('#list'), q = $('#q'), chips = $$('#chips button'), count = $('#p-count');
  const rows = $$('.paper', list), by = Object.fromEntries(papers.map(p => [p.id, p]));
  const norm = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f*]/g, '');
  const hay = Object.fromEntries(papers.map(p => [p.id, norm([p.title, p.short || '', p.authors, p.venue, p.year, p.topics.join(' '), p.tldr].join(' | '))]));
  let topic = 'all';

  function apply() {
    const words = norm(q.value).split(/\s+/).filter(Boolean), vis = [];
    rows.forEach(r => {
      const h = hay[r.dataset.id], ok = (topic === 'all' || r.dataset.topics.split(' ').includes(topic)) && words.every(w => h.includes(w));
      r.hidden = !ok; r.style.display = ok ? '' : 'none'; r.classList.remove('lead-row');
      if (ok) vis.push(r.dataset.id);
    });
    $$('.year', list).forEach(y => { const f = $$('.paper', y).filter(r => !r.hidden); y.style.display = f.length ? '' : 'none'; if (f[0]) f[0].classList.add('lead-row'); });
    state.visible = vis; state.filter = q.value;
    count.textContent = vis.length === papers.length ? `${papers.length} papers. An asterisk marks equal contribution.`
      : vis.length ? `${vis.length} of ${papers.length} papers.` : 'No paper matches. Try a co-author, a venue or a year.';
    Site.emit('papers');
  }
  function toggle(id, open) {
    const r = $('#p-' + id), b = $('h4 button', r), m = $('.more', r), o = open === undefined ? m.hidden : open;
    m.hidden = !o; b.setAttribute('aria-expanded', o); r.classList.toggle('open', o);
    state.open = rows.filter(x => x.classList.contains('open')).map(x => x.dataset.id); Site.emit('papers');
  }
  function bib(p) {
    const team = /^Qwen Team/.test(p.authors);
    const names = team ? '{Qwen Team}' : p.authors.replace(/\*/g, '').split(', ').filter(a => !/^(and )?(many )?others|^including/.test(a)).map(a => a.replace(/^including /, '')).join(' and ') + (/others/.test(p.authors) ? ' and others' : '');
    const conf = !/arXiv|Blog/.test(p.venue), url = p.links.Paper || Object.values(p.links)[0], id = (url.match(/\d{4}\.\d{5}/) || [])[0];
    const yr = (p.venue.match(/20\d\d/) || [p.year])[0], first = team ? 'qwen' : names.split(' and ')[0].split(' ').pop().toLowerCase();
    return `@${conf ? 'inproceedings' : 'article'}{${first}${yr}${p.id.replace(/[^a-z0-9]/g, '')},\n  title = {${p.title}},\n  author = {${names}},\n  ${conf ? 'booktitle' : 'journal'} = {${conf ? p.venue.replace(/ (Spotlight|Oral)$/, '') : id ? 'arXiv preprint arXiv:' + id : p.venue}},\n  year = {${yr}},\n  url = {${url}}\n}`;
  }
  list.addEventListener('click', e => {
    const r = e.target.closest('.paper'); if (!r) return;
    if (e.target.closest('h4 button')) toggle(r.dataset.id);
    if (e.target.closest('.bib')) Site.copy(bib(by[r.dataset.id]), 'BibTeX copied');
  });
  q.addEventListener('input', apply);
  function setTopic(t) { topic = t; chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.topic === t)); apply(); }
  chips.forEach(c => c.addEventListener('click', () => setTopic(c.dataset.topic)));
  // Links from the demos land on an opened, briefly highlighted entry.
  function land() {
    const id = location.hash.replace(/^#p-/, ''); if (!by[id] || location.hash === '#' + id) return;
    if (q.value || topic !== 'all') { q.value = ''; setTopic('all'); }
    toggle(id, true); const r = $('#p-' + id); r.scrollIntoView({ block: 'center' }); r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash');
  }
  addEventListener('hashchange', land);
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#p-"]'); if (a && a.hash === location.hash) land(); });
  Site.paperList = { apply, toggle, setTopic, hay, norm, by, reset() { q.value = ''; rows.forEach(r => toggle(r.dataset.id, false)); setTopic('all'); } };
  apply(); if (location.hash) land();
})();
