'use strict';
(() => {
  const $ = id => document.getElementById(id), KNOWS = { ...PIP, numpy: 'numpy', pandas: 'pandas', scipy: 'scipy', matplotlib: 'matplotlib', seaborn: 'seaborn', keras: 'keras', tensorflow: 'tensorflow', statsmodels: 'statsmodels', xgboost: 'xgboost', lightgbm: 'lightgbm', nltk: 'nltk', joblib: 'joblib' };
  const LABEL = { changes: 'No error, only another result', warns: 'Still works, but not for long', may: 'Check this yourself', stuck: 'You need to decide' };
  let box = null, result = null, name = '';

  /** h('p', { class: 'x' }, 'text', child) */
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v);
    e.append(...kids.flat().filter(k => k != null && k !== false)); return e;
  }
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  /** The words that differ between two lines, as [old pieces, new pieces]. */
  function differ(a, b) {
    const x = a.match(/\w+|\s+|[^\w\s]/g) || [], y = b.match(/\w+|\s+|[^\w\s]/g) || [];
    if (x.length * y.length > 250000) return [[a], [b]];
    const L = Array.from({ length: x.length + 1 }, () => new Uint16Array(y.length + 1));
    for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = [[], []], put = (side, s, hit) => { const p = out[side].at(-1); if (p && p.hit === hit) p.s += s; else out[side].push({ s, hit }); };
    let i = 0, j = 0; while (i < x.length || j < y.length) if (i < x.length && j < y.length && x[i] === y[j]) { put(0, x[i++], false); put(1, y[j++], false); } else if (j >= y.length || i < x.length && L[i + 1][j] >= L[i][j + 1]) put(0, x[i++], true); else put(1, y[j++], true);
    return out.map(l => l.map(p => (p.hit && p.s.trim() ? h('b', null, p.s) : p.s)));
  }
  const row = (cls, no, text) => h('p', { class: cls }, h('i', { 'aria-hidden': cls === 'is' ? 'true' : false }, no ?? ''), h('code', null, text));

  function part(g) {
    const one = !g.same && g.old.length === 1 && g.now.length === 1 ? differ(g.old[0].text, g.now[0]) : null;
    const rows = g.same ? g.old.map(o => row('', o.no, o.text)) : [...g.old.map(o => row('was', o.no, one ? one[0] : o.text)), ...g.now.map(t => row('is', '', one ? one[1] : t))];
    const why = g.notes.map(n => h('li', null, LABEL[n.level] && h('mark', null, n.fixed || n.level !== 'warns' ? LABEL[n.level] : LABEL.may), LABEL[n.level] && h('br'), n.say, n.when && h('small', null, `Changed in ${n.when}`)));
    if (!g.same && !g.old.length) why.push(h('li', null, 'The new lines below or above need this.'));
    return h('div', { class: `part${g.same ? (g.notes.length ? ' noted' : '') : ' diff'}`, id: g.old.length ? `line${g.old[0].at}` : null }, h('div', { class: 'code' }, rows), why.length ? h('ul', { class: 'why' }, why) : '');
  }

  function draw() {
    const all = $('all').checked, cells = compare(box, result), out = [];
    for (const c of cells) {
      const busy = c.groups.some(g => !g.same || g.notes.length);
      if (c.n && !busy && !all) continue;
      if (c.n) out.push(h('h2', null, `Cell ${c.n}`));
      c.groups.forEach((g, i) => {
        if (all || !g.same || g.notes.length) return out.push(part(g));
        // unchanged lines: two on each side of a change stay as a guide, the rest folds
        const top = i ? 2 : 0, end = i < c.groups.length - 1 ? 2 : 0, cut = (a, b) => ({ ...g, old: g.old.slice(a, b), now: g.now.slice(a, b), notes: [] }), n = g.old.length;
        if (n <= top + end + 1) return out.push(part(g));
        if (top) out.push(part(cut(0, top)));
        const hidden = part(cut(top, n - end)), b = h('button', { type: 'button', class: 'fold', onclick: () => { b.replaceWith(hidden); hidden.tabIndex = -1; hidden.focus({ preventScroll: true }); } }, `${count(n - top - end, 'line stays', 'lines stay')} the same`);
        out.push(b); if (end) out.push(part(cut(n - end, n)));
      });
    }
    if (box.skipped.length) out.push(h('p', { class: 'fold' }, `Left alone, because ${box.skipped.length === 1 ? 'it is' : 'they are'} not complete Python: cell ${box.skipped.join(', ')}.`));
    $('lines').replaceChildren(...out);
  }

  function show() {
    const { notes, before, code } = result, open = notes.filter(n => !n.fixed), fixed = notes.length - open.length, quiet = notes.filter(n => n.level === 'changes').length;
    $('headline').textContent = !notes.length ? 'Nothing old found' : before ? `This looks like code from before ${before}` : fixed ? 'Fixed for today’s libraries' : 'One look needed';
    $('sub').textContent = !notes.length ? 'This code uses nothing that changed in the libraries oldtutorial knows. If it still stops, paste the error message.' : [
      fixed && `${count(fixed, 'place is', 'places are')} fixed.`, open.length && `${count(open.length, 'place needs', 'places need')} you.`, quiet && `${count(quiet, 'of them gave', 'of them gave')} no error, only another result.`].filter(Boolean).join(' ');
    $('save').hidden = $('copy').hidden = $('listing').hidden = !notes.length || code === box.code;
    $('listing').hidden = !notes.length;
    $('save').textContent = box.nb ? 'Download the new notebook' : 'Copy the new code'; $('copy').textContent = box.nb ? 'Copy the new code' : 'Download it as a file';
    $('todo').hidden = !open.length; let first = box.code.split('\n'), cell = 0; const where = l => { if (!box.nb) return `Line ${l}`; for (let i = l - 1; i >= 0; i--) { const m = first[i].match(/^#@cell (\d+)$/); if (m) { cell = m[1]; return `Cell ${cell}, line ${l - i - 1}`; } } return ''; };
    $('todo').querySelector('ul').replaceChildren(...open.map(n => h('li', null, h('a', { href: `#line${n.line}`, onclick: e => { e.preventDefault(); const t = $(`line${n.line}`); t?.scrollIntoView({ block: 'center' }); } }, where(n.line)), `: ${n.say}`)));
    const used = new Set(); for (const [root, pip] of Object.entries(KNOWS)) if (new RegExp(`^[ \\t]*(?:import|from)[ \\t]+${root}\\b`, 'm').test(code)) used.add(pip);
    $('pip').hidden = !used.size || !notes.length; $('pip').replaceChildren('The new code needs today’s libraries. Get them with ', h('code', null, `pip install -U ${[...used].join(' ')}`));
    $('all').checked = false; draw(); turn(true);
  }

  function explained(text) {
    const list = explain(text); box = result = null;
    $('headline').textContent = list.length ? 'What this error means' : 'I do not know this error';
    $('sub').replaceChildren(...(list.length ? list.flatMap((n, i) => [i ? h('br') : '', n.say, n.when ? h('span', { class: 'small' }, ` Changed in ${n.when}.`) : '']) : ['It may have nothing to do with old code. Paste the code itself, and oldtutorial checks all of it.']));
    for (const id of ['save', 'copy', 'listing', 'todo', 'pip']) $(id).hidden = true; turn(true);
  }
  function turn(on) {
    $('answer').hidden = !on; $('ask').hidden = on; document.querySelector('.limits').hidden = on && !box; $('again').textContent = on && !box ? 'Paste the code to fix it' : 'Fix something else'; scrollTo(0, 0);
    if (on) { $('headline').focus({ preventScroll: true }); $('live').textContent = `${$('headline').textContent}. ${$('sub').textContent}`; } else { $('live').textContent = ''; $('code').focus(); }
  }

  const bad = s => { $('problem').textContent = s; $('problem').hidden = !s; };
  function work(text, file) {
    bad(''); name = file || '';
    if (!text.trim()) return bad('Paste some code first, or open a file.');
    if (!file && isError(text)) return explained(text);
    try { box = unpack(text); } catch (e) { return bad(e.message); }
    if (!box.code.trim()) return bad('There is no Python code in this file.');
    try { result = fix(box.code); show(); } catch (e) { console.error(e); turn(false); bad('Something in this code confused oldtutorial. Try a smaller part of it.'); }
  }
  async function take(f) {
    if (!f) return;
    if (f.size > 30e6) return bad('This file is larger than 30 MB. Clear the outputs in Jupyter, save it, and try again.');
    const text = await f.text(); if (text.includes('\0')) return bad('This is not a notebook or a Python file.');
    work(text, f.name);
  }
  const plainCode = () => pack({ nb: null }, result.code).replace(/^#@cell (\d+)$/gm, '\n# Cell $1').trimStart();
  async function copy(b) {
    const text = plainCode(); let done = true;
    try { await navigator.clipboard.writeText(text); } catch { const t = h('textarea', { class: 'unseen' }); t.value = text; document.body.append(t); t.select(); done = document.execCommand('copy'); t.remove(); b.focus(); }
    const was = b.textContent; b.textContent = done ? 'Copied' : 'Could not copy'; $('live').textContent = b.textContent; setTimeout(() => { b.textContent = was; }, 1600);
  }
  function save() {
    const base = (name || 'tutorial').replace(/\.[^.]*$/, ''), a = h('a', { download: `${base}-new.${box.nb ? 'ipynb' : 'py'}`, href: URL.createObjectURL(new Blob([box.nb ? pack(box, result.code) : result.code], { type: box.nb ? 'application/x-ipynb+json' : 'text/x-python' })) });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  $('form').addEventListener('submit', e => { e.preventDefault(); work($('code').value); });
  $('code').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); work($('code').value); } });
  $('file').addEventListener('change', e => { take(e.target.files[0]); e.target.value = ''; });
  $('try').addEventListener('click', () => { $('code').value = EXAMPLE; bad(''); $('code').scrollTop = 0; $('live').textContent = 'Example filled in.'; });
  $('save').addEventListener('click', e => (box.nb ? save() : copy(e.target)));
  $('copy').addEventListener('click', e => (box.nb ? copy(e.target) : save()));
  $('again').addEventListener('click', () => turn(false));
  $('all').addEventListener('change', draw);
  addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('over'); });
  addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('over'); });
  addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('over'); if (e.dataTransfer.files[0]) take(e.dataTransfer.files[0]); });
})();
