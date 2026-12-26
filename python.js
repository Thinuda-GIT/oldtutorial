'use strict';
// Just enough Python to see what a script calls: tokens, chains such as df['a'].fillna(0), imports and simple types.

const KEYWORDS = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
const OPS = /^(?:\*\*=|\/\/=|>>=|<<=|\.\.\.|==|!=|<>|<=|>=|->|:=|\*\*|\/\/|>>|<<|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|@=|[-+*/%&|^~<>=()[\]{},:;.@`?$!])/;

/** Tokens: { t: 'name' | 'num' | 'str' | 'op' | 'nl', s, a, b }. Comments and notebook commands are skipped. */
function lex(src) {
  const out = [], open = []; let i = 0, start = true;
  while (i < src.length) {
    const rest = src.slice(i, i + 4000), c = src[i];
    if (c === '\n') { if (!open.length) out.push({ t: 'nl', s: '\n', a: i, b: i + 1 }); i++; start = true; continue; }
    if (/[ \t\r\f]/.test(c)) { i++; continue; }
    if (c === '\\' && /^\\\r?\n/.test(rest)) { i += rest.match(/^\\\r?\n/)[0].length; continue; }
    if (c === '#' || start && !open.length && /^[%!?]/.test(c)) { const e = src.indexOf('\n', i); i = e < 0 ? src.length : e; continue; }
    start = false;
    const q = rest.match(/^(?:[rRbBuUfFtT]{0,2})("""|'''|"|')/);
    if (q) {
      const mark = q[1]; let e = i + q[0].length;
      while (e < src.length && !src.startsWith(mark, e)) { if (src[e] === '\\') e++; else if (mark.length === 1 && src[e] === '\n') break; e++; }
      e = Math.min(src.length, e + (src.startsWith(mark, e) ? mark.length : 0)); out.push({ t: 'str', s: src.slice(i, e), a: i, b: e }); i = e; continue;
    }
    const m = rest.match(/^(?:0[xXbBoO][\da-fA-F_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][-+]?\d+)?[jJ]?)/);
    if (m && /[\d.]/.test(c) && /\d/.test(m[0])) { out.push({ t: 'num', s: m[0], a: i, b: i + m[0].length }); i += m[0].length; continue; }
    const n = rest.match(/^[\p{L}_][\p{L}\p{M}\p{N}_]*/u);
    if (n) { out.push({ t: 'name', s: n[0], a: i, b: i + n[0].length }); i += n[0].length; continue; }
    const o = rest.match(OPS)?.[0] || c;
    if ('([{'.includes(o)) open.push(o); else if (')]}'.includes(o)) open.pop();
    out.push({ t: 'op', s: o, a: i, b: i + o.length }); i += o.length;
  }
  return out;
}

const unquote = s => { const m = s.match(/^[rRbBuUfF]{0,2}("""|'''|"|')([\s\S]*)\1$/); return m ? m[2] : null; };

/** Everything the rules need to know about a script. */
function analyse(src, guessNames) {
  const T = lex(src), pair = new Map(), stack = [];
  T.forEach((t, i) => { if (t.t !== 'op') return; if ('([{'.includes(t.s)) stack.push(i); else if (')]}'.includes(t.s) && stack.length) { const o = stack.pop(); pair.set(o, i); pair.set(i, o); } });
  const is = (i, s) => T[i]?.t !== 'str' && T[i]?.s === s, text = (a, b) => (a < b ? src.slice(T[a].a, T[b - 1].b) : '');
  const newLine = i => i === 0 || T[i - 1].t === 'nl' || is(i - 1, ';') || is(i - 1, ':') && !pairedInside(i - 1);
  function pairedInside(i) { for (const [o, c] of pair) if (o < i && i < c) return true; return false; }

  // Imports: local name -> full path
  const names = new Map(), modules = new Set(), imports = [];
  for (let i = 0; i < T.length; i++) {
    if (T[i].t !== 'name' || !(i === 0 || T[i - 1].t === 'nl' || is(i - 1, ';') || is(i - 1, ':'))) continue;
    if (T[i].s === 'import') {
      const items = []; let j = i + 1;
      while (T[j]?.t === 'name') { let path = T[j].s; j++; while (is(j, '.') && T[j + 1]?.t === 'name') { path += '.' + T[j + 1].s; j += 2; } let as = null; if (is(j, 'as') && T[j + 1]) { as = T[j + 1].s; j += 2; } items.push({ path, as }); if (is(j, ',')) j++; else break; }
      for (const it of items) { names.set(it.as || it.path.split('.')[0], it.as ? it.path : it.path.split('.')[0]); modules.add(it.as || it.path.split('.')[0]); }
      if (items.length) imports.push({ from: null, items, i, end: j });
    } else if (T[i].s === 'from') {
      let j = i + 1, mod = ''; while (T[j] && (T[j].t === 'name' && T[j].s !== 'import' || is(j, '.') || is(j, '...'))) mod += T[j++].s;
      if (!is(j, 'import')) continue;
      j++; const paren = is(j, '('); if (paren) j++; const items = [];
      while (T[j] && (T[j].t === 'name' || is(j, '*'))) { const name = T[j].s; j++; let as = null; if (is(j, 'as') && T[j + 1]) { as = T[j + 1].s; j += 2; } items.push({ path: `${mod}.${name}`, name, as }); if (is(j, ',')) j++; else break; }
      if (paren && is(j, ')')) j++;
      for (const it of items) { names.set(it.as || it.name, it.path); if (/^[a-z_]+$/.test(it.name)) modules.add(it.as || it.name); }
      if (items.length) imports.push({ from: mod, items, i, end: j });
    }
  }
  const fragment = !imports.length;
  // A pasted piece without its imports: np is NumPy and so on. In a whole script only the most common short names are assumed.
  for (const k in guessNames) if (!names.has(k) && (fragment || /^(?:np|pd|plt|sns|tf)$/.test(k) && T.some((t, i) => t.s === k && t.t === 'name' && is(i + 1, '.') && !is(i - 1, '.')))) { names.set(k, guessNames[k]); modules.add(k); }

  const args = (open, close) => { // the arguments of a call, split at the commas on this level
    const out = []; let from = open + 1, k = open + 1;
    const push = to => { if (to <= from) return; const kw = T[from].t === 'name' && is(from + 1, '=') ? T[from].s : null; out.push({ kw, a: kw ? from + 2 : from, b: to, from, star: is(from, '*') || is(from, '**') }); };
    while (k < close) { if (pair.has(k) && pair.get(k) > k) k = pair.get(k) + 1; else if (T[k].t === 'name' && T[k].s === 'lambda') { while (k < close && !is(k, ':')) k = pair.get(k) > k ? pair.get(k) + 1 : k + 1; } else if (is(k, ',')) { push(k); from = ++k; } else k++; }
    push(close); return out;
  };

  const holder = []; { const st = []; T.forEach((t, i) => { if (t.t === 'op' && ')]}'.includes(t.s)) st.pop(); holder[i] = st.at(-1) ?? -1; if (t.t === 'op' && '([{'.includes(t.s)) st.push(i); }); }
  const stackAt = i => (holder[i] >= 0 ? [holder[i]] : []); // the bracket this token is in

  // Chains: a start followed by .name, (...) and [...]
  const chains = [];
  for (let i = 0; i < T.length; i++) {
    const t = T[i], before = T[i - 1], follows = before && (before.t === 'name' && !KEYWORDS.has(before.s) || before.t === 'str' || before.t === 'num' || is(i - 1, ')') || is(i - 1, ']') || is(i - 1, '}'));
    let j;
    if (t.t === 'name' && !KEYWORDS.has(t.s) && !is(i - 1, '.')) j = i + 1; else if (t.t === 'str' && !(before?.t === 'str')) j = i + 1; else if (t.t === 'op' && '([{'.includes(t.s) && !follows && pair.has(i)) j = pair.get(i) + 1; else continue;
    if (imports.some(m => i > m.i && i < m.end)) continue;
    if (t.t === 'name' && is(i + 1, '=') && (is(i - 1, '(') || is(i - 1, ',')) && [...stackAt(i)].some(o => is(o, '('))) continue; // the name of a setting
    const c = { i, name: t.t === 'name' ? t.s : null, tr: [], first: T[i] };
    for (;;) {
      if (is(j, '.') && T[j + 1]?.t === 'name') { c.tr.push({ k: 'attr', name: T[j + 1].s, a: j, b: j + 2 }); j += 2; } else if (is(j, '(') && pair.has(j)) { const e = pair.get(j); c.tr.push({ k: 'call', a: j, b: e + 1, args: args(j, e) }); j = e + 1; } else if (is(j, '[') && pair.has(j)) { const e = pair.get(j); c.tr.push({ k: 'index', a: j, b: e + 1 }); j = e + 1; } else break;
    }
    c.end = j; if (c.name || c.tr.length) chains.push(c);
  }
  return { src, T, pair, is, text, names, modules, imports, fragment, chains, newLine, args, holder };
}

if (typeof module !== 'undefined') module.exports = { lex, analyse, unquote, KEYWORDS };
