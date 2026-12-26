'use strict';
// Reads old Python code, finds what no longer works, and rewrites it for today's libraries.

const PY = typeof require !== 'undefined' ? require('./python.js') : { lex, analyse, unquote, KEYWORDS };
const R = typeof require !== 'undefined' ? require('./rules.js') : { YEARS, PATHS, MODULES, KWARGS, NAMED, PLOTS, METHODS, ATTRIBUTES, NOTES, TF1, STEPS, GUESS };
const O = typeof require !== 'undefined' ? require('./order.js') : { ORDER, ORDERED };

const last = p => p.slice(p.lastIndexOf('.') + 1), parent = p => (p.includes('.') ? p.slice(0, p.lastIndexOf('.')) : '');
const own = (o, k) => (Object.hasOwn(o, k) ? o[k] : undefined);
const year = (lib, v) => R.YEARS[lib]?.[v];
const since = (lib, v) => `${lib} ${v}${year(lib, v) ? ` (${year(lib, v)})` : ''}`;

/** tensorflow.keras.x and keras.x follow the same rules. Returns [plain path, function that puts the prefix back]. */
function plain(path) {
  for (const p of ['tensorflow.keras', 'tensorflow.python.keras']) if (path === p || path.startsWith(p + '.')) return ['keras' + path.slice(p.length), q => (q === 'keras' || q.startsWith('keras.') ? 'tensorflow.' + q : q)];
  return [path.replace(/^matplotlib\.pyplot\.cm\./, 'matplotlib.cm.').replace(/^pylab\./, 'matplotlib.pyplot.').replace(/^scipy\.random\./, 'numpy.random.'), q => q];
}

/** Where does this name live today? Returns { to, lib, v, why } or null. */
function moved(path) {
  const [p, back] = plain(path), direct = own(R.PATHS, p);
  if (direct) return { ...direct, to: direct.to.startsWith('=') ? direct.to : back(direct.to) };
  for (const [from, to, lib, v] of R.MODULES) if (p.startsWith(from + '.') || p === from) {
    const next = to + p.slice(from.length), again = own(R.PATHS, next);
    return { to: again && !again.to.startsWith('=') ? back(again.to) : back(next), lib, v, why: '', module: [from, to] };
  }
  return null;
}

const FRAMES = new Set('copy drop dropna fillna ffill bfill reset_index set_index sort_values sort_index merge join rename head tail sample astype replace assign query append select_dtypes isnull isna notnull notna drop_duplicates apply applymap map pivot pivot_table melt stack unstack reindex round shift diff corr cov describe nlargest nsmallest get_dummies filter interpolate where mask clip'.split(' '));
const REDUCE = new Set('sum mean median std var min max count nunique skew kurt quantile prod any all idxmax idxmin sem'.split(' '));
const SERIES = new Set('copy fillna ffill bfill replace astype map apply str dt cat value_counts sort_values sort_index reset_index head tail sample isnull isna notnull notna drop dropna shift diff round clip between isin rank cumsum pct_change abs mode where mask interpolate unstack append order'.split(' '));

// The old way to split data: the class took the data, and a loop went over it directly.
const SPLITTERS = { KFold: 'n n_folds shuffle random_state', StratifiedKFold: 'y n_folds shuffle random_state', ShuffleSplit: 'n n_iter test_size train_size random_state', StratifiedShuffleSplit: 'y n_iter test_size train_size random_state', LeaveOneOut: 'n', LeavePOut: 'n p', GroupKFold: 'labels n_folds', GroupShuffleSplit: 'labels n_iter test_size train_size random_state', LeaveOneGroupOut: 'labels', LeavePGroupsOut: 'labels p' };

/** What kind of thing is this chain up to trailer n? DF, S (one column), GB (grouped), GBS, or a path. */
function kindOf(A, vars, c, n) {
  let k = null;
  if (c.name) { if (A.names.has(c.name) && !vars.has(c.name)) k = 'mod:' + A.names.get(c.name); else k = vars.get(c.name) ?? (/^df(?:\d|_\w+)?$|_df$/.test(c.name) ? 'DF' : null); }
  for (let i = 0; i < n && k; i++) {
    const t = c.tr[i], next = c.tr[i + 1];
    if (k.startsWith('mod:')) {
      const path = k.slice(4);
      if (t.k === 'attr') k = `mod:${path}.${t.name}`; else if (t.k === 'call') { k = made(path); if (k === 'SPLIT') k = null; } else k = null;
    } else if (k === 'DF') {
      if (t.k === 'index') { const [a, b] = [t.a + 1, t.b - 1], s = A.T[a]; k = b - a === 1 && s?.t === 'str' ? 'S' : b - a === 1 && s?.t === 'name' && vars.get(s.s) !== 'LIST' && !vars.has(s.s) ? 'S' : 'DF'; } else if (t.k === 'attr') {
        if (next?.k === 'call') { k = t.name === 'groupby' || t.name === 'resample' || t.name === 'rolling' ? 'GB' : FRAMES.has(t.name) ? 'DF' : REDUCE.has(t.name) ? 'SUMMARY' : null; i++; } else k = /^(?:loc|iloc|at|iat|ix)$/.test(t.name) ? 'LOC' : t.name === 'values' ? 'ARR' : t.name === 'T' ? 'DF' : t.name === 'dtypes' ? 'DTYPES' : /^(?:columns|index|shape|size)$/.test(t.name) ? null : 'S';
      } else k = null;
    } else if (k === 'S' || k === 'SUMMARY') {
      if (t.k === 'attr') { if (next?.k === 'call') { k = SERIES.has(t.name) ? 'S' : t.name === 'to_frame' ? 'DF' : t.name === 'groupby' || t.name === 'resample' ? 'GBS' : null; i++; } else k = /^(?:str|dt|cat)$/.test(t.name) ? 'ACC' : t.name === 'values' ? 'ARR' : null; } else k = null;
    } else if (k === 'ACC') { k = t.k === 'attr' ? 'S' : null; if (next?.k === 'call') i++; } else if (k === 'GB') { if (t.k === 'index') k = 'GBS'; else { k = 'DF'; if (next?.k === 'call') i++; } } else if (k === 'GBS') { k = 'S'; if (next?.k === 'call') i++; } else if (k.startsWith('obj:')) { if (t.k === 'attr' && next?.k === 'call' && /^(?:fit|set_params|partial_fit)$/.test(t.name)) i++; else if (t.k === 'attr' && next?.k === 'call' && /^(?:tri)?contourf?$/.test(t.name)) { k = 'obj:CONTOUR'; i++; } else k = null; } else k = null;
  }
  return k;
}
function made(path) {
  const [p] = plain(moved(path) && !moved(path).to.startsWith('=') ? moved(path).to : path);
  if (/^pandas\.(?:read_\w+|DataFrame|concat|merge|get_dummies|pivot_table|crosstab|melt|json_normalize)$/.test(p) || p === 'seaborn.load_dataset') return 'DF';
  if (/^pandas\.(?:Series|to_datetime|to_numeric|cut|qcut)$/.test(p)) return 'S';
  if (/^pandas\.(?:date_range|bdate_range|period_range|DatetimeIndex)$/.test(p)) return 'DATES';
  if (/train_test_split$/.test(p)) return 'SPLIT';
  if (/^(?:sklearn|keras|imblearn|xgboost|lightgbm|matplotlib|PIL)\./.test(p) && /^\p{Lu}/u.test(last(p))) return 'obj:' + p;
  if (/^matplotlib\.pyplot\.(?:tri)?contourf?$/.test(p)) return 'obj:CONTOUR';
  if (/^matplotlib\.pyplot\.(?:figure|gca|gcf|axes|subplot)$/.test(p)) return p.endsWith('figure') || p.endsWith('gcf') ? 'obj:FIG' : 'obj:AX';
  if (/\.ARIMA$/.test(p)) return 'obj:' + p;
  return /^scipy\.sparse\.\w+_(?:matrix|array)$/.test(p) ? 'SPARSE' : null;
}

