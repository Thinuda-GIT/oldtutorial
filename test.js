'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { fix } = require('./core.js'), { explain, isError } = require('./errors.js'), { unpack, pack, compare } = require('./notebook.js'), R = require('./rules.js'), EXAMPLE = require('./samples/example.js');
const scripts = fs.readdirSync(path.join(__dirname, 'samples')).filter(f => f.endsWith('.py')).map(f => fs.readFileSync(path.join(__dirname, 'samples', f), 'utf8')).concat(EXAMPLE);
const now = s => fix(s).code;

test('old code becomes code for today', () => {
  for (const [old, want] of [
    ['from sklearn.cross_validation import train_test_split', 'from sklearn.model_selection import train_test_split'],
    ['import numpy as np\nx = np.zeros(3, dtype=np.int)', 'import numpy as np\nx = np.zeros(3, dtype=int)'],
    ["df['a'].fillna(0, inplace=True)", "df['a'] = df['a'].fillna(0)"],
    ["df['a'][df['a'] > 5] = 0", "df.loc[df['a'] > 5, 'a'] = 0"],
    ["df = df.append({'a': 1}, ignore_index=True)", "df = pd.concat([df, pd.DataFrame([{'a': 1}])], ignore_index=True)"],
    ["df['p'].str.replace('[$,]', '')", "df['p'].str.replace('[$,]', '', regex=True)"],
    ['X_train = X[:len(X) / 2]', 'X_train = X[:len(X) // 2]'],
    ['cut = 0.8 * len(X)\ntrain = X[:cut]', 'cut = int(0.8 * len(X))\ntrain = X[:cut]'],
    ['names = d.keys()\nnames.sort()', 'names = list(d.keys())\nnames.sort()'],
    ["print 'a', x", "print('a', x)"], ['print >>f, x', 'print(x, file=f)'],
    ['from sklearn.cross_validation import KFold\nkf = KFold(len(y), n_folds=3)\nfor a, b in kf:\n    pass', 'from sklearn.model_selection import KFold\nkf = KFold(n_splits=3)\nfor a, b in kf.split(y):\n    pass'],
    ['from keras.layers import Convolution2D\nConvolution2D(32, 3, 3, border_mode="same")', 'from keras.layers import Convolution2D\nConvolution2D(32, (3, 3), padding="same")'],
    ['from keras.optimizers import Adam\nAdam(lr=0.01)', 'from keras.optimizers import Adam\nAdam(learning_rate=0.01)'],
  ]) assert.equal(now(old), want);
});

test('code for today stays as it is', () => {
  for (const s of ['import numpy as np\nx = np.zeros(3, dtype=int)\nprint(x[len(x) // 2])', 'from sklearn.svm import SVC\nSVC(kernel=lambda a, b: a @ b.T)', "df['a'] = df['a'].fillna(0)\ndf.loc[0, 'a'] = 1", 'for k, v in zip(a, b):\n    print(k, v)', "x = {'np.int': 1}  # np.int is only text here\ny = 'df.append(x)'", 'self.append(x)\nlist_.append(3)', 'n = 10 / 4\nprint(n)', 'from sklearn.model_selection import KFold\nfor a, b in KFold(5).split(X):\n    pass'])
    assert.deepEqual([now(s), fix(s).notes], [s, []]);
});

test('fixing twice changes nothing more', () => { for (const s of scripts) { const one = now(s); assert.equal(now(one), one); } });

test('it says what is old, since when, and in which line', () => {
  const r = fix("import pandas as pd\n\ndf = pd.read_csv('a.csv')\ndf['a'].fillna(0, inplace=True)\nprint df.ix[0]");
  assert.deepEqual(r.notes.map(n => `${n.line} ${n.level} ${n.when} ${n.fixed}`).sort(), ['4 changes pandas 3 (2026) true', '5 breaks Python 3 (2008) true', '5 breaks pandas 1 (2020) true']);
  assert.equal(r.before, 2020);
  const stuck = fix('from sklearn.datasets import load_boston\nb = load_boston()').notes;
  assert.equal(stuck[0].level, 'stuck'); assert.equal(stuck[0].fixed, false);
});

test('the list of changes shows every old and every new line once', () => {
  for (const s of scripts) {
    const box = unpack(s), r = fix(box.code), groups = compare(box, r).flatMap(c => c.groups);
    assert.deepEqual(groups.flatMap(g => g.old.map(o => o.text)), box.code.split('\n'));
    assert.deepEqual(groups.flatMap(g => g.now), r.code.split('\n'));
    assert.equal(new Set(groups.flatMap(g => g.notes)).size, r.notes.length);
  }
});

