'use strict';
// Opens what people bring: a notebook, a script, or code copied from a page. Puts the new code back the same way.

const READ = typeof require !== 'undefined' ? require('./python.js') : { analyse, unquote };
const CELL = /^#@cell (\d+)$/;

/** Takes out the >>> and In [1]: that come along when code is copied from a page, and the output between them. */
function prompts(s) {
  if (!/^\s*(?:>>> |In \[[\d ]*\]:)/m.test(s)) return s;
  const doctest = /^\s*>>> /m.test(s); let output = false;
  return s.split('\n').flatMap(l => {
    const m = l.match(/^\s*(>>>|\.\.\.:?|In \[[\d ]*\]:)(?: (.*)|$)/);
    if (m) { output = false; return m[2] === undefined && m[1][0] === 'I' ? [] : [m[2] || '']; }
    if (/^\s*Out\[\d+\]:/.test(l)) output = true;
    return doctest || output ? [] : [l];
  }).join('\n');
}

/** Can this cell be read on its own? An open bracket or text would swallow the cells after it. */
function whole(src) {
  const { T, pair } = READ.analyse(src, {});
  return T.every((t, i) => (t.t === 'str' ? !/^\w{0,2}(?:"""|''')/.test(t.s) || READ.unquote(t.s) !== null : t.t !== 'op' || !'([{)]}'.includes(t.s) || pair.has(i)));
}

/** Returns { nb, code, skipped }. A notebook becomes one script, because an import in one cell counts for the next. */
function unpack(text) {
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (!/^\s*\{[\s\S]*"(?:cells|worksheets)"\s*:/.test(text)) return { nb: null, code: prompts(text), skipped: [] };
  let nb; try { nb = JSON.parse(text); } catch { throw new Error('This notebook file is damaged. Open it in Jupyter, save it again, and try once more.'); }
  const language = nb.metadata?.language_info?.name || nb.metadata?.kernelspec?.language;
  if (language && !/python/i.test(language)) throw new Error(`This notebook is written in ${language}. Only Python works here.`);
  const skipped = [], parts = [];
  codeCells(nb).forEach((c, i) => {
    const s = source(c); if (!s.trim()) return;
    if (/^\s*%%(?!time|capture|prun|matplotlib)/.test(s) || !whole(s)) skipped.push(i + 1); else parts.push(`#@cell ${i + 1}\n${s}`);
  });
  return { nb, code: parts.join('\n'), skipped };
}
const codeCells = nb => (nb.cells || (nb.worksheets || []).flatMap(w => w.cells || [])).filter(c => c.cell_type === 'code');
const source = c => { const s = c.source ?? c.input ?? ''; return Array.isArray(s) ? s.join('') : s; };

/** The file again, with the new code in it. */
function pack(box, code) {
  if (!box.nb) return code;
  const nb = JSON.parse(JSON.stringify(box.nb)), cells = codeCells(nb), parts = new Map(); let now = null;
  for (const l of code.split('\n')) { const m = l.match(CELL); if (m) parts.set(+m[1], now = []); else now.push(l); }
  for (const [n, rows] of parts) { const c = cells[n - 1], key = c.source !== undefined ? 'source' : 'input', s = rows.join('\n'); if (s !== source(c)) c[key] = Array.isArray(c[key]) ? s.split(/(?<=\n)/) : s; }
  if (/python ?2/i.test(`${nb.metadata?.kernelspec?.name} ${nb.metadata?.kernelspec?.display_name}`)) { nb.metadata.kernelspec = { display_name: 'Python 3', language: 'python', name: 'python3' }; delete nb.metadata.language_info; }
  return JSON.stringify(nb, null, 1) + '\n';
}

/** What to show. For every cell: groups of { old: [{ no, text }], now: [text], same, notes }. */
function compare(box, result) {
  const old = box.code.split('\n'), now = result.code.split('\n'), cells = [], from = result.lines; let at = 0, first = 0, gone = [];
  if (!box.nb) cells.push({ n: null, groups: [] });
  const put = (o, n, same) => { const g = cells.at(-1).groups, p = g.at(-1); if (same && p?.same) { p.old.push(...o); p.now.push(...n); } else g.push({ old: o, now: n, same, notes: [] }); };
  const line = i => ({ no: i + 1 - first, at: i + 1, text: old[i] }), flush = () => { if (gone.length) put(gone, [], false); gone = []; };
  for (let j = 0; j < now.length;) {
    if (from[j] === null) { flush(); const n = []; while (j < now.length && from[j] === null) n.push(now[j++]); put([], n, false); continue; }
    const m = from[j] - 1; while (at < m) gone.push(line(at++));
    const n = []; while (j < now.length && from[j] === m + 1) n.push(now[j++]);
    const mark = old[m].match(CELL); if (mark) { flush(); cells.push({ n: +mark[1], groups: [] }); first = m + 1; at = m + 1; continue; }
    const same = n.length === 1 && n[0] === old[m]; if (same) flush();
    put([...gone, line(m)], n, same); gone = []; at = m + 1;
  }
  while (at < old.length) gone.push(line(at++)); flush();
  for (const c of cells) { // a remark about a line that stays as it is gets a group of its own
    c.groups = c.groups.flatMap(g => {
      if (!g.same) return [g];
      const out = []; g.old.forEach((o, i) => { const noted = result.notes.some(x => x.line === o.at), p = out.at(-1); if (noted || !p || p.noted) out.push({ old: [o], now: [g.now[i]], same: true, noted, notes: [] }); else { p.old.push(o); p.now.push(g.now[i]); } }); return out;
    });
    for (const g of c.groups) g.notes = result.notes.filter(x => g.old.some(o => o.at === x.line));
  }
  return cells;
}

if (typeof module !== 'undefined') module.exports = { unpack, pack, compare };