/** One pass over the code. Returns the problems it sees, each with the edits that solve it. */
function scan(src, memory = { splits: new Map() }) {
  const A = PY.analyse(src, R.GUESS), { T, is, text } = A, found = [], needs = new Set(), vars = new Map(), gone = new Set();
  const add = (i, o) => { const mine = [...needs]; needs.clear(); found.push({ at: T[i]?.a ?? 0, edits: [], level: 'breaks', ...o, needs: [...(o.needs || []), ...mine], when: o.lib ? since(o.lib, o.v) : '', year: o.lib ? year(o.lib, o.v) : undefined }); };
  const tok = (i, s) => ({ a: T[i].a, b: T[i].b, s }), span = (a, b, s) => ({ a: T[a].a, b: T[b - 1].b, s });
  const val = a => text(a.a, a.b), str = a => (a.b - a.a === 1 && T[a.a].t === 'str' ? PY.unquote(T[a.a].s) : null);
  const drop = (call, a) => { // take one argument out, with its comma
    const from = a.star ? a.a : a.from, after = is(a.b, ','), before = is(from - 1, ',');
    return after ? { a: T[from].a, b: T[a.b + 1] ? T[a.b + 1].a : T[a.b].b, s: '' } : before ? { a: T[from - 1].a, b: T[a.b - 1].b, s: '' } : { a: T[from].a, b: T[a.b - 1].b, s: '' };
  };

  /** How to write a full path in this file, and which import that needs. */
  const say = path => {
    if (path.startsWith('=')) { const s = path.slice(1); if (s.includes('np.')) return s.replace(/np\./, say('numpy') + '.'); return s; }
    const short = { numpy: 'np', pandas: 'pd', 'matplotlib.pyplot': 'plt', seaborn: 'sns' }, group = path.match(/^((?:tensorflow\.)?keras\.ops|scipy\.stats\.norm|scipy\.stats\.chi2)\.(\w+)$/);
    for (const [n, p] of A.names) if (p === path && !gone.has(n)) return n;
    let bestName = null, bestPath = '';
    for (const [n, p] of A.names) if ((A.modules.has(n) || p === parent(path)) && !gone.has(n) && path.startsWith(p + '.') && p.length > bestPath.length && !moved(p)) { bestName = n; bestPath = p; }
    if (bestName && !(group && bestPath.split('.').length < 2) && (bestPath.includes('.') || parent(path) === bestPath || own(short, bestPath))) return bestName + path.slice(bestPath.length);
    if (group) { needs.add(`from ${parent(group[1])} import ${last(group[1])}`); return `${last(group[1])}.${group[2]}`; } // so that ops.sum does not hide Python's own sum
    if (own(short, path)) { needs.add(`import ${path} as ${short[path]}`); return short[path]; }
    if (own(short, parent(path))) { needs.add(`import ${parent(path)} as ${short[parent(path)]}`); return `${short[parent(path)]}.${last(path)}`; }
    if (!parent(path)) { needs.add(`import ${path}`); return path; }
    if (/^(?:io|pickle|time|math|sys|os|ast|string|datetime|inspect)\.\w+$/.test(path) && !/^\p{Lu}|datetime$/u.test(last(path))) { needs.add(`import ${parent(path)}`); return path; }
    if (/^urllib\./.test(path)) { needs.add(`import ${parent(path)}`); return path; }
    needs.add(`from ${parent(path)} import ${last(path)}`); return last(path);
  };

  // TensorFlow 1 code: the official way is to load the old behaviour as a whole
  const tfName = [...A.names].find(([, p]) => p === 'tensorflow')?.[0], tf1 = tfName && A.chains.some(c => c.name === tfName && c.tr[0]?.k === 'attr' && (R.TF1.has(c.tr[0].name) || c.tr[0].name === 'train' && /Optimizer$|^Saver$/.test(c.tr[1]?.name || '')));
  if (tf1) {
    const m = A.imports.find(m => m.items.some(x => x.path === 'tensorflow')), c = A.chains.find(c => c.name === tfName && R.TF1.has(c.tr[0]?.name));
    if (m) add(m.i, { lib: 'TensorFlow', v: 2, say: 'This is TensorFlow 1 code. The new import switches the old way of working back on. For new projects, use Keras.', edits: [{ a: T[m.i].a, b: T[m.end - 1].b, s: [...m.items.filter(x => x.path !== 'tensorflow').map(x => `import ${x.path}${x.as ? ' as ' + x.as : ''}`), `import tensorflow.compat.v1 as ${tfName}`, `${tfName}.disable_v2_behavior()`].join('\n' + indent(m.i)) }] });
    else if (c) add(c.i, { lib: 'TensorFlow', v: 2, say: 'This is TensorFlow 1 code. Import it with import tensorflow.compat.v1 as tf and then write tf.disable_v2_behavior().' });
  }
  function indent(i) { const s = src.lastIndexOf('\n', T[i].a - 1) + 1; return src.slice(s, T[i].a).match(/^[ \t]*/)[0]; }

  // Imports
  for (const m of A.imports) {
    const items = m.items.map(x => ({ ...x, new: moved(x.path), note: own(R.NOTES, plain(x.path)[0]) || own(R.NOTES, plain(m.from || '')[0]) })), changes = [];
    const uses = x => A.chains.some(c => c.name === (x.as || x.name));
    for (const x of items) {
      const p = plain(x.path)[0];
      if (x.note && !uses(x) && m.from !== null) { x.gone = true; x.quiet = true; add(m.i, { ...x.note, say: `${last(p)} is gone, and nothing here uses it, so it was taken out.` }); changes.push(x); x.new = null; continue; }
      if (x.note) { add(m.i, { ...x.note, say: `${last(p)}: ${x.note.say}`, level: 'stuck' }); x.new = null; continue; }
      if (/^sklearn\.metrics\.plot_(confusion_matrix|roc_curve|precision_recall_curve)$|^sklearn\.inspection\.plot_partial_dependence$/.test(p)) { const c = displayOf(p); x.new = { to: c, lib: 'scikit-learn', v: 1.2, why: '' }; changes.push(x); continue; }
      if (p === 'sklearn.decomposition.RandomizedPCA') { x.new = { to: 'sklearn.decomposition.PCA', lib: 'scikit-learn', v: '0.20', why: '' }; changes.push(x); continue; }
      if (/^keras\.utils\.np_utils$|^keras\.utils\.generic_utils$/.test(p)) { x.gone = true; gone.add(x.as || last(p)); changes.push(x); x.lib = 'Keras'; x.v = 2.6; continue; }
      if (/^sklearn\.experimental\.enable_hist_gradient_boosting$/.test(p)) { x.gone = true; add(m.i, { lib: 'scikit-learn', v: '1.10', level: 'warns', say: 'HistGradientBoosting is a normal part of scikit-learn now, so this line can go.' }); changes.push(x); x.quiet = true; continue; }
      if (x.new) changes.push(x);
    }
    if (!changes.length) continue;
    const lines = new Map(), put = (from, t) => { if (!lines.has(from)) lines.set(from, []); if (!lines.get(from).includes(t)) lines.get(from).push(t); };
    for (const x of items) {
      if (x.gone) continue;
      const target = x.new && !x.new.to.startsWith('=') ? x.new.to : x.path;
      if (x.new?.to.startsWith('=')) { gone.add(x.as || x.name); continue; }
      const local = x.as && x.as !== last(target) ? ` as ${x.as}` : '';
      if (m.from === null && x.new && parent(target) && last(target) === (x.as || x.path)) { put(parent(target), last(target)); continue; }
      if (m.from !== null && parent(target)) put(parent(target), last(target) + local); else put(null, (m.from === null ? target : target) + (m.from === null && x.as ? ` as ${x.as}` : local));
      if (x.new && last(target) !== (x.name || last(x.path)) && !x.as) { gone.add(x.name || x.path); if (m.from !== null) A.names.set(last(target), target); }
    }
    const now = [...lines].map(([from, l]) => (from === null ? `import ${l.join(', ')}` : `from ${from} import ${l.join(', ')}`));
    for (const x of changes) if (!x.quiet) { const lib = x.new?.lib || x.lib, v = x.new?.v || x.v, mod = x.new?.module; add(m.i, { lib, v, key: mod ? mod[0] : x.path, say: x.gone ? `${last(x.path)} is gone. Its functions are in keras.utils now.` : x.new.to.startsWith('=') ? `${x.name} is no longer needed. Write ${x.new.to.slice(1)}.` : mod && m.from !== null ? `${mod[0]} is now ${mod[1]}.` : `${last(x.path) === last(x.new.to) ? x.path : last(x.path)} is now ${x.new.to}.${x.new.why ? ' ' + x.new.why : ''}` }); }
    found.at(-1).edits.push({ a: T[m.i].a, b: T[m.end - 1].b, s: now.join('\n' + indent(m.i)) || (alone(m.i, m.end) ? '' : 'pass'), whole: !now.length });
  }
  function alone(a, b) { return (a === 0 || T[a - 1].t === 'nl') && (!T[b] || T[b].t === 'nl'); }
  function displayOf(p) { return { plot_confusion_matrix: 'sklearn.metrics.ConfusionMatrixDisplay', plot_roc_curve: 'sklearn.metrics.RocCurveDisplay', plot_precision_recall_curve: 'sklearn.metrics.PrecisionRecallDisplay', plot_partial_dependence: 'sklearn.inspection.PartialDependenceDisplay' }[last(p)]; }

  // Python 2
  const python2 = T.some((t, i) => t.t === 'name' && t.s === 'print' && A.newLine(i) && T[i + 1] && T[i + 1].t !== 'nl' && !/^[([=.,:]|^\)$/.test(T[i + 1].s) || t.s === 'xrange' || t.s === 'raw_input');
  T.forEach((t, i) => {
    if (t.t === 'name' && (t.s === 'print' || t.s === 'exec') && A.newLine(i) && T[i + 1] && T[i + 1].t !== 'nl' && !/^[([=.,:]|^\)$/.test(T[i + 1].s) || t.t === 'name' && t.s === 'print' && A.newLine(i) && is(i + 1, '(') && A.pair.has(i + 1) && T[A.pair.get(i + 1) + 1] && /^(?:%|,)$/.test(T[A.pair.get(i + 1) + 1].s)) {
      let e = i + 1; while (T[e] && T[e].t !== 'nl' && !is(e, ';')) e++;
      const comma = is(e - 1, ','); if (is(i + 1, '>>')) { let z = i + 2; while (z < e && !is(z, ',')) z = A.pair.get(z) > z ? A.pair.get(z) + 1 : z + 1; add(i, { lib: 'Python', v: 3, key: 'print', say: 'print is a function now, and the file is one of its settings.', edits: [span(i, e, `print(${z + 1 < e ? text(z + 1, e) + ', ' : ''}file=${text(i + 2, z)})`)] }); return; }
      add(i, { lib: 'Python', v: 3, key: t.s, say: `${t.s} is a function now, so it needs brackets.`, edits: [{ a: t.b, b: T[i + 1].a, s: '(' }, comma ? tok(e - 1, ', end=" ")') : { a: T[e - 1].b, b: T[e - 1].b, s: ')' }] });
    }
    if (t.t === 'name' && t.s === 'print' && A.newLine(i) && (!T[i + 1] || T[i + 1].t === 'nl' || is(i + 1, ';')) && python2) add(i, { lib: 'Python', v: 3, key: 'print', say: 'print is a function now, so it needs brackets.', edits: [{ a: t.b, b: t.b, s: '()' }] });
    if (t.t === 'name' && t.s === 'raise' && T[i + 1]?.t === 'name') { let e = i + 1; while (T[e] && T[e].t !== 'nl' && !is(e, ',')) e = A.pair.get(e) > e ? A.pair.get(e) + 1 : e + 1; if (is(e, ',')) { let z = e; while (T[z] && T[z].t !== 'nl' && !is(z, ';')) z++; add(i, { lib: 'Python', v: 3, key: 'raise', say: 'The message goes into brackets now.', edits: [{ a: T[e].a, b: T[e + 1].a, s: '(' }, { a: T[z - 1].b, b: T[z - 1].b, s: ')' }] }); } }
    if (t.t === 'name' && t.s === 'except') { let e = i + 1; while (T[e] && !is(e, ':') && T[e].t !== 'nl') e = A.pair.get(e) > e ? A.pair.get(e) + 1 : e + 1; const c = e - 2; if (is(c, ',') && T[e - 1]?.t === 'name' && c > i + 1) add(i, { lib: 'Python', v: 3, key: 'except', say: 'Write “as” in front of the name of the error.', edits: [{ a: T[c].a, b: T[e - 1].a, s: ' as ' }] }); }
    if (t.s === '<>' && t.t === 'op') add(i, { lib: 'Python', v: 3, key: '<>', say: '<> is written != now.', edits: [tok(i, '!=')] });
  });
  for (const c of A.chains) if (c.name && !A.names.has(c.name)) {
    const b = own({ xrange: 'range', raw_input: 'input', unicode: 'str', unichr: 'chr', basestring: 'str', long: 'int' }, c.name);
    if (b && (c.tr[0]?.k === 'call' || c.name === 'basestring') && !defined(c.name)) add(c.i, { lib: 'Python', v: 3, key: c.name, say: `${c.name} is called ${b} now.`, edits: [tok(c.i, b)] });
    if (c.name === 'reduce' && c.tr[0]?.k === 'call' && !defined('reduce')) add(c.i, { lib: 'Python', v: 3, key: 'reduce', say: 'reduce has to be imported now.', edits: [], needs: ['from functools import reduce'] });
    if (c.name === 'reload' && c.tr[0]?.k === 'call' && !defined('reload')) add(c.i, { lib: 'Python', v: 3, key: 'reload', say: 'reload has to be imported now.', edits: [], needs: ['from importlib import reload'] });
  }
  function defined(n) { return T.some((t, i) => t.s === n && t.t === 'name' && (T[i - 1]?.s === 'def' || T[i - 1]?.s === 'class' || is(i + 1, '=') && A.newLine(i))); }

  // Remember what each variable holds, then look at every chain
  let k = 0;
  const statements = [], labelled = new Set(), decimals = new Map(), views = new Map(); for (let i = 0, s = 0; i <= T.length; i++) if (i === T.length || T[i].t === 'nl' || is(i, ';')) { if (i > s) statements.push([s, i]); s = i + 1; }
  const chainAt = new Map(A.chains.map(c => [c.i, c]));
  let outside = null; // variables of a function stay inside it
  for (const [s, e] of statements) {
    if (T[s].a === 0 || src[T[s].a - 1] === '\n') {
      if (outside) { vars.clear(); outside[0].forEach((v, n) => vars.set(n, v)); labelled.clear(); outside[1].forEach(n => labelled.add(n)); outside = null; }
      if (/^(?:def|class|async)$/.test(T[s].s)) outside = [new Map(vars), new Set(labelled)];
    }
    while (k < A.chains.length && A.chains[k].i < e) look(A.chains[k++], s, e);
    let q = s; const targets = []; while (T[q]?.t === 'name' && (is(q + 1, ',') || is(q + 1, '='))) { targets.push(T[q].s); if (is(q + 1, '=')) { q += 2; break; } q += 2; }
    if (targets.length && is(q - 1, '=')) {
      if (targets.length === 1) { if (T.slice(q, e).some((t, i) => (t.s === '/' || t.s === '*') && t.t === 'op' && inThis(q + i, q)) && /^[\w\s.+\-*/()[\]]+$/.test(text(q, e)) && !/\w\s*\(/.test(text(q, e).replace(/\blen\([^()]*\)/g, 'n'))) decimals.set(targets[0], [q, e]); else decimals.delete(targets[0]);
        const v = chainAt.get(q); if (v && v.end === e && lazy(v, v.tr.length)) views.set(targets[0], [q, e]); else views.delete(targets[0]); }
      const c = chainAt.get(q), whole = c && c.end === e, kind = whole ? kindOf(A, vars, c, c.tr.length) : null;
      if (targets.length === 1) { if (is(q, '[') && A.pair.get(q) === e - 1 && !T.slice(q, e).some(t => t.s === 'for')) vars.set(targets[0], 'LIST'); else if (is(q, '{') && A.pair.get(q) === e - 1 || is(q, 'dict') && is(q + 1, '(')) vars.set(targets[0], 'DICT'); else if (kind && !kind.startsWith('mod:')) { vars.set(targets[0], kind); if (/^pandas\.Series$/.test(pathOf(c) || '') && c.tr.at(-1).args?.some(a => a.kw === 'index' && (is(a.a, '[') && T[a.a + 1]?.t === 'str' || /date_range/.test(val(a)) || vars.get(val(a)) === 'DATES'))) labelled.add(targets[0]); else if (kind !== 'S' || c.name !== targets[0]) labelled.delete(targets[0]); } else if (!whole || kind === null) vars.set(targets[0], whole ? '?' : vars.get(targets[0]) === 'DF' ? 'DF' : '?'); } else if (whole && /train_test_split$/.test(pathOf(c) || '')) { const first = c.tr.at(-1).args?.map(a => { const x = chainAt.get(a.a); return x && x.end === a.b ? kindOf(A, vars, x, x.tr.length) : null; }) || []; targets.forEach((t, i) => vars.set(t, first[i >> 1] || '?')); } else targets.forEach(t => vars.set(t, '?'));
    }
  }
  function pathOf(c, n = c.tr.length) { const j = c.tr.findIndex((t, i) => i >= n || t.k !== 'attr'), end = j < 0 ? c.tr.length : j; if (!c.name || !A.names.has(c.name) || vars.has(c.name)) return null; return [A.names.get(c.name), ...c.tr.slice(0, end).map(t => t.name)].join('.'); }

  function look(c, s, e) {
    if (labelled.has(c.name) && c.tr[0]?.k === 'index' && (c.tr[0].b - c.tr[0].a === 3 && T[c.tr[0].a + 1].t === 'num' || c.tr[0].b - c.tr[0].a === 4 && is(c.tr[0].a + 1, '-'))) add(c.i, { lib: 'pandas', v: 3, key: '[n]', say: 'A number in brackets is a name now, not a position. iloc works with positions.', edits: [{ a: T[c.tr[0].a].a, b: T[c.tr[0].a].a, s: '.iloc' }] });
    const attrs = c.tr.findIndex(t => t.k !== 'attr') < 0 ? c.tr.length : c.tr.findIndex(t => t.k !== 'attr');
    let path = pathOf(c), call = c.tr[attrs]?.k === 'call' ? c.tr[attrs] : null, home = null; const was = path || '';
    if (c.name && !c.tr.length && memory.splits.has(c.name) && !A.names.has(c.name)) {
      if (looped(c.i, c.end)) add(c.i, { lib: 'scikit-learn', v: '0.20', key: 'split', say: `The loop has to call split now, and split gets the data.`, edits: [{ a: T[c.end - 1].b, b: T[c.end - 1].b, s: `.split(${memory.splits.get(c.name)})` }] });
      else if (is(c.i - 1, '(') && T[c.i - 2]?.s === 'len' && is(c.end, ')')) add(c.i, { lib: 'scikit-learn', v: '0.20', key: 'split', say: 'get_n_splits gives the number of parts now.', edits: [span(c.i - 2, c.end + 1, `${c.name}.get_n_splits(${memory.splits.get(c.name).split(',')[0]})`)] });
    }
    if (path) { // names: the longest part of the path that a rule knows
      for (let n = attrs; n >= 0 && !home; n--) {
        const p = [A.names.get(c.name), ...c.tr.slice(0, n).map(t => t.name)].join('.'), q = plain(p)[0];
        if (tf1 && p.startsWith('tensorflow.') && !p.startsWith('tensorflow.keras') && !p.startsWith('tensorflow.contrib') && !p.startsWith('tensorflow.examples')) break;
        const note = own(R.NOTES, q), m = moved(p);
        if (note && (n || !A.imports.some(x => x.items.some(y => y.path === p)))) { if (!A.imports.some(x => x.items.some(y => y.path === p || own(R.NOTES, plain(y.path)[0]) === note))) add(c.i, { ...note, say: `${last(q)}: ${note.say}`, key: q, level: 'stuck' }); return; }
        if (!m) continue;
        if (n === 0 && (m.module || c.name === last(m.to))) { home = m.to; path = m.to + path.slice(p.length); break; }
        const name = say(m.to), end = c.tr[n - 1]?.b ?? c.i + 1;
        if (!(n === 0 && name === c.name)) add(c.i, { lib: m.lib, v: m.v, key: p, say: `${text(c.i, end)} is now ${name}.${m.why ? ' ' + m.why : ''}`, edits: [span(c.i, end, name)], level: m.v === 1.8 && m.lib === 'SciPy' || q === 'numpy.row_stack' ? 'warns' : 'breaks' });
        home = m.to; path = m.to + path.slice(p.length);
      }
      path = plain(path)[0];
      if (call) { settings(c, call, path); if (!splitter(c, call, path, was, s, e)) special(c, call, path, attrs, s, e, was); }
    }
    if (c.tr[0]?.k === 'call' && (c.name === 'range' || c.name === 'xrange')) wholeInputs(c, c.tr[0], '', c.name);
    c.tr.forEach((t, i) => { if (t.k === 'call' && c.tr[i - 1]?.k === 'attr') wholeInputs(c, t, i === attrs && path || '', c.tr[i - 1].name); if (t.k === 'index' && !/^(?:loc|ix|at|r_|c_|s_|mgrid|ogrid)$/.test(c.tr[i - 1]?.name)) index(t); });
    asList(c, path);
    methods(c, s, e);
  }
  /** map, filter, zip and dict.keys() gave lists in Python 2. Now they give something you can go over once. */
  function lazy(c, n) {
    if (c.tr[n - 1]?.k !== 'call') return false;
    if (n === 1) return /^(?:map|filter|zip|range)$/.test(c.name) && !A.names.has(c.name) && !defined(c.name);
    return c.tr[n - 2].k === 'attr' && /^(?:keys|values|items)$/.test(c.tr[n - 2].name) && !c.tr[n - 1].args.length && !/^(?:DF|S|GB|SUMMARY|mod:.*)$/.test(kindOf(A, vars, c, n - 2) || '');
  }
  function asList(c, path) {
    const list = (a, b, quiet) => { const q = T[a]; if (!found.some(f => f.key === 'list' && f.at === q.a)) add(a, { lib: 'Python', v: 3, key: 'list', level: quiet ? 'changes' : 'breaks', say: 'In Python 3 this is no longer a list. list() makes one.', edits: [{ a: q.a, b: q.a, s: 'list(' }, { a: T[b - 1].b, b: T[b - 1].b, s: ')' }] }); };
    const stored = c.name && views.get(c.name), ranged = r => T[r[0]].s === 'range', t = c.tr[0];
    if (stored) {
      const alone_ = !c.tr.length, len = alone_ && is(c.i - 1, '(') && T[c.i - 2]?.s === 'len' && is(c.end, ')');
      if (t?.k === 'attr' && /^(?:sort|append|extend|insert|remove|pop|reverse|index)$/.test(t.name) || !ranged(stored) && (t?.k === 'index' || len && T[stored[0]].s.match(/^(?:map|filter|zip)$/)) || alone_ && (is(c.i - 1, '+') || is(c.end, '+'))) { list(...stored); views.delete(c.name); }
    }
    if (lazy(c, c.tr.length)) { const r = [c.i, c.end], len = is(c.i - 1, '(') && T[c.i - 2]?.s === 'len' && is(c.end, ')'); if (is(c.i - 1, '+') && is(c.i - 2, ']') || is(c.end, '+') && (is(c.end + 1, '[') || T[c.end + 1]?.s === 'range') || len && /^(?:map|filter|zip)$/.test(c.name)) list(...r); }
    if (c.tr[1] && c.tr[0].k === 'call' && c.tr[1].k === 'index' && /^(?:map|filter|zip)$/.test(c.name) && !defined(c.name)) list(c.i, A.pair.get(c.tr[0].a) + 1);
    const call = c.tr.find(q => q.k === 'call'); if (call && /^numpy\.(?:array|asarray|mean|sum|std|median|max|min|vstack|hstack|column_stack|concatenate|var|cumsum|unique|percentile)$/.test(path || '')) { const a = call.args[0], x = a && !a.kw && !a.star && chainAt.get(a.a); if (x && x.end === a.b) { if (lazy(x, x.tr.length) && x.name !== 'range') list(a.a, a.b, true); else if (!x.tr.length && views.has(x.name) && !ranged(views.get(x.name))) { list(...views.get(x.name), true); views.delete(x.name); } } }
  }
  /** x[:n / 2] and x[n / 2] need whole numbers. */
  function index(t) { let from = t.a + 1; const end = t.b - 1, slice = T.slice(from, end).some((q, i) => q.s === ':' && q.t === 'op' && A.holder[from + i] === t.a); for (let i = from; i <= end; i++) if (i === end || (is(i, ':') || is(i, ',')) && A.holder[i] === t.a) { if (slice || i - from > 1 && T.slice(from, i).every(q => /^(?:name|num)$/.test(q.t) && !/^\d*\.\d+$/.test(q.s) || /^[-+*/()]$/.test(q.s))) wholeNumber(from, i); from = i + 1; } }

  function settings(c, call, path) {
    const rules = own(R.KWARGS, path);
    if (rules) for (const a of call.args) {
      const r = a.kw && own(rules, a.kw); if (!r) continue;
      const o = { lib: r.lib, v: r.v, key: `${path}.${a.kw}` }, name = last(path), why = r.why ? ' ' + r.why : '';
      const soft = path.includes('GradientBoosting') && a.kw === 'criterion' || a.kw === 'vert' || r.lib === 'seaborn' && /^(?:ci|shade|bw|scale)$/.test(a.kw) || r.lib === 'XGBoost' || a.kw === 'input_length' || a.kw === 'decay' || path === 'seaborn.pairplot';
      const level = path === 'seaborn.catplot' && a.kw === 'size' || path === 'seaborn.jointplot' && a.kw === 'size' ? 'changes' : soft || path.endsWith('LogisticRegression') && a.kw === 'solver' ? 'warns' : 'breaks';
      if (r.change === null) add(a.from, { ...o, level, say: `${name} no longer takes ${a.kw}.${why}`, edits: [drop(call, a)] });
      else if (typeof r.change === 'string') add(a.from, { ...o, level, say: `${a.kw} is called ${r.change} now.${why}`, edits: [tok(a.from, r.change)] });
      else {
        const given = str(a) ?? val(a); if (!Object.hasOwn(r.change, given)) continue;
        const to = r.change[given];
        if (to === null) add(a.from, { ...o, level, say: `${name} no longer takes ${a.kw}.${why}`, edits: [drop(call, a)] });
        else if (Array.isArray(to)) add(a.from, { ...o, level, say: `Write ${to.join('=')} instead of ${a.kw}=${val(a)}.${why}`, edits: [span(a.from, a.b, to.join('='))] });
        else { const now = to.startsWith('=') ? say(to) : JSON.stringify(to).replace(/"/g, src[T[a.a].a] === '"' ? '"' : "'"); add(a.from, { ...o, level: given === 'friedman_mse' ? 'warns' : level, say: `The value ${val(a)} is now ${now}.${why}`, edits: [span(a.a, a.b, now)] }); }
      }
    }
    const named = own(R.NAMED, path) || own(O.ORDER, path);
    if (named) { const names = named[1].split(' '), free = call.args.filter(a => !a.kw && !a.star); if (free.length > named[0] && free.length <= names.length) add(free[named[0]].a, { lib: named[2] || 'scikit-learn', v: named[3] || 1, key: path + '()', say: `${last(path)} wants ${names.slice(named[0], free.length).join(' and ')} by name now.`, edits: free.slice(named[0]).map((a, i) => ({ a: T[a.a].a, b: T[a.a].a, s: names[named[0] + i] + '=' })) }); }
    if (R.PLOTS.includes(path)) {
      const free = call.args.filter(a => !a.kw && !a.star), has = call.args.some(a => a.kw === 'data');
      if (free.length >= 2 || free.length === 1 && has) add(free[0].a, { lib: 'seaborn', v: 0.12, key: path + '()', say: `${last(path)} wants x and y by name now.`, edits: free.slice(0, 3).map((a, i) => ({ a: T[a.a].a, b: T[a.a].a, s: ['x=', 'y=', 'data='][i] })) });
      else if (free.length === 1 && /boxplot|violinplot|stripplot|swarmplot|countplot|boxenplot/.test(path)) { const x = chainAt.get(free[0].a); if (x && x.end === free[0].b && kindOf(A, vars, x, x.tr.length) === 'S') add(free[0].a, { lib: 'seaborn', v: 0.13, level: 'changes', key: path + '(s)', say: `Without x=, ${last(path)} now draws this the other way round.`, edits: [{ a: T[free[0].a].a, b: T[free[0].a].a, s: 'x=' }] }); }
    }
  }

  /** Is this what a loop goes over: for a, b in X:, [... for a in X], enumerate(X)? */
  function looped(i, end) { return is(i - 1, 'in') && (is(end, ':') || is(end, ']') || is(end, ')') || is(end, 'for') || is(end, 'if') || is(end, ',')) || is(i - 1, '(') && /^(?:enumerate|list|tuple|iter|zip|next)$/.test(T[i - 2]?.s) && (is(end, ')') || is(end, ',')); }

  function splitter(c, call, path, was, s, e) {
    const name = path.match(/^sklearn\.model_selection\.(\w+)$/)?.[1], order = name && own(SPLITTERS, name), given = {}; let i = 0;
    if (!order || !(was.startsWith('sklearn.cross_validation.') || call.args.some(a => /^(?:n_folds|n_iter|n|labels)$/.test(a.kw)))) return;
    for (const a of call.args) if (a.kw) given[a.kw] = val(a); else if (!a.star) given[order.split(' ')[i++]] = val(a);
    const rows = given.n?.match(/^len\(([^()]+)\)$|^(.+)\.shape\[0\]$|^([\w.]+)\.size$/), data = given.n !== undefined ? rows?.[1] || rows?.[2] || rows?.[3] || `range(${given.n})` : given.y !== undefined ? `${given.y}, ${given.y}` : `${given.labels}, groups=${given.labels}`;
    const folds = given.n_folds ?? given.n_iter ?? given.n_splits ?? (/KFold$/.test(name) ? '3' : null), kfold = /KFold$/.test(name), mixed = given.shuffle && given.shuffle !== 'False', now = [];
    if (folds) now.push(`n_splits=${folds}`); if (mixed && kfold) now.push(`shuffle=${given.shuffle}`); for (const k of ['test_size', 'train_size']) if (given[k]) now.push(`${k}=${given[k]}`); if (given.p) now.push(`${name === 'LeavePOut' ? 'p' : 'n_groups'}=${given.p}`); if (given.random_state && (!kfold || mixed)) now.push(`random_state=${given.random_state}`);
    const after = T[call.b - 1].b, loop = looped(c.i, c.end); if (T[s]?.t === 'name' && is(s + 1, '=') && c.i === s + 2 && c.end === e) memory.splits.set(T[s].s, data);
    add(c.i, { lib: 'scikit-learn', v: '0.20', key: 'splitter', say: `${name} no longer takes the data when you create it.${loop ? ' split takes it now.' : ''}`, edits: [{ a: T[call.a].b, b: T[call.b - 1].a, s: now.join(', ') }, ...(loop ? [{ a: after, b: after, s: `.split(${data})` }] : [])] });
    return true;
  }

  /** Is token i part of the sum that starts at token a, and not inside a call or an index? */
  function inThis(i, a) { for (let h = A.holder[i]; h >= a; h = A.holder[h]) { const p = T[h - 1]; if (!is(h, '(') || p && (p.t === 'name' && !PY.KEYWORDS.has(p.s) || /^[)\]]$/.test(p.s)) || is(A.pair.get(h) + 1, '.')) return false; } return true; }
  /** This place needs a whole number. Python 2 made one with /, and old NumPy cut the rest off. */
  function wholeNumber(a, b) {
    if (a >= b) return; if (b - a === 1 && T[a].t === 'name' && decimals.has(T[a].s)) { const [x, y] = decimals.get(T[a].s); decimals.delete(T[a].s); return wholeNumber(x, y); }
    const mine = T.slice(a, b).map((t, i) => (inThis(a + i, a) ? t : null)), divide = mine.flatMap((t, i) => (t?.t === 'op' && t.s === '/' ? [a + i] : [])), decimal = mine.some(t => t?.t === 'num' && /[.eE]/.test(t.s)), times = mine.some(t => t?.t === 'op' && t.s === '*');
    if (mine.some(t => t?.t === 'op' && /^(?:[<>=!]=|<|>|:|=)$/.test(t.s) || t && /^(?:and|or|not|in|if|else|for)$/.test(t.s) && t.t === 'name') || !divide.length && !(decimal && times)) return;
    if (decimal) add(a, { lib: 'NumPy', v: 1.12, key: 'whole', say: 'This place needs a whole number now.', edits: [{ a: T[a].a, b: T[a].a, s: 'int(' }, { a: T[b - 1].b, b: T[b - 1].b, s: ')' }] });
    else add(a, { lib: 'Python', v: 3, key: 'whole', say: '/ gives a decimal number in Python 3. // gives the whole number this place needs.', edits: divide.map(i => tok(i, '//')) });
  }
  /** The pieces of a tuple or list, or the value itself. */
  function pieces(a) { return /^[([]$/.test(T[a.a].s) && A.pair.get(a.a) === a.b - 1 && !(is(a.a, '(') && !T.slice(a.a, a.b).some((t, i) => t.s === ',' && A.holder[a.a + i] === a.a)) ? A.args(a.a, a.b - 1) : [a]; }
  function wholeInputs(c, call, path, name) {
    for (const a of call.args) if (/^n_[a-z]+$/.test(a.kw) && a.b - a.a > 1 && !T.slice(a.a, a.b).some(t => t.t === 'num' && /[.eE]/.test(t.s))) wholeNumber(a.a, a.b);
    const free = call.args.filter(a => !a.kw && !a.star), kw = k => call.args.find(a => a.kw === k), all = l => l.filter(Boolean).forEach(a => pieces(a).forEach(p => wholeNumber(p.a, p.b)));
    if (/^numpy\.(?:zeros|ones|empty|full|eye|identity)$/.test(path)) all([free[0], kw('shape')]);
    else if (/^numpy\.(?:linspace|logspace)$/.test(path)) all([free[2], kw('num')]);
    else if (/^numpy\.random\.(?:normal|uniform|randint|laplace|exponential|poisson|binomial)$/.test(path)) all([free[2], kw('size')]);
    else if (/^numpy\.random\.(?:random_sample|random|choice)$/.test(path)) all([path.endsWith('choice') ? free[1] : free[0], kw('size')]);
    else if (path === 'numpy.reshape') all([free[1]]);
    else if (path === 'matplotlib.pyplot.subplot' || name === 'range' || name === 'xrange' || /^(?:rand|randn|reshape|add_subplot)$/.test(name)) all(free);
  }

  function special(c, call, path, n, s, e, was) {
    const A0 = call.args, free = A0.filter(a => !a.kw && !a.star), kw = k => A0.find(a => a.kw === k), at = c.i, whole = c.tr.length === n + 1, put = (say_, lib, v, edits, more = {}) => add(at, { lib, v, key: path, say: say_, edits, ...more }), callee = [c.i, call.a], close = T[call.b - 1].a;
    const wrap = (a, before, after) => [{ a: T[a.a].a, b: T[a.a].a, s: before }, { a: T[a.b - 1].b, b: T[a.b - 1].b, s: after }];
    switch (path) {
      case 'sklearn.linear_model.LogisticRegression': {
        const p = kw('penalty'), C = kw('C'), mc = kw('multi_class'), kind = p && (str(p) ?? val(p));
        if (p) { const none = kind === 'none' || kind === 'None'; put(none ? 'Without a penalty is written alpha=0 now.' : kind === 'l1' ? 'penalty="l1" is written l1_ratio=1 now.' : `LogisticRegression no longer takes penalty. ${kind === 'l2' ? 'l2 is what it does anyway.' : 'l1_ratio alone decides.'}`, 'scikit-learn', '1.10', [none ? span(p.from, p.b, 'alpha=0') : kind === 'l1' ? span(p.from, p.b, 'l1_ratio=1') : drop(call, p)], { key: 'LogisticRegression.penalty' }); }
        if (C && !(kind === 'none' || kind === 'None')) { const x = Number(val(C)), now = Number.isFinite(x) && x > 0 ? String(+(1 / x).toPrecision(12)) : `1 / (${val(C)})`; put(`C is written alpha now, and alpha is 1 divided by C.`, 'scikit-learn', '1.10', [span(C.from, C.b, `alpha=${now}`)], { level: 'warns', key: 'LogisticRegression.C' }); }
        if (mc) { const ovr = str(mc) === 'ovr'; put(ovr ? 'multi_class is gone. OneVsRestClassifier does the same.' : 'multi_class is gone. It always works this way now.', 'scikit-learn', 1.8, ovr ? [drop(call, mc), { a: T[c.i].a, b: T[c.i].a, s: say('sklearn.multiclass.OneVsRestClassifier') + '(' }, { a: T[call.b - 1].b, b: T[call.b - 1].b, s: ')' }] : [drop(call, mc)], { key: 'LogisticRegression.multi_class' }); } break;
      }
      case 'sklearn.metrics.mean_squared_error': { const q = kw('squared'); if (q) put(val(q) === 'False' ? 'squared=False is a function of its own now: root_mean_squared_error.' : 'squared is gone.', 'scikit-learn', 1.6, val(q) === 'False' ? [span(...callee, say('sklearn.metrics.root_mean_squared_error')), drop(call, q)] : [drop(call, q)]); break; }
      case 'sklearn.metrics.plot_confusion_matrix': case 'sklearn.metrics.plot_roc_curve': case 'sklearn.metrics.plot_precision_recall_curve': case 'sklearn.inspection.plot_partial_dependence': put(`${last(path)} is now ${last(displayOf(path))}.from_estimator.`, 'scikit-learn', 1.2, [span(...callee, say(displayOf(path)) + '.from_estimator')]); break;
      case 'sklearn.decomposition.RandomizedPCA': put('RandomizedPCA is now PCA with svd_solver="randomized".', 'scikit-learn', '0.20', [span(...callee, say('sklearn.decomposition.PCA')), { a: close, b: close, s: `${A0.length ? ', ' : ''}svd_solver='randomized'` }]); break;
      case 'sklearn.preprocessing.OneHotEncoder': { const q = kw('categorical_features'); if (q) put('OneHotEncoder no longer picks columns. A ColumnTransformer does that now.', 'scikit-learn', 0.22, [span(c.i, call.b, `${say('sklearn.compose.ColumnTransformer')}([('onehot', ${text(...callee)}(), ${val(q)})], remainder='passthrough', sparse_threshold=1)`)]); break; }
      case 'sklearn.model_selection.KFold': case 'sklearn.model_selection.StratifiedKFold': case 'sklearn.model_selection.ShuffleSplit': case 'sklearn.model_selection.StratifiedShuffleSplit': {
        const r = kw('random_state'); if (r && !kw('shuffle') && /KFold$/.test(path)) put('random_state does nothing without shuffle=True, and it is an error now.', 'scikit-learn', 0.24, [drop(call, r)]); break;
      }
      case 'sklearn.neural_network.MLPRegressor': if (free.length && (is(free[0].a, '(') || is(free[0].a, '['))) put('The first setting of MLPRegressor is the loss now, so name the layers.', 'scikit-learn', 1.7, [{ a: T[free[0].a].a, b: T[free[0].a].a, s: 'hidden_layer_sizes=' }]); break;
      case 'sklearn.datasets.make_sparse_coded_signal': if (whole && is(s + 1, ',') && is(s + 3, ',') && is(s + 5, '=') && c.i === s + 6) put('The three results are turned the other way round now. .T turns them back.', 'scikit-learn', 1.3, [{ a: T[c.i].a, b: T[c.i].a, s: '(a.T for a in ' }, { a: T[call.b - 1].b, b: T[call.b - 1].b, s: ')' }], { level: 'changes' }); break;
      case 'sklearn.inspection.partial_dependence': if (was.startsWith('sklearn.ensemble.')) put('It is called partial_dependence(model, X, features) now, and it gives a dictionary.', 'scikit-learn', 0.23, [], { level: 'stuck' }); break;
      case 'sklearn.mixture.GaussianMixture': case 'sklearn.mixture.BayesianGaussianMixture': if (/\.(?:GMM|DPGMM|VBGMM)$/.test(was)) { const more = [kw('covariance_type') || free[1] ? '' : "covariance_type='diag'", was.endsWith('VBGMM') ? "weight_concentration_prior_type='dirichlet_distribution'" : ''].filter(Boolean).join(', '); if (more) put(`${last(was)} used other values when you did not say anything. This keeps them.`, 'scikit-learn', '0.20', [{ a: close, b: close, s: (A0.length ? ', ' : '') + more }], { key: 'GMM', level: 'changes' }); } break;
      case 'sklearn.linear_model.SGDClassifier': case 'sklearn.linear_model.SGDRegressor': case 'sklearn.linear_model.Perceptron': if (kw('n_iter') && !kw('tol')) put('tol=None makes it run all rounds, as before.', 'scikit-learn', 0.21, [{ a: close, b: close, s: ', tol=None' }], { key: 'tol' }); break;
      case 'sklearn.calibration.CalibratedClassifierCV': { const q = kw('cv'), m = free[0] || kw('base_estimator') || kw('estimator'); if (q && str(q) === 'prefit' && m) put('cv="prefit" is gone. FrozenEstimator says that the model is already trained.', 'scikit-learn', 1.8, [drop(call, q), ...wrap(m, say('sklearn.frozen.FrozenEstimator') + '(', ')')]); break; }
      case 'matplotlib.cm.register_cmap': { const m = kw('cmap') || free[1], q = kw('name') || free[0]; if (m) put('register_cmap is now colormaps.register.', 'Matplotlib', 3.9, [span(c.i, call.b, `${say('matplotlib')}.colormaps.register(${val(m)}${q ? `, name=${val(q)}` : ''})`)]); break; }
      case 'pandas.DataFrame.from_items': if (free[0]) put('from_items is gone. A dictionary does the same.', 'pandas', 1, [span(c.i, call.b, `${say('pandas.DataFrame')}(dict(${val(free[0])}))`)]); break;
      case 'pandas.set_option': case 'pandas.get_option': case 'pandas.reset_option': option(c, call, path, s, e); break;
      case 'keras.backend.set_image_dim_ordering': { const q = free[0] && str(free[0]); put('set_image_dim_ordering is now set_image_data_format.', 'Keras', 2.6, [span(...callee, say('keras.backend.set_image_data_format')), ...(q ? [span(free[0].a, free[0].b, q === 'th' ? "'channels_first'" : "'channels_last'")] : [])]); break; }
      case 'keras.backend.image_data_format': if (/^(?:==|!=)$/.test(T[c.end]?.s) && T[c.end + 1]?.t === 'str') { const q = PY.unquote(T[c.end + 1].s); if (q === 'th' || q === 'tf') put('The answers are called channels_first and channels_last now.', 'Keras', 2.6, [tok(c.end + 1, q === 'th' ? "'channels_first'" : "'channels_last'")], { key: 'th', level: 'changes' }); } break;
      case 'keras.layers.merge': case 'keras.engine.merge': case 'keras.engine.topology.merge': break;
      case 'numpy.msort': if (free[0]) put('msort is gone. Sort along the first axis instead.', 'NumPy', 2, [span(...callee, say('numpy.sort')), { a: close, b: close, s: ', axis=0' }]); break;
      case 'numpy.asfarray': if (free[0]) put('asfarray is gone.', 'NumPy', 2, [span(...callee, say('numpy.asarray')), ...(kw('dtype') || free[1] ? [] : [{ a: close, b: close, s: ', dtype=float' }])]); break;
      case 'numpy.asscalar': if (free[0]) put('asscalar is now a method: x.item().', 'NumPy', 1.23, [span(c.i, call.b, `${val(free[0])}.item()`)]); break;
      case 'numpy.disp': put('disp is gone. print does the same.', 'NumPy', 2.4, [span(...callee, 'print')]); break;
      case 'numpy.random.random_integers': if (free.length) put('random_integers is now randint, and randint stops one before the top number.', 'NumPy', 1.18, [span(c.i, call.b, `${say('numpy.random.randint')}(${free[1] ? `${val(free[0])}, ${val(free[1])} + 1` : `1, ${val(free[0])} + 1`}${kw('size') ? `, size=${val(kw('size'))}` : free[2] ? `, ${val(free[2])}` : ''})`)], { level: 'warns' }); break;
      case 'numpy.fromstring': if (!kw('sep') && free.length < 4) put('For bytes, fromstring is now frombuffer.', 'NumPy', 2.3, [span(...callee, say('numpy.frombuffer'))]); break;
      case 'numpy.sum': case 'numpy.vstack': case 'numpy.hstack': case 'numpy.concatenate': if (free[0] && T.slice(free[0].a, free[0].b).some((t, i) => t.s === 'for' && A.holder[free[0].a + i] === A.holder[free[0].a]) && !is(free[0].a, '[')) put('NumPy no longer accepts a loop without square brackets here.', 'NumPy', 2.4, wrap(free[0], '[', ']')); else if (free[0] && is(free[0].a, '(') && A.pair.get(free[0].a) === free[0].b - 1 && T.slice(free[0].a, free[0].b).some((t, i) => t.s === 'for' && A.holder[free[0].a + i] === free[0].a)) put('NumPy no longer accepts a loop in round brackets here.', 'NumPy', 2.4, [tok(free[0].a, '['), tok(free[0].b - 1, ']')]); break;
      case 'pandas.concat': { const j = kw('join_axes'); if (j && is(j.a, '[')) put('join_axes is gone. reindex does the same afterwards.', 'pandas', 1, [drop(call, j), { a: T[call.b - 1].b, b: T[call.b - 1].b, s: `.reindex(${text(j.a + 1, j.b - 1)})` }]); break; }
      case 'sklearn.compose.make_column_transformer': { const bad = free.filter(a => is(a.a, '(') && (is(a.a + 1, '[') || T[a.a + 1]?.t === 'str')); if (bad.length) put('The transformer comes first now, then the columns.', 'scikit-learn', 0.22, bad.map(a => { const [x, y] = A.args(a.a, a.b - 1); return y ? span(a.a, a.b, `(${val(y)}, ${val(x)})`) : { a: 0, b: 0, s: '' }; })); break; }
      case 'sklearn.svm.SVC': { const q = kw('probability'); if (q && val(q) === 'False') put('This setting is going away, and False is what it does anyway.', 'scikit-learn', '1.10', [drop(call, q)], { level: 'warns', key: 'SVC.probability' }); if (q && val(q) === 'True') put('This still works, but it stops in scikit-learn 1.11. CalibratedClassifierCV(SVC(), ensemble=False) does the same.', 'scikit-learn', '1.10', [], { level: 'warns', key: 'SVC.probability' }); break; }
      case 'pandas.value_counts': if (free[0]) put('value_counts is only a method now.', 'pandas', 3, [span(c.i, call.b, `${say('pandas.Series')}(${val(free[0])}).value_counts(${A0.slice(1).map(a => text(a.from, a.b)).join(', ')})`)]); break;
      case 'pandas.TimeGrouper': put('TimeGrouper is now Grouper(freq=...).', 'pandas', 0.25, [span(...callee, say('pandas.Grouper')), ...(free[0] ? [{ a: T[free[0].a].a, b: T[free[0].a].a, s: 'freq=' }] : [])]); break;
      case 'pandas.DataFrame.from_csv': put('from_csv is gone. read_csv needs two settings to do the same.', 'pandas', 1, [span(...callee, say('pandas.read_csv')), { a: close, b: close, s: ', index_col=0, parse_dates=True' }]); break;
      case 'pandas.get_dummies': if (!kw('dtype')) put('It now gives True and False. dtype=int brings back 1 and 0.', 'pandas', 2, [{ a: close, b: close, s: ', dtype=int' }], { level: 'changes' }); break;
      case 'pandas.read_csv': case 'pandas.read_table': {
        const b = kw('error_bad_lines'), q = kw('squeeze'), d = kw('date_parser'); if (b) put('error_bad_lines is now on_bad_lines.', 'pandas', 2, [val(b) === 'False' ? span(b.from, b.b, "on_bad_lines='skip'") : drop(call, b)], { key: 'read_csv.bad' });
        if (q) put('squeeze is a method now.', 'pandas', 2, [drop(call, q), ...(val(q) === 'True' ? [{ a: T[call.b - 1].b, b: T[call.b - 1].b, s: ".squeeze('columns')" }] : [])], { key: 'read_csv.squeeze' });
        if (d) put('date_parser is gone. If the dates come out wrong, add date_format="%d/%m/%Y" with your own pattern.', 'pandas', 3, [drop(call, d)], { key: 'read_csv.date_parser' }); break;
      }
      case 'pandas.to_timedelta': case 'pandas.Timedelta': { const u = kw('unit'); if (u && own(R.STEPS, str(u)) && /^[HTSLUN]$/.test(str(u))) put(`The letter for this unit is “${R.STEPS[str(u)]}” now.`, 'pandas', 2.2, [span(u.a, u.b, `'${R.STEPS[str(u)]}'`)], { level: 'warns' }); break; }
      case 'scipy.stats.binom_test': put('binom_test is now binomtest, and the p-value is one of its results.', 'SciPy', 1.12, [span(...callee, say('scipy.stats.binomtest')), { a: T[call.b - 1].b, b: T[call.b - 1].b, s: '.pvalue' }]); break;
      case 'scipy.stats.median_absolute_deviation': put('It is now median_abs_deviation. scale="normal" gives the old numbers.', 'SciPy', 1.7, [span(...callee, say('scipy.stats.median_abs_deviation')), ...(kw('scale') ? [] : [{ a: close, b: close, s: ", scale='normal'" }])]); break;
      case 'scipy.stats.mode': { const t = c.tr[n + 1], u = c.tr[n + 2], zero = x => x?.k === 'index' && x.b - x.a === 3 && T[x.a + 1].s === '0'; if (zero(t) && zero(u) || t?.name === 'mode' && zero(u)) put('mode gives single numbers now, so the second [0] has to go.', 'SciPy', 1.11, [{ a: T[u.a].a, b: T[u.b - 1].b, s: '' }]); break; }
      case 'matplotlib.pyplot.hold': case 'matplotlib.pyplot.ishold': if (whole && s === c.i && e === c.end) put('Plots always hold now, so this line can go.', 'Matplotlib', 3, [{ a: T[c.i].a, b: T[c.end - 1].b, s: '', whole: alone(s, e) }]); break;
      case 'matplotlib.pyplot.gca': if (kw('projection')) put('gca no longer makes a new plot. axes does.', 'Matplotlib', 3.6, [span(...callee, say('matplotlib.pyplot.axes'))]); break;
      case 'matplotlib.pyplot.plot_date': put('plot_date is gone. plot understands dates.', 'Matplotlib', 3.11, [span(...callee, say('matplotlib.pyplot.plot')), ...(free.length === 2 && !kw('fmt') ? [{ a: T[free[1].b - 1].b, b: T[free[1].b - 1].b, s: ", 'o'" }] : [])]); break;
      case 'matplotlib.pyplot.style.use': case 'matplotlib.style.use': { const q = free[0] && str(free[0]); if (q && /^seaborn(?!-v0_8)/.test(q)) put('The seaborn styles got a version in their name.', 'Matplotlib', 3.6, [span(free[0].a, free[0].b, `'${q.replace(/^seaborn/, 'seaborn-v0_8')}'`)]); break; }
      case 'mpl_toolkits.mplot3d.Axes3D': case 'mpl_toolkits.mplot3d.axes3d.Axes3D': { const q = kw('rect') || free[1]; if (free[0] && q) { put('This now makes a plot that stays empty. Let the figure add it.', 'Matplotlib', 3.7, [span(c.i, call.b, `${val(free[0])}.add_axes(${val(q)}, ${A0.filter(a => a !== q && a !== free[0]).map(a => text(a.from, a.b) + ', ').join('')}projection='3d')`)], { level: 'changes' }); break; } }
        if (free[0] && vars.get(T[free[0].a].s) !== 'obj:AX') put('This now makes a plot that stays empty. Let the figure add it.', 'Matplotlib', 3.7, [span(c.i, call.a + 1, `${val(free[0])}.add_subplot(`), ...(A0.length > 1 ? [drop(call, free[0])] : [span(free[0].a, free[0].b, '')]), { a: close, b: close, s: `${A0.length > 1 ? ', ' : ''}projection='3d'` }], { level: 'changes' }); break;
      case 'matplotlib.contour': break;
      case 'seaborn.factorplot': put('factorplot is now catplot. kind="point" gives the old look.', 'seaborn', 0.9, [span(...callee, say('seaborn.catplot')), ...(kw('kind') ? [] : [{ a: close, b: close, s: ", kind='point'" }]), ...(kw('size') ? [tok(kw('size').from, 'height')] : []), ...free.slice(0, 2).map((a, i) => ({ a: T[a.a].a, b: T[a.a].a, s: ['x=', 'y='][i] }))]); break;
      case 'seaborn.distplot': { const q = kw('kde'), h = kw('hist'), noKde = q && val(q) === 'False', noHist = h && val(h) === 'False'; put(`distplot is going away. ${noHist ? 'kdeplot' : 'histplot'} draws the same picture.`, 'seaborn', 0.11, [span(...callee, say(noHist ? 'seaborn.kdeplot' : 'seaborn.histplot')), ...(h ? [drop(call, h)] : []), ...(q && (noKde || noHist) ? [drop(call, q)] : []), ...(noHist || noKde || q ? [] : [{ a: close, b: close, s: ', kde=True' }]), ...(noHist || noKde ? [] : [{ a: close, b: close, s: ", stat='density'" }])], { level: 'warns' }); break; }
      case 'tensorflow.to_float': case 'tensorflow.to_int32': case 'tensorflow.to_int64': if (free[0]) put(`${last(path)} is now cast.`, 'TensorFlow', 2, [span(c.i, call.b, `${say('tensorflow.cast')}(${val(free[0])}, ${say('tensorflow')}.${path.endsWith('float') ? 'float32' : last(path).slice(3)})`)]); break;
      case 'keras.layers.Conv3D': case 'keras.layers.Convolution3D': if (free.length === 4 && free.slice(1).every(a => T[a.a].t === 'num' && a.b - a.a === 1)) put('Write the three sizes in one pair of brackets now.', 'Keras', 2.6, [{ a: T[free[1].a].a, b: T[free[1].a].a, s: '(' }, { a: T[free[3].b - 1].b, b: T[free[3].b - 1].b, s: ')' }], { level: 'changes' }); break;
      case 'keras.layers.SeparableConv2D': case 'keras.layers.Conv2DTranspose': case 'keras.layers.Conv2D': case 'keras.layers.Convolution2D': if (kw('nb_row') && kw('nb_col')) put('The two sizes are one setting now: kernel_size.', 'Keras', 2.6, [span(kw('nb_row').from, kw('nb_row').b, `kernel_size=(${val(kw('nb_row'))}, ${val(kw('nb_col'))})`), drop(call, kw('nb_col'))]); else if (free.length === 3 && T[free[1].a].t === 'num' && T[free[2].a].t === 'num') put('This once meant 3 by 3 pixels. Now the third number is the step size, so the network quietly becomes a different one.', 'Keras', 2.6, [{ a: T[free[1].a].a, b: T[free[1].a].a, s: '(' }, { a: T[free[2].b - 1].b, b: T[free[2].b - 1].b, s: ')' }], { level: 'changes' }); break;
      case 'keras.callbacks.ModelCheckpoint': { const f = kw('filepath') || free[0], q = f && T.slice(f.a, f.b).find(t => t.t === 'str'), w = kw('save_weights_only'), only = w && val(w) === 'True', text_ = q && PY.unquote(q.s); if (q && (only ? !/\.weights\.h5$/.test(text_) : /\.(?:hdf5|hdf)$/.test(text_))) { const i = T.indexOf(q); put(only ? 'Weights must be saved in a file that ends in .weights.h5.' : 'Keras now saves models in files that end in .keras.', 'Keras', 3, [tok(i, q.s.replace(/(?:\.weights)?(?:\.(?:hdf5|h5|hdf|keras))?((?:"|')+)$/, `${only ? '.weights.h5' : '.keras'}$1`))]); } break; }
      case 'nltk.download': { const q = free[0] && str(free[0]), now = own({ punkt: 'punkt_tab', averaged_perceptron_tagger: 'averaged_perceptron_tagger_eng', maxent_ne_chunker: 'maxent_ne_chunker_tab' }, q); if (now) put(`NLTK now looks for ${now}.`, 'NLTK', 3.9, [span(free[0].a, free[0].b, `'${now}'`)]); break; }
      case 'cv2.findContours': { let q = s, names = 0; while (T[q]?.t === 'name' && (is(q + 1, ',') || is(q + 1, '='))) { names++; if (is(q + 1, '=')) break; q += 2; } if (names === 3 && q + 2 === c.i) put('findContours gives two results now, not three.', 'OpenCV', 4, [{ a: T[s].a, b: T[s + 2].a, s: '' }]); break; }
      case 'lightgbm.train': case 'lightgbm.cv': callbacks(c, call, kw('early_stopping_rounds'), kw('verbose_eval')); break;
      case 'xgboost.train': break;
    }
    const m = path.match(/^pandas\.(rolling|expanding|ewm)_?(a|vol|mean|std|var|sum|min|max|median|count|corr|cov|skew|kurt|quantile|apply)$/);
    if (m) {
      const how = { a: 'mean', vol: 'std' }[m[2]] || m[2], two = /corr|cov/.test(how), x = kw('arg') || kw('arg1') || free[0], left = free.filter(a => a !== x), y = two ? kw('arg2') || left.shift() : null, w = m[1] === 'rolling' ? kw('window') || left.shift() : null, extra = /quantile|apply/.test(how) ? kw('func') || kw('quantile') || left.shift() : null, rest = A0.filter(a => a.kw && ![x, y, w, extra].includes(a) && !(a.kw === 'freq' || a.kw === 'how'));
      if (x && (w || m[1] !== 'rolling')) put(`${last(path)} is now a method.`, 'pandas', 0.23, [span(c.i, call.b, `${val(x)}.${m[1]}(${[w && val(w), ...left.map((a, q) => (q === 0 && m[1] === 'ewm' ? 'com=' : q === 0 ? 'min_periods=' : '') + val(a)), ...rest.map(a => text(a.from, a.b))].filter(Boolean).join(', ')}).${how}(${[y && val(y), extra && val(extra)].filter(Boolean).join(', ')})`)]);
    }
    if (/^pandas\.(?:date_range|bdate_range|period_range|Grouper)$/.test(path)) stepLetter(kw('freq'), /period/.test(path));
    if (/^matplotlib\.pyplot\.|^seaborn\.|^matplotlib\.cm/.test(path)) { const q = kw('cmap'), v = q && str(q), now = v === 'spectral' ? 'nipy_spectral' : v?.match(/^Vega(\d+)$/) ? 'tab' + v.slice(4) : null; if (now) put(`The colours “${v}” are called “${now}” now.`, 'Matplotlib', 2.2, [span(q.a, q.b, `'${now}'`)], { key: 'cmap' }); }
  }

  /** Names of display options. Short names such as max_rows now fit more than one option. */
  function option(c, call, path, s, e) {
    const NEW = { precision: 'display.precision', max_rows: 'display.max_rows', max_columns: 'display.max_columns', width: 'display.width', line_width: 'display.width', 'display.line_width': 'display.width' }, args = call.args.filter(a => !a.kw);
    args.forEach((a, i) => {
      const q = str(a); if (q === null || i % 2 && path.endsWith('set_option')) return; const now = own(NEW, q);
      if (now) add(a.a, { lib: 'pandas', v: q.includes('line_width') ? 0.25 : 2, key: 'option ' + q, say: q.includes('line_width') ? 'This option is called display.width now.' : `“${q}” fits more than one option now. Write the whole name.`, edits: [span(a.a, a.b, `'${now}'`)] });
      if (/colwidth$/.test(q) && args[i + 1] && val(args[i + 1]) === '-1') add(a.a, { lib: 'pandas', v: 2, key: 'option -1', say: '“No limit” is written None now.', edits: [span(args[i + 1].a, args[i + 1].b, 'None')] });
      if (/^(?:display\.)?(?:height|mpl_style)$|use_inf_as/.test(q) && s === c.i && e === c.end) add(a.a, { lib: 'pandas', v: q.includes('inf') ? 3 : 0.25, key: 'option ' + q, say: /mpl_style/.test(q) ? 'This option is gone. A plot style gives a similar look.' : q.includes('inf') ? 'This option is gone. Use df.replace([np.inf, -np.inf], np.nan) instead.' : 'This option is gone, and nothing needs it.', edits: q.includes('inf') ? [] : [{ a: T[c.i].a, b: T[c.end - 1].b, s: /mpl_style/.test(q) ? `${say('matplotlib.pyplot')}.style.use('ggplot')` : '', whole: !/mpl_style/.test(q) && alone(s, e) }], level: q.includes('inf') ? 'stuck' : 'breaks' });
    });
  }
  function callbacks(c, call, stop, show) {
    if (!stop && !show) return;
    const L = say('lightgbm'), list = [stop && val(stop) !== 'None' ? `${L}.early_stopping(${val(stop)})` : '', show && val(show) !== 'False' && val(show) !== '0' && val(show) !== 'None' ? `${L}.log_evaluation(${val(show) === 'True' ? 1 : val(show)})` : ''].filter(Boolean), given = [stop, show].filter(Boolean);
    const now = list.length ? `callbacks=[${list.join(', ')}]` : null;
    add(c.i, { lib: 'LightGBM', v: 4, key: 'lightgbm.callbacks', say: 'Early stopping and progress messages are callbacks now.', edits: now ? [span(given[0].from, given[0].b, now), ...given.slice(1).map(a => drop(call, a))] : given.map(a => drop(call, a)) });
  }
  function stepLetter(a, period) {
    const q = a && str(a), m = q && q.match(/^(\d*)([A-Z]{1,3})(-[A-Z]{3})?$/), now = m && own(R.STEPS, m[2]); if (!now || period && m[2] !== 'A') return;
    const n = period ? 'Y' : now; add(a.a, { lib: 'pandas', v: 3, key: 'freq', say: `The letter for this time step is “${n}” now.`, edits: [span(a.a, a.b, `'${m[1]}${n}${m[3] || ''}'`)] });
  }

  function methods(c, s, e) {
    for (let i = 0; i < c.tr.length; i++) {
      const t = c.tr[i]; if (t.k !== 'attr') continue;
      const call = c.tr[i + 1]?.k === 'call' ? c.tr[i + 1] : null, kind = kindOf(A, vars, c, i), obj = kind?.startsWith('obj:') ? kind.slice(4) : null, base = text(c.i, t.a), free = call ? call.args.filter(a => !a.kw && !a.star) : [], kw = k => call?.args.find(a => a.kw === k), close = call && T[call.b - 1].a, after = call && T[call.b - 1].b;
      if (kind?.startsWith('mod:') && !/^mod:(?:pandas\.DataFrame|numpy\.random)$/.test(kind)) continue;
      const put = (say_, lib, v, edits, more = {}) => add(t.a + 1, { lib, v, key: '.' + t.name, say: say_, edits, ...more }), rename = to => tok(t.a + 1, to), table = kind === 'DF' || kind === 'S' || kind === 'SUMMARY';
      const mine = c.name === 'self' && i === 0, m = call && !mine && own(R.METHODS, t.name), at = !mine && own(R.ATTRIBUTES, t.name); // self.x is the script's own
      if (m) { put(`${t.name} is called ${m[0]} now.${m[3] ? ' ' + m[3] : ''}`, m[1], m[2], [rename(m[0])]); if (/generator/.test(t.name)) for (const k of ['workers', 'use_multiprocessing', 'max_queue_size', 'max_q_size', 'pickle_safe', 'nb_worker']) if (kw(k)) found.at(-1).edits.push(drop(call, kw(k))); } else if (at && !call) { if (t.name === 'n_features_' ? !/\bRFE(?:CV)?\b/.test(src) : t.name !== 'sigma_' || /GaussianNB/.test(src) && !/BayesianRidge|ARDRegression/.test(src)) put(`${t.name} is called ${at[0]} now.`, at[1], at[2], [rename(at[0])]); }
      if (t.name === 'has_key' && free.length === 1) put('has_key is gone. Use “in”.', 'Python', 3, [{ a: T[c.i].a, b: after, s: `(${val(free[0])} in ${base})` }]);
      if (call && /^(?:keys|values|items)$/.test(t.name) && !call.args.length && c.tr[i + 2]?.k === 'index' && !table) put(`${t.name}() is no longer a list, so you cannot pick from it directly.`, 'Python', 3, [{ a: T[c.i].a, b: T[c.i].a, s: 'list(' }, { a: after, b: after, s: ')' }]);

      if (t.name === 'set_params' && call && obj) settings(c, call, obj);
      if (t.name === 'n_folds' && !call && memory.splits.has(c.name)) put('n_folds is called n_splits now.', 'scikit-learn', '0.20', [rename('n_splits')]);
      if (t.name === '_get_covars' && call) put('_get_covars() is now covariances_.', 'scikit-learn', '0.20', [{ a: T[t.a + 1].a, b: after, s: 'covariances_' }]);
      if (t.name === 'score_samples' && call && (/Mixture$/.test(obj || '') || /\bGMM\(/.test(src))) {
        if (c.tr[i + 2]?.k === 'index' && text(c.tr[i + 2].a, c.tr[i + 2].b) === '[0]') put('score_samples gives only the scores now, so the [0] has to go.', 'scikit-learn', '0.20', [span(c.tr[i + 2].a, c.tr[i + 2].b, '')], { level: 'changes' });
        else if (is(s + 1, ',') && is(s + 3, '=') && c.i === s + 4 && c.end === e) put('score_samples gives only the scores now. predict_proba gives the other part.', 'scikit-learn', '0.20', [{ a: after, b: after, s: `, ${base}.predict_proba(${text(call.a + 1, call.b - 1)})` }]);
      }
      if (t.name === 'collections' && obj === 'CONTOUR' && !call) {
        let h = A.holder[c.i]; while (h > 0 && T[h - 1].s !== 'legend') h = A.holder[h];
        if (looped(c.i, t.b)) put('A contour plot is one object now, not a list of lines.', 'Matplotlib', '3.10', [span(c.i, t.b, `[${base}]`)]);
        else if (h > 0 && c.tr[i + 1]?.k === 'index') put('legend_elements() gives the lines for a legend now.', 'Matplotlib', '3.10', [rename('legend_elements()[0]')]);
        else put('A contour plot is one object now. Its set_ functions change all lines at once, and legend_elements() gives the lines for a legend.', 'Matplotlib', '3.10', [], { level: 'stuck' });
      }

      // pandas
      const named = call && own(O.ORDERED, t.name); if (named && (table || !/^(?:groupby|fillna|dropna|to_json|to_sql)$/.test(t.name)) && free.length > named[0] && free.length <= named[1].length) put(`${t.name} wants ${named[1].slice(named[0], free.length).join(' and ')} by name now.`, 'pandas', 2, free.slice(named[0]).map((a, q) => ({ a: T[a.a].a, b: T[a.a].a, s: named[1][named[0] + q] + '=' })), { key: t.name + '()' });
      if (t.name === 'sortlevel' && call && table) put('sortlevel is called sort_index now.', 'pandas', 0.25, [rename('sort_index'), ...(free[0] ? [{ a: T[free[0].a].a, b: T[free[0].a].a, s: 'level=' }] : [])]);
      if (/^clip_(?:lower|upper)$/.test(t.name) && free[0]) put(`${t.name} is part of clip now.`, 'pandas', 1, [rename('clip'), { a: T[free[0].a].a, b: T[free[0].a].a, s: t.name.slice(5) + '=' }], { key: 'clip' });
      if (/^(?:irow|icol|iget|iget_value)$/.test(t.name) && free[0] && (table || t.name !== 'iget')) put(`${t.name} is now iloc.`, 'pandas', 0.25, [{ a: T[t.a + 1].a, b: after, s: `iloc[${t.name === 'icol' ? ':, ' : ''}${free.map(val).join(', ')}]` }]);
      if (t.name === 'get_dtype_counts' && call) put('get_dtype_counts is gone. This counts the same.', 'pandas', 1, [{ a: T[t.a + 1].a, b: after, s: 'dtypes.value_counts()' }]);
      if (t.name === 'valid' && call && kind === 'S') put('valid is called dropna now.', 'pandas', 1, [rename('dropna')]);
      if (t.name === 'ravel' && call && kind === 'S') put('A column has no ravel any more.', 'pandas', 3, [rename('to_numpy')]);
      if (t.name === 'tshift' && call) put('tshift is part of shift now.', 'pandas', 2, [rename('shift'), ...(kw('freq') || free[1] ? [] : [{ a: close, b: close, s: `${call.args.length ? ', ' : ''}freq='infer'` }])]);
      if (t.name === 'sort_index' && kw('by')) put('To sort by a column, use sort_values.', 'pandas', 0.23, [rename('sort_values')]);
      if (/^(?:drop_duplicates|duplicated)$/.test(t.name)) { if (kw('take_last')) put('take_last is written keep now.', 'pandas', 0.23, [span(kw('take_last').from, kw('take_last').b, val(kw('take_last')) === 'True' ? "keep='last'" : "keep='first'")], { key: 'take_last' }); if (kw('cols')) put('cols is called subset now.', 'pandas', 0.23, [tok(kw('cols').from, 'subset')], { key: 'cols' }); }
      if (t.name === 'to_excel' && kw('encoding')) put('to_excel no longer takes encoding, and does not need it.', 'pandas', 2, [drop(call, kw('encoding'))]);
      if (t.name === 'to_sql' && kw('flavor')) put('to_sql no longer takes flavor.', 'pandas', 0.23, [drop(call, kw('flavor'))]);
      if (t.name === 'info' && kw('null_counts')) put('null_counts is called show_counts now.', 'pandas', 2, [tok(kw('null_counts').from, 'show_counts')]);
      if (t.name === 'astype' && kw('raise_on_error')) put('raise_on_error is written errors now.', 'pandas', 0.25, [span(kw('raise_on_error').from, kw('raise_on_error').b, val(kw('raise_on_error')) === 'False' ? "errors='ignore'" : "errors='raise'")]);
      if (t.name === 'groupby' && kw('squeeze')) put('groupby no longer takes squeeze.', 'pandas', 2, [drop(call, kw('squeeze'))]);
      if (REDUCE.has(t.name) && call && kw('level') && (kind === 'DF' || kind === 'S')) { const rest = call.args.filter(a => a.kw !== 'level' && !(a.kw === 'axis' && val(a) === '0')).map(a => text(a.from, a.b)).join(', '); put(`${t.name} no longer takes level. groupby does that.`, 'pandas', 2, [{ a: T[t.a + 1].a, b: after, s: `groupby(level=${val(kw('level'))}).${t.name}(${rest})` }]); }
      if (t.name === 'replace' && call && kind === 'ACC' && c.tr[i - 1]?.name === 'str' && free[0] && !kw('regex') && T[free[0].a].t === 'str') { const q = str(free[0]); if (q && q.length > 1 && /[\\^$.|?*+()[\]{}]/.test(q)) put('Patterns only work with regex=True now. Without it, this quietly replaces nothing.', 'pandas', 2, [{ a: close, b: close, s: ', regex=True' }], { level: 'changes', key: 'regex' }); }
      if (t.name === 'sort' && call && kind === 'S' && s === c.i && e === c.end) put('sort is called sort_values now, and it gives the sorted column back.', 'pandas', 0.23, [{ a: T[c.i].a, b: T[c.i].a, s: `${base} = ` }, rename('sort_values'), ...(kw('inplace') ? [drop(call, kw('inplace'))] : [])]);
      if (t.name === 'loss_' && call && /GradientBoosting/.test(src)) put('loss_ is gone. For classification, log_loss(y, model.staged_predict_proba(X)) gives the same curve.', 'scikit-learn', 1.3, [], { level: 'stuck' });
      if (t.name === 'covariances_' && !call && /QuadraticDiscriminantAnalysis|\bQDA\b/.test(src) && !/Mixture|GMM/.test(src)) put('covariances_ is called covariance_ now.', 'scikit-learn', 0.21, [rename('covariance_')]);
      if (t.name === 'cv_alphas_' && /Graph(?:ical)?LassoCV/.test(src) && !/LassoLarsCV/.test(src)) put('cv_alphas_ is part of cv_results_ now.', 'scikit-learn', 1.2, [rename("cv_results_['alphas']")]);
      if (t.name === 'reset_states' && call && s === c.i && e === c.end && /keras/.test(src)) put('A model has no reset_states any more. Its layers have.', 'Keras', 3, [{ a: T[c.i].a, b: after, s: `for layer in ${base}.layers:\n${indent(c.i)}    if hasattr(layer, 'reset_state'):\n${indent(c.i)}        layer.reset_state()` }]);
      if (t.name === 'to_yaml' && call && /keras/.test(src)) put('to_yaml is gone. Use to_json.', 'Keras', 3, [rename('to_json')]);
      if (t.name === 'ix' && c.tr[i + 1]?.k === 'index') { const x = c.tr[i + 1], inside = T.slice(x.a + 1, x.b - 1), words = inside.some(q => q.t === 'str' || q.s === '==' || q.s === '>' || q.s === '<'), numbers = inside.some(q => q.t === 'num'); put(words && numbers && !inside.some(q => q.s === '==' || q.s === '>' || q.s === '<') ? 'ix is gone. Use loc for names and iloc for positions.' : `ix is gone. ${words ? 'loc works with names.' : 'iloc works with positions.'}`, 'pandas', 1, [rename(words ? 'loc' : 'iloc')]); }
      if (t.name === 'append' && call && free.length === 1 && (kind === 'DF' || kind === 'S' || T[s]?.s === c.name && is(s + 1, '=') && c.i === s + 2 || kw('ignore_index'))) { const a = free[0], one = is(a.a, '{') || vars.get(val(a)) === 'DICT' ? `${say('pandas.DataFrame')}([${val(a)}])` : vars.get(val(a)) === 'S' && kind === 'DF' ? `${val(a)}.to_frame().T` : val(a), list = is(a.a, '[') ? `[${base}, *${val(a)}]` : `[${base}, ${one}]`; put(`append is gone. concat joins tables.${T[a.a].t === 'name' && a.b - a.a === 1 && !['DF', 'S', 'DICT'].includes(vars.get(val(a))) ? ` If ${val(a)} is a dictionary, write pd.DataFrame([${val(a)}]) in the list.` : ''}`, 'pandas', 2, [{ a: T[c.i].a, b: after, s: `${say('pandas.concat')}(${list}${call.args.filter(x => x.kw).map(x => ', ' + text(x.from, x.b)).join('')})` }]); }
      if (t.name === 'sort' && call && kind === 'DF') put('sort is called sort_values now.', 'pandas', 0.23, [rename(call.args.length ? 'sort_values' : 'sort_index'), ...(kw('columns') ? [tok(kw('columns').from, 'by')] : [])]);
      if (t.name === 'order' && call && (kind === 'S' || kind === 'SUMMARY')) put('order is called sort_values now.', 'pandas', 0.23, [rename('sort_values')]);
      if (t.name === 'mad' && call && table) put('mad is gone. This is the same sum written out.', 'pandas', 2, [{ a: T[c.i].a, b: after, s: `(${base} - ${base}.mean()).abs().mean()` }]);
      if (/^(?:get_value|set_value)$/.test(t.name) && call && free.length >= 2) put(`${t.name} is now at.`, 'pandas', 1, [{ a: T[t.a].a, b: after, s: `.at[${val(free[0])}, ${val(free[1])}]${t.name === 'set_value' && free[2] ? ` = ${val(free[2])}` : ''}` }]);
      if (t.name === 'fillna' && kw('method')) { const how = str(kw('method')), to = /^(?:ffill|pad)$/.test(how) ? 'ffill' : 'bfill'; put(`fillna(method=...) is now ${to}().`, 'pandas', 3, [rename(to), drop(call, kw('method'))]); }
      if (t.name === 'drop' && call && free.length === 2 && /^[01]$/.test(val(free[1])) && kind !== 'LIST') put('drop wants axis by name now.', 'pandas', 2, [{ a: T[free[1].a].a, b: T[free[1].a].a, s: 'axis=' }]);
      if (t.name === 'pivot' && kind === 'DF' && free.length) put('pivot wants its settings by name now.', 'pandas', 2, free.slice(0, 3).map((a, q) => ({ a: T[a.a].a, b: T[a.a].a, s: ['index=', 'columns=', 'values='][q] })));
      if (/^(?:corr|cov|mean|median|std|var|skew|quantile|sem|kurt)$/.test(t.name) && call && (kind === 'DF' || kind === 'GB') && !kw('numeric_only') && !kw('axis') && !(kind === 'DF' && picked(c, i))) put(`${t.name} now stops with an error if a column holds text. numeric_only=True skips those columns, as before.`, 'pandas', 2, [{ a: close, b: close, s: `${call.args.length ? ', ' : ''}numeric_only=True` }], { level: 'may' });
      if (t.name === 'resample' && free[0] || t.name === 'asfreq' && free[0] && table) { stepLetter(free[0]); const h = t.name === 'resample' && kw('how'); if (h) put('how= is a method now.', 'pandas', 1, [drop(call, h), { a: after, b: after, s: `.${str(h) || last(val(h))}()` }]); }
      if (t.name === 'to_period' && free[0]) stepLetter(free[0], true);
      if (t.name === 'to_csv' && kw('line_terminator')) put('line_terminator is written lineterminator now.', 'pandas', 2, [tok(kw('line_terminator').from, 'lineterminator')]);
      if (t.name === 'reshape' && call && kind === 'S') put('A column has no reshape any more. Its values do.', 'pandas', 1, [{ a: T[t.a].a, b: T[t.a].a, s: '.values' }]);
      if (t.name === 'nonzero' && call && kind === 'S') put('nonzero works on the plain values now.', 'pandas', 1, [{ a: T[t.a].a, b: T[t.a].a, s: '.to_numpy()' }]);
      if (t.name === 'week' && !call && (kind === 'ACC' || c.tr[i - 1]?.name === 'index')) put('week is now part of isocalendar().', 'pandas', 2, [rename('isocalendar().week')]);
      if (t.name === 'ptp' && call) put('ptp is a function now.', 'NumPy', 2, [{ a: T[c.i].a, b: after, s: `${say('numpy.ptp')}(${base}${call.args.length ? ', ' + call.args.map(a => text(a.from, a.b)).join(', ') : ''})` }]);
      if (t.name === 'itemset' && free.length >= 2) put('itemset is gone. Set the value directly.', 'NumPy', 2, [{ a: T[t.a].a, b: after, s: `[${free.slice(0, -1).map(val).join(', ')}] = ${val(free.at(-1))}` }]);
      if (t.name === 'set_axis' && kw('inplace')) put('set_axis no longer takes inplace.', 'pandas', 2, [drop(call, kw('inplace'))]);
      if (REDUCE.has(t.name) && call && kind === 'DF' && c.tr[i + 2]?.k === 'index') { const x = c.tr[i + 2]; if (x.b - x.a === 3 && T[x.a + 1].t === 'num' || x.b - x.a === 4 && is(x.a + 1, '-')) put('A number in brackets is a name now, not a position. iloc works with positions.', 'pandas', 3, [{ a: T[x.a].a, b: T[x.a].a, s: '.iloc' }], { key: '[n]' }); }
      if (call && kw('inplace') && val(kw('inplace')) === 'True' && s === c.i && e === c.end && i + 2 === c.tr.length && (column(c, i) || c.tr[i - 1]?.k === 'index' && /^(?:fillna|replace|ffill|bfill|clip|interpolate|mask|where)$/.test(t.name))) put('This no longer changes the table. Put the result back into the column.', 'pandas', 3, [{ a: T[c.i].a, b: T[c.i].a, s: `${base} = ` }, drop(call, kw('inplace'))], { level: 'changes', key: 'inplace' });
      if (t.name === 'select_dtypes' && call) { const a = kw('include') || free[0]; if (a && T.slice(a.a, a.b).some(q => q.t === 'str' && PY.unquote(q.s) === 'object' || q.s === 'object') && !T.slice(a.a, a.b).some(q => PY.unquote(q.s) === 'str')) put('Text columns have a type of their own now, called str.', 'pandas', 3, [is(a.a, '[') ? { a: T[a.b - 1].a, b: T[a.b - 1].a, s: ", 'str'" } : span(a.a, a.b, "['object', 'str']")], { level: 'warns' }); }
      if ((t.name === 'dtype' || t.name === 'dtypes') && !call && i === c.tr.length - 1 && is(c.end, '==')) { const q = T[c.end + 1], v = q && (q.t === 'str' ? PY.unquote(q.s) : q.s), end = c.end + 2; if (/^(?:object|O)$/.test(v) && !is(end, '.') && [...A.names.values()].some(p => /^pandas\b/.test(p))) put('Text columns are no longer “object”, so this quietly finds nothing. Look for both.', 'pandas', 3, [{ a: T[c.end - 1].b, b: T[end - 1].b, s: t.name === 'dtype' ? " in ('object', 'str')" : ".astype(str).isin(['object', 'str'])" }], { level: 'changes' }); }

      if (/^(?:agg|aggregate)$/.test(t.name) && kind === 'GBS' && free.length === 1 && is(free[0].a, '{')) { const z = A.args(free[0].a, free[0].b - 1).map(a => { const q = a.a; return T[q].t === 'str' && is(q + 1, ':') && /^[A-Za-z_]\w*$/.test(PY.unquote(T[q].s)) ? `${PY.unquote(T[q].s)}=${text(q + 2, a.b)}` : null; }); if (z.length && z.every(Boolean)) put('New names are given like settings now.', 'pandas', 1, [span(free[0].a, free[0].b, z.join(', '))]); }
      if (t.name === 'value_counts' && call && c.tr[i + 2]?.k === 'index' && c.tr[i + 2].b - c.tr[i + 2].a === 3 && T[c.tr[i + 2].a + 1].t === 'num') put('If the values are words, [0] no longer means the first one. Write .iloc[0] for that.', 'pandas', 3, [], { level: 'may' });
      if (/^(?:first|last)$/.test(t.name) && free.length === 1 && str(free[0]) !== null && table) put(`${t.name}('3D') is gone. Pick the rows with loc and a date.`, 'pandas', 3, [], { level: 'stuck' });
      if (t.name === 'lookup' && kind === 'DF' && call) put('lookup is gone. Use melt, or to_numpy() with row and column numbers.', 'pandas', 2, [], { level: 'stuck' });
      if (t.name === 'A' && !call && kind === 'SPARSE') put('A is written toarray() now.', 'SciPy', 1.14, [rename('toarray()')]);

      // scikit-learn, Keras, boosting
      if (/^(?:output_shape|input_shape)$/.test(t.name) && !call && (obj?.startsWith('keras.layers') || /\.layers\[[^\]]*\]$/.test(base))) put(`${t.name} is now ${t.name.replace('_', '.')}.`, 'Keras', 3, [rename(t.name.replace('_', '.'))]);
      if (t.name === 'grid_scores_') {
        const x = T[c.i - 2]?.s, list = is(c.i - 1, 'in') && T[c.i - 3]?.s === 'for' && T[c.i - 8]?.s === '[' && T[c.i - 7]?.s === x && is(c.i - 6, '[') && is(c.i - 5, '1') && is(c.i - 4, ']') && is(c.end, ']'), say_ = 'grid_scores_ is now cv_results_, a dictionary.';
        if (/RFECV$/.test(obj || '') || !obj && /\bRFECV\b/.test(src) && !/SearchCV/.test(src)) put(say_, 'scikit-learn', 1.2, [rename("cv_results_['mean_test_score']")]);
        else if (list) put(say_, 'scikit-learn', '0.20', [span(c.i - 8, c.end + 1, `list(${base}.cv_results_['mean_test_score'])`)]);
        else if (is(c.i - 1, '(') && T[c.i - 2]?.s === 'len') put(say_, 'scikit-learn', '0.20', [rename("cv_results_['params']")]);
        else if (looped(c.i, c.end)) put(`${say_} This puts the settings, the mean score and the single scores together again.`, 'scikit-learn', '0.20', [span(c.i, t.b, `zip(${base}.cv_results_['params'], ${base}.cv_results_['mean_test_score'], ${say('numpy.transpose')}([${base}.cv_results_[f'split{i}_test_score'] for i in range(${base}.n_splits_)]))`)]);
        else put(`${say_} pd.DataFrame(${base}.cv_results_) shows it as a table.`, 'scikit-learn', '0.20', [rename('cv_results_')], { level: is(c.i - 1, '(') && T[c.i - 2]?.s === 'print' ? 'breaks' : 'stuck' });
      }
      if (t.name === 'predict_classes' && free[0]) { const one = /activation\s*=\s*['"]sigmoid['"]|Activation\(\s*['"]sigmoid/.test(src) && !/['"]softmax['"]/.test(src); put('predict_classes is gone. Pick the most likely class yourself.', 'Keras', 2.6, [{ a: T[c.i].a, b: after, s: one ? `(${base}.predict(${text(call.a + 1, call.b - 1)}) > 0.5).astype('int32')` : `${say('numpy.argmax')}(${base}.predict(${text(call.a + 1, call.b - 1)}), axis=-1)` }]); }
      if (t.name === 'predict_proba' && obj && /^keras\./.test(obj)) put('predict already gives the probabilities.', 'Keras', 2.6, [rename('predict')]);
      if (/^(?:fit|fit_generator)$/.test(t.name) && kw('nb_epoch')) put('nb_epoch is called epochs now.', 'Keras', 2.6, [tok(kw('nb_epoch').from, 'epochs')], { key: 'nb_epoch' });
      if (t.name === 'fit' && obj?.startsWith('keras.')) for (const q of ['workers', 'use_multiprocessing', 'max_queue_size']) if (kw(q)) put(`fit no longer takes ${q}.`, 'Keras', 3, [drop(call, kw(q))], { key: q });
      if (/^(?:save_weights|load_weights)$/.test(t.name) && free[0] && /\.(?:h5|hdf5)$/.test(str(free[0]) || '') && !/\.weights\.h5$/.test(str(free[0])) && (t.name === 'save_weights' || src.includes('save_weights'))) put('Weights must be saved in a file that ends in .weights.h5.', 'Keras', 3, [span(free[0].a, free[0].b, T[free[0].a].s.replace(/\.(?:h5|hdf5)(['"]+)$/, '.weights.h5$1'))]);
      if (t.name === 'history' && c.tr[i + 1]?.k === 'index' && !/metrics\s*=\s*\[\s*['"]acc['"]/.test(src)) { const x = c.tr[i + 1], q = x.b - x.a === 3 && T[x.a + 1].t === 'str' && PY.unquote(T[x.a + 1].s); if (q === 'acc' || q === 'val_acc') put(`“${q}” is called “${q.replace('acc', 'accuracy')}” now.`, 'Keras', 2.3, [tok(x.a + 1, `'${q.replace('acc', 'accuracy')}'`)], { key: 'acc' }); }
      if (t.name === 'fit' && call && /^(?:xgboost|lightgbm)\./.test(obj || '')) {
        const stop = kw('early_stopping_rounds'), met = kw('eval_metric');
        if (obj.startsWith('xgboost') && (stop || met)) { const mine = [met, stop].filter(Boolean); put('These settings belong to the model now, not to fit.', 'XGBoost', 2.1, [{ a: T[t.a].a, b: T[t.a].a, s: `.set_params(${mine.map(a => text(a.from, a.b)).join(', ')})` }, ...mine.map(a => drop(call, a))]); }
        if (obj.startsWith('lightgbm') && (stop || kw('verbose'))) callbacks(c, call, stop, kw('verbose'));
      }
      if (t.name === 'predict' && kw('ntree_limit') && /^xgboost\./.test(obj || '')) put('ntree_limit is now iteration_range.', 'XGBoost', 2.1, [span(kw('ntree_limit').from, kw('ntree_limit').b, `iteration_range=(0, ${val(kw('ntree_limit'))})`)]);
      if (t.name === 'fit' && kw('disp') && /\.ARIMA$/.test(obj || '')) put('fit no longer takes disp here.', 'statsmodels', 0.13, [drop(call, kw('disp'))]);

      // Plots and pictures
      if (t.name === 'gca' && kw('projection')) put('gca no longer makes a new plot. add_subplot does.', 'Matplotlib', 3.6, [rename('add_subplot')]);
      if (t.name === 'hist' && kw('normed')) put('normed is called density now.', 'Matplotlib', 3.1, [tok(kw('normed').from, 'density')]);
      if (/^(?:add_subplot|set)$/.test(t.name) && kw('axisbg')) put('axisbg is called facecolor now.', 'Matplotlib', 2.2, [tok(kw('axisbg').from, 'facecolor')]);
      if (t.name === 'set_axis_bgcolor') put('set_axis_bgcolor is called set_facecolor now.', 'Matplotlib', 2.2, [rename('set_facecolor')]);
      if (t.name === 'set_color_cycle' && free[0]) put('set_color_cycle is now set_prop_cycle.', 'Matplotlib', 2.2, [rename('set_prop_cycle'), { a: T[free[0].a].a, b: T[free[0].a].a, s: 'color=' }]);
      if (t.name === 'set_window_title' && c.tr[i - 1]?.name === 'canvas') put('The title belongs to the window manager now.', 'Matplotlib', 3.6, [{ a: T[t.a].a, b: T[t.a].a, s: '.manager' }]);
      if (t.name === 'boxplot' && kw('labels') && !kind?.startsWith('mod:')) put('labels is called tick_labels now.', 'Matplotlib', 3.11, [tok(kw('labels').from, 'tick_labels')]);
      if (t.name === 'grid' && kw('b')) put('b is called visible now.', 'Matplotlib', 3.6, [tok(kw('b').from, 'visible')]);
      if (t.name === 'legend' && free.length === 1 && kw('labels') && !kw('handles')) put('Give both by name now: handles and labels.', 'Matplotlib', 3.9, [{ a: T[free[0].a].a, b: T[free[0].a].a, s: 'handles=' }]);
      if (/^contourf?$/.test(t.name) && kw('linetypes')) put('contour has no setting called linetypes. It was ignored before, and it is an error now.', 'Matplotlib', 3.8, [drop(call, kw('linetypes'))]);
      if (t.name === 'textsize' && free[0]) put('textsize is now textbbox, which also says where the text starts.', 'Pillow', 10, [{ a: T[t.a + 1].a, b: after, s: `textbbox((0, 0), ${text(call.a + 1, call.b - 1)})[2:]` }]);
      if (t.name === 'getsize' && free[0] && /[Ff]ont/.test(base)) put('getsize is now getbbox.', 'Pillow', 10, [{ a: T[t.a + 1].a, b: after, s: `getbbox(${text(call.a + 1, call.b - 1)})[2:]` }]);
    }

    // df['a'][rows] = value no longer reaches the table
    const n = c.tr.length, q = T[c.end];
    if (n >= 2 && c.i === s && q?.t === 'op' && /^(?:=|\+=|-=|\*=|\/=)$/.test(q.s) && c.tr[n - 1].k === 'index') {
      let x = c.tr[n - 2], viaLoc = null; if (x.k === 'attr' && /^(?:loc|iloc|at|iat|ix)$/.test(x.name) && n >= 3) { viaLoc = x.name; x = c.tr[n - 3]; }
      const j = c.tr.indexOf(x), isTable = kindOf(A, vars, c, j) === 'DF', rowsT = c.tr[n - 1], inner = t => text(t.a + 1, t.b - 1);
      if (isTable && (x.k === 'index' || x.k === 'attr' && !/^(?:loc|iloc|at|iat|ix|values|T|columns|index|attrs)$/.test(x.name))) {
        const base = text(c.i, x.a), one = t => t.k === 'index' && t.b - t.a === 3 && T[t.a + 1].t === 'str';
        let col = x.k === 'attr' ? `'${x.name}'` : inner(x), row = inner(rowsT); if (x.k === 'index' && !one(x) && one(rowsT) && !viaLoc) [col, row] = [row, col];
        const slice = T.slice(rowsT.a + 1, rowsT.b - 1).some((t, z) => t.s === ':' && t.t === 'op' && A.holder[rowsT.a + 1 + z] === rowsT.a), pos = viaLoc === 'iloc' || viaLoc === 'iat' || slice && !viaLoc;
        add(c.i, { lib: 'pandas', v: 3, key: 'chained', level: 'changes', say: 'This no longer changes the table. Use one pair of brackets with loc.', edits: [span(c.i, c.end, pos ? `${base}.iloc[${row}, ${base}.columns.get_loc(${col})]` : `${base}.loc[${row}, ${col}]`)] });
      } else if (isTable && x.k === 'attr' && x.name === 'loc') { /* df.loc[a] = b is fine */ }
    }
    if (n === 3 && c.i === s && q?.t === 'op' && q.s === '=' && c.tr[0].name === 'loc' && c.tr[1].k === 'index' && c.tr[2].k === 'index' && kindOf(A, vars, c, 0) === 'DF') add(c.i, { lib: 'pandas', v: 3, key: 'chained', level: 'changes', say: 'This no longer changes the table. Put both in one pair of brackets.', edits: [{ a: T[c.tr[1].b - 1].a, b: T[c.tr[2].a + 1].a, s: ', ' }] });
  }
  /** Is trailer i-1 a single column of a table: df['a'], df.a, df.loc[:, 'a']? */
  function column(c, i) { const t = c.tr[i - 1]; if (!t) return false; const before = kindOf(A, vars, c, i - 1); return before === 'DF' && (t.k === 'index' || t.k === 'attr' && kindOf(A, vars, c, i) === 'S') || t.k === 'index' && c.tr[i - 2]?.name === 'loc'; }
  /** Did someone already choose the columns: df[['a', 'b']].corr() */
  function picked(c, i) { const t = c.tr[i - 1]; return t?.k === 'index' && is(t.a + 1, '['); }

  // if sp_version < (0, 12)
  T.forEach((t, i) => { if (/^(?:sp|np)_version$/.test(t.s) && t.t === 'name' && /^(?:[<>]=?|==)$/.test(T[i + 1]?.s) && is(i + 2, '(') && A.names.get(t.s)?.startsWith('sklearn.utils')) { const e = A.pair.get(i + 2); add(i, { lib: 'scikit-learn', v: 0.24, key: 'version', say: 'Versions are no longer compared as numbers in brackets.', edits: [span(i + 2, e + 1, `parse_version('${T.slice(i + 3, e).filter(q => q.t === 'num').map(q => q.s).join('.')}')`)], needs: ['from sklearn.utils.fixes import parse_version'] }); } });
  // param_grid = {'penalty': ['l1', 'l2']}
  if (/LogisticRegression/.test(src)) T.forEach((t, i) => { if (t.t === 'str' && /^(?:\w+__)?penalty$/.test(PY.unquote(t.s) || '') && is(i + 1, ':') && is(i + 2, '[')) { const e = A.pair.get(i + 2), v = T.slice(i + 3, e).filter(x => x.t === 'str').map(x => PY.unquote(x.s)); if (v.length && v.every(x => x === 'l1' || x === 'l2')) add(i, { lib: 'scikit-learn', v: '1.10', key: 'grid penalty', say: 'penalty is written l1_ratio now: 1 for l1 and 0 for l2.', edits: [span(i, e + 1, `${t.s.replace('penalty', 'l1_ratio')}: [${v.map(x => (x === 'l1' ? 1 : 0)).join(', ')}]`)] }); } });
  // monitor='val_acc'
  if (!/metrics\s*=\s*\[\s*['"]acc['"]/.test(src)) T.forEach((t, i) => { if (t.s === 'monitor' && is(i + 1, '=') && T[i + 2]?.t === 'str' && /^(?:val_)?acc$/.test(PY.unquote(T[i + 2].s))) { const q = PY.unquote(T[i + 2].s).replace('acc', 'accuracy'); add(i, { lib: 'Keras', v: 2.3, key: 'monitor', level: 'changes', say: `This is called “${q}” now. With the old name it is ignored.`, edits: [tok(i + 2, `'${q}'`)] }); } });

  return { found, A };
}

/** Put the edits into the code. `lines` keeps the original line number of every line. */
function apply(src, edits, needs, A, lines) {
  edits = edits.slice().sort((x, y) => x.a - y.a || x.b - y.b || 0);
  const kept = []; for (const e of edits) { const p = kept.at(-1); if (p && (e.a < p.b || e.a === p.a && e.b === p.b && e.b > e.a)) continue; kept.push(e); }
  let out = '', pos = 0; const from = [], lineAt = p => { let n = 0; for (let i = src.indexOf('\n'); i >= 0 && i < p; i = src.indexOf('\n', i + 1)) n++; return n; };
  const push = (s, first) => { let n = first; for (let i = s.indexOf('\n'); i >= 0; i = s.indexOf('\n', i + 1)) from.push(lines[Math.min(n++, lines.length - 1)]); return s; };
  for (const e of kept) {
    let { a, b } = e; if (e.whole) { a = src.lastIndexOf('\n', a - 1) + 1; const nl = src.indexOf('\n', b); b = nl < 0 ? src.length : nl + 1; }
    if (a < pos) continue;
    out += push(src.slice(pos, a), lineAt(pos)); out += e.s; const n = lineAt(a); for (let i = e.s.indexOf('\n'); i >= 0; i = e.s.indexOf('\n', i + 1)) from.push(lines[n]); pos = b;
  }
  out += push(src.slice(pos), lineAt(pos)); from.push(lines.at(-1));
  const text = out, extra = [...new Set(needs)].filter(n => !new RegExp('^\\s*' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'm').test(text) && !imported(text, n));
  if (!extra.length) return { src: text, lines: from };
  const rows = text.split('\n'); let at = 0;
  const B = PY.analyse(text, {}), line = p => text.slice(0, p).split('\n').length - 1, tops = B.imports.filter(m => B.T[m.i].a === 0 || text[B.T[m.i].a - 1] === '\n').map(m => line(B.T[m.end - 1].b) + 1);
  let head = 0; while (head < rows.length && /^\s*(?:#|%|!|$)/.test(rows[head]) && head < 4) head++;
  if (B.T[0]?.t === 'str' && B.T[1]?.t === 'nl') head = Math.max(head, line(B.T[0].b) + 1);
  const put = [];
  for (const n of extra) { // after the imports, but before the name is used for the first time
    const name = n.match(/(\w+)$/)[1], used = B.T.find((t, i) => t.t === 'name' && t.s === (n.startsWith('import ') && !/ as /.test(n) ? n.slice(7).split('.')[0] : name) && !B.imports.some(m => i >= m.i && i < m.end)), limit = used ? line(used.a) : rows.length;
    at = Math.max(head, ...tops.filter(t => t <= limit)); if (at > limit) at = limit;
    const shift = put.filter(p => p <= at).length; put.push(at); rows.splice(at + shift, 0, n); from.splice(at + shift, 0, null);
  }
  return { src: rows.join('\n'), lines: from };
}
function imported(text, need) {
  const A = PY.analyse(text, {}), m = need.match(/^from (\S+) import (\S+)$/), i = need.match(/^import (\S+)(?: as (\S+))?$/);
  return m ? [...A.names.values()].includes(`${m[1]}.${m[2]}`) : i ? A.names.get(i[2] || i[1].split('.')[0]) === (i[2] ? i[1] : i[1].split('.')[0]) && (i[2] || !i[1].includes('.') || A.imports.some(x => x.items.some(y => y.path === i[1]))) : false;
}

/** Fix a whole script. Returns the new code, the old line number of every new line, the problems, and the year it looks like. */
function fix(src) {
  src = src.replace(/\r\n?/g, '\n'); const memory = { splits: new Map() }; let code = src, lines = src.split('\n').map((_, i) => i + 1); const notes = [], seen = new Set();
  for (let pass = 0; pass < 8; pass++) {
    const { found, A } = scan(code, memory); if (!found.length) break;
    const lineOf = p => lines[code.slice(0, p).split('\n').length - 1];
    let fresh = false;
    for (const f of found) { const id = `${lineOf(f.at)}|${f.key || ''}|${f.say}`; if (!seen.has(id)) { seen.add(id); notes.push({ line: lineOf(f.at), say: f.say, when: f.when, year: f.year, level: f.level, fixed: f.edits.length > 0 || (f.needs || []).length > 0 || found.some(g => g !== f && g.at === f.at && g.edits.length) && f.level !== 'stuck' }); } }
    const taken = [], edits = [], needs = []; // a fix is made as a whole or left for the next round
    for (const f of found) { if (f.edits.some(e => taken.some(t => e.a < t.b && t.a < e.b || e.a === t.a && e.b === t.b && e.b > e.a || e.whole && t.a >= e.a && t.a <= e.b))) continue; taken.push(...f.edits); edits.push(...f.edits); needs.push(...(f.needs || [])); }
    const next = apply(code, edits, needs, A, lines); if (next.src === code) break; if (next.src.length !== code.length || next.src !== code) fresh = true;
    code = next.src; lines = next.lines; if (!fresh) break;
  }
  notes.sort((a, b) => (a.line ?? 0) - (b.line ?? 0));
  const years = notes.filter(n => n.level === 'breaks' && n.year).map(n => (n.when.startsWith('Python 3 ') ? 2020 : n.year)); // Python 2 lived until 2020
  return { code, lines, notes, before: years.length ? Math.min(...years) : null };
}

if (typeof module !== 'undefined') module.exports = { fix, scan, moved, plain };