const code = (...source) => ({ cell_type: 'code', execution_count: null, metadata: {}, outputs: [], source });
test('notebooks keep their cells, their pictures and their form', () => {
  const nb = { cells: [{ cell_type: 'markdown', metadata: {}, source: ['# Title'] }, code('%matplotlib inline\n', 'import pandas as pd\n', 'from sklearn.cross_validation import train_test_split'), code('%%bash\n', 'ls "a'), code('df = pd.read_csv("x.csv")\n', 'df = df.append(df)'), code("s = '''never closed"), code()], metadata: { kernelspec: { display_name: 'Python 2', language: 'python', name: 'python2' }, language_info: { name: 'python', version: '2.7.1' } }, nbformat: 4, nbformat_minor: 5 };
  const box = unpack(JSON.stringify(nb)), r = fix(box.code), out = JSON.parse(pack(box, r.code));
  assert.deepEqual(box.skipped, [2, 4]);
  assert.deepEqual(out.cells.map(c => c.source), [['# Title'], ['%matplotlib inline\n', 'import pandas as pd\n', 'from sklearn.model_selection import train_test_split'], ['%%bash\n', 'ls "a'], ['df = pd.read_csv("x.csv")\n', 'df = pd.concat([df, df])'], ["s = '''never closed"], []]);
  assert.equal(out.metadata.kernelspec.name, 'python3');
  assert.deepEqual(compare(box, r).map(c => c.n), [1, 3]);
  assert.equal(compare(box, r)[1].groups.at(-1).old[0].no, 2); // lines are counted in the cell
});
test('very old notebooks and code with prompts work too', () => {
  const box = unpack(JSON.stringify({ metadata: { name: '' }, nbformat: 3, nbformat_minor: 0, worksheets: [{ cells: [{ cell_type: 'code', input: ['print "a"'], language: 'python', outputs: [] }] }] }));
  assert.deepEqual(JSON.parse(pack(box, fix(box.code).code)).worksheets[0].cells[0].input, ['print("a")']);
  assert.equal(unpack('>>> x = 1\n>>> for i in y:\n...     print i\n3\n4').code, 'x = 1\nfor i in y:\n    print i');
  assert.equal(unpack('In [1]: import numpy as np\n\nIn [2]:\nx = 1\nx\n\nOut[2]:\n1\nIn [3]: y = 2').code, 'import numpy as np\n\nx = 1\nx\n\ny = 2');
});
test('a file it cannot read gets a clear answer', () => {
  assert.throws(() => unpack('{"cells": [ broken'), /damaged/);
  assert.throws(() => unpack('{"cells": [], "metadata": {"language_info": {"name": "R"}}}'), /written in R/);
});

test('error messages are explained', () => {
  for (const [error, want] of [
    ["AttributeError: module 'numpy' has no attribute 'float'.", /np\.float is now float/], ["ImportError: cannot import name 'Imputer' from 'sklearn.preprocessing' (/usr/lib/x.py)", /SimpleImputer/],
    ["ModuleNotFoundError: No module named 'sklearn.cross_validation'", /model_selection/], ["AttributeError: 'DataFrame' object has no attribute 'append'", /concat/],
    ["TypeError: OneHotEncoder.__init__() got an unexpected keyword argument 'sparse'", /sparse_output/], ['KeyError: 0', /iloc/], ["ModuleNotFoundError: No module named 'cv2'", /pip install opencv-python/],
    ['ValueError: setting an array element with a sequence. The requested array has an inhomogeneous shape after 1 dimensions.', /different lengths/],
  ]) { assert.ok(isError(error), error); assert.match(explain(error)[0]?.say || '', want); }
  assert.ok(isError('Traceback (most recent call last):\n  File "a.py", line 1, in <module>\n    from sklearn.grid_search import GridSearchCV\nModuleNotFoundError: No module named \'sklearn.grid_search\''));
  assert.deepEqual(explain('ZeroDivisionError: division by zero'), []);
  for (const s of scripts) assert.equal(isError(s), false);
});

test('every rule names a version that has a year', () => {
  const all = [...Object.values(R.PATHS), ...Object.values(R.NOTES), ...Object.values(R.KWARGS).flatMap(Object.values), ...R.MODULES.map(([, , lib, v]) => ({ lib, v }))];
  assert.ok(all.length > 900); for (const r of all) assert.ok(R.YEARS[r.lib]?.[r.v], `${r.lib} ${r.v}`);
});

test('odd input does not stop it', () => { for (const s of ['', '\n\n', '((((', "'''", 'print', 'import', 'from x import', 'df[', 'a\\', '\u0000', 'x = [1,\n', 'é = 1\nprint é', 'constructor(1)\ntoString()', '@'.repeat(50)]) assert.doesNotThrow(() => fix(s)); });

test('the page gives the same answers as Node', () => {
  const vm = require('node:vm'), page = vm.createContext({}), lines = fs.readFileSync(path.join(__dirname, 'samples/lines.txt'), 'utf8').split('\n').filter(l => l && !/^[#[]/.test(l)).map(l => l.replaceAll(';;', '\n')), all = [...scripts, ...lines];
  for (const f of ['python', 'rules', 'order', 'core', 'errors', 'notebook']) vm.runInContext(fs.readFileSync(path.join(__dirname, f + '.js'), 'utf8'), page);
  page.all = all; assert.ok(all.length > 800);
  assert.equal(vm.runInContext('JSON.stringify(all.map(s => fix(s)))', page), JSON.stringify(all.map(s => fix(s))));
  assert.equal(vm.runInContext('explain("KeyError: 0")[0].say', page), explain('KeyError: 0')[0].say);
});
