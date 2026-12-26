'use strict';
// Explains an error message. Most errors name the thing that is gone, so a tiny script that uses it is written and
// given to the fixer. Messages that say less about the cause are in the list below.

const FIXER = typeof require !== 'undefined' ? require('./core.js') : { fix };
const DATA = typeof require !== 'undefined' ? require('./rules.js') : { KWARGS, PLOTS };

const PIP = { cv2: 'opencv-python', sklearn: 'scikit-learn', PIL: 'pillow', bs4: 'beautifulsoup4', yaml: 'pyyaml', skimage: 'scikit-image', imblearn: 'imbalanced-learn', dotenv: 'python-dotenv', fuzzywuzzy: 'thefuzz', Crypto: 'pycryptodome', tf_keras: 'tf-keras', mpl_toolkits: 'matplotlib' };

const KNOWN = [
  [/Missing parentheses in call to '(\w+)'/, 'This is Python 2 code. $1 is a function now: write $1(...).'],
  [/inhomogeneous shape/, 'The rows have different lengths, and NumPy no longer makes an array from that. If you want it, add dtype=object.', 'NumPy 1.24 (2022)'],
  [/only 0-dimensional arrays can be converted/, 'You turn an array into one number. Pick the number first, for example x[0] or x.item().', 'NumPy 2.4 (2025)'],
  [/ChainedAssignmentError|set on a copy of a DataFrame/, 'df["a"][rows] = value no longer changes the table. Write df.loc[rows, "a"] = value. For fillna and replace, write df["a"] = df["a"].fillna(0) without inplace.', 'pandas 3 (2026)'],
  [/Cannot perform reduction '\w+' with (?:string|str) dtype|does not support operation '\w+'|agg function failed|could not convert string to float/, 'A column holds text. For corr, mean, std and similar, add numeric_only=True. For a model, turn the text into numbers first.', 'pandas 2 (2023)'],
  [/Invalid value '(.+?)' for dtype '(\w+)'/, 'The column holds $2, and pandas no longer changes that by itself. First write df["name"] = df["name"].astype(float), or object for text.', 'pandas 3 (2026)'],
  [/KeyError: -?\d+\s*$/m, 'pandas now reads a number in brackets as a name, not a position. Write .iloc[0] for the first one.', 'pandas 3 (2026)'],
  [/KeyError: '(val_)?acc'/, 'The name is “$1accuracy” now.', 'Keras 2.3 (2019)'],
  [/invalid index to scalar variable/, 'The result is one number now, so the last [0] has to go. This often happens after scipy.stats.mode.', 'SciPy 1.11 (2023)'],
  [/slice indices must be integers|'float' object cannot be interpreted as an integer|expected a sequence of integers or a single integer|must be a positive integer, not \d+\.\d/, 'This place needs a whole number, but the code gives a decimal one. In Python 3, / always gives a decimal number. Write // instead, or put int(...) around it.', 'Python 3 (2008)'],
  [/unsupported operand type\(s\) for .{1,2}: '(?:dict_\w+|map|zip|filter|range)'|'(?:map|zip|filter)' object is not subscriptable|object of type '(?:map|zip|filter)' has no len|'dict_\w+' object has no attribute '(?:sort|append|index)'/, 'In Python 3 this is no longer a list. Put list(...) around it.', 'Python 3 (2008)'],
  [/unsupported operand type\(s\) for >>: 'builtin_function/, 'This is Python 2 code. print >>f, x is written print(x, file=f) now.', 'Python 3 (2008)'],
  [/has no attribute 'from_items'/, 'from_items is gone. Write pd.DataFrame(dict(items)).', 'pandas 1 (2020)'],
  [/unexpected keyword argument 'closed'/, 'closed is called inclusive now: inclusive="left".', 'pandas 2 (2023)'],
  [/Pattern matched multiple keys/, 'Short names fit more than one option now. Write the whole name, such as display.max_rows or display.precision.', 'pandas 2 (2023)'],
  [/No such keys\(s\): 'display\.mpl_style'/, 'This option is gone. plt.style.use("ggplot") gives a similar look.', 'pandas 0.25 (2019)'],
  [/No such keys\(s\): '([\w.]+)'/, 'The option $1 is gone. Leave this line out.', ''],
  [/'cv' parameter of CalibratedClassifierCV.*'prefit'/s, 'cv="prefit" is gone. Write CalibratedClassifierCV(FrozenEstimator(model)), and import FrozenEstimator from sklearn.frozen.', 'scikit-learn 1.8 (2025)'],
  [/missing a required argument: 'y_proba'/, 'y_prob is called y_proba now.', 'scikit-learn 1.7 (2025)'],
  [/missing a required argument: 'y_score'/, 'probas_pred is called y_score now.', 'scikit-learn 1.7 (2025)'],
  [/'QuadContourSet' object has no attribute 'collections'/, 'A contour plot is one object now, not a list of lines. For a legend, use c.legend_elements()[0]. To change its look, call c.set_linewidth(...) and similar.', 'Matplotlib 3.10 (2024)'],
  [/passing handles and labels, they must both/, 'Write legend(handles=lines, labels=names).', 'Matplotlib 3.9 (2024)'],
  [/unexpected keyword argument 'linetypes'/, 'Leave out linetypes. It was ignored before. You may have meant linestyles.', 'Matplotlib 3.8 (2023)'],
  [/unexpected keyword argument 'stat_func'/, 'jointplot no longer takes stat_func. scipy.stats.pearsonr(x, y) gives the number.', 'seaborn 0.11 (2020)'],
  [/'int' object has no attribute 'lower'/, 'If the line makes a Conv layer, write the sizes in one pair of brackets: Conv3D(8, (3, 3, 3)).', 'Keras 2.6 (2021)'],
  [/Conv\dD\.__init__\(\) missing/, 'nb_filter is called filters now. filter_length, or nb_row and nb_col, became kernel_size.', 'Keras 2.6 (2021)'],
  [/missing 1 required positional argument: 'stddev'/, 'sigma is called stddev now.', 'Keras 2.6 (2021)'],
  [/not enough values to unpack \(expected 3, got 2\)/, 'If the line calls cv2.findContours: it gives two results now, not three. Write contours, hierarchy = cv2.findContours(...).', 'OpenCV 4 (2018)'],
  [/Expected 2D array, got (?:1D|scalar) array/, 'scikit-learn wants rows and columns. For one column, write X.reshape(-1, 1), or df[["a"]] with two pairs of brackets. For one row, write [[1.5]].', 'scikit-learn 0.19 (2017)'],
  [/'liblinear' solver does not support multiclass/, 'Leave out solver="liblinear". scikit-learn then picks a solver that can handle more than two classes.', 'scikit-learn 1.8 (2025)'],
  [/random_state has no effect since shuffle is False/, 'Add shuffle=True, or leave out random_state.', 'scikit-learn 0.24 (2020)'],
  [/compiled using NumPy 1\.x cannot be run in|numpy\.dtype size changed|numpy\.core\.multiarray failed to import/, 'One of your packages was built for an older NumPy. Upgrade that package. If there is no newer one, install the older NumPy: pip install "numpy<2".', 'NumPy 2 (2024)'],
  [/Resource (?:.\[\d+m)?(\w+)(?:.\[0m)? not found/, 'NLTK needs a data file. Run nltk.download("$1") once.'],
  [/Calling np\.sum\(generator\)|arrays to stack must be passed as|first input argument needs to be a sequence/, 'NumPy no longer accepts a loop here without square brackets. Write np.vstack([... for ... in ...]).', 'NumPy 2.4 (2025)'],
  [/binary mode of fromstring is removed/, 'For bytes, write np.frombuffer instead of np.fromstring.', 'NumPy 2.3 (2025)'],
  [/Value must be a nonnegative integer or None/, 'For “no limit”, pandas wants None now instead of -1.', 'pandas 2 (2023)'],
  [/nested renamer is not supported/, 'New names are given like settings now: .agg(average="mean") instead of .agg({"average": "mean"}).', 'pandas 1 (2020)'],
  [/unexpected keyword argument 'join_axes'/, 'join_axes is gone. Write pd.concat([a, b], axis=1).reindex(a.index).', 'pandas 1 (2020)'],
  [/unsupported operand type\(s\) for -: 'str' and 'str'/, 'A column holds text. If the line calls quantile, add numeric_only=True.', 'pandas 2 (2023)'],
  [/'loss' parameter of MLPRegressor/, 'The first setting of MLPRegressor is the loss now. Write hidden_layer_sizes=(10,).', 'scikit-learn 1.7 (2025)'],
  [/'X' and 'missing_values' types are expected/, 'Write missing_values=np.nan instead of missing_values="NaN".', 'scikit-learn 0.22 (2019)'],
  [/'GaussianNB' object has no attribute 'sigma_'/, 'sigma_ is called var_ now.', 'scikit-learn 1.2 (2022)'],
  [/Invalid parameter 'penalty' for estimator LogisticRegression/, 'penalty is written l1_ratio now: "l1_ratio": [1, 0] instead of "penalty": ["l1", "l2"].', 'scikit-learn 1.10 (2026)'],
  [/print_\w+\(\) got an unexpected keyword argument 'frameon'/, 'savefig no longer takes frameon. Leave it out, or write transparent=True.', 'Matplotlib 3.6 (2022)'],
  [/set\(\) got an unexpected keyword argument 'split'/, 'If the line calls stripplot or swarmplot, split is called dodge now.', 'seaborn 0.13 (2023)'],
  [/missing 1 required positional argument: 'units'/, 'output_dim is called units now: Dense(64) or Dense(units=64).', 'Keras 2 (2017)'],
  [/missing 1 required positional argument: 'rate'/, 'p is called rate now: Dropout(0.5).', 'Keras 2 (2017)'],
  [/module 'cv2' has no attribute 'cv'/, 'The old names are gone. cv2.cv.CV_BGR2GRAY is cv2.COLOR_BGR2GRAY now.', 'OpenCV 3 (2015)'],
  [/module 'cv2' has no attribute 'xfeatures2d'/, 'Write cv2.SIFT_create() instead of cv2.xfeatures2d.SIFT_create().', 'OpenCV 4.4 (2020)'],
  [/module 'cv2' has no attribute '(?:ml|CascadeClassifier)'/, 'OpenCV 5 no longer has it in the main package. Install the version before: pip install "opencv-python<5".', 'OpenCV 5 (2026)'],
  [/has no attribute 'ARMA'/, 'ARMA is gone. Use ARIMA from statsmodels.tsa.arima.model with order=(p, 0, q).', 'statsmodels 0.13 (2021)'],
  [/ARIMA\.fit\(\) got an unexpected keyword argument 'disp'/, 'Leave out disp. The new ARIMA prints nothing.', 'statsmodels 0.13 (2021)'],
  [/'\w+_(?:matrix|array)' object has no attribute 'A'/, 'A is written toarray() now.', 'SciPy 1.14 (2024)'],
  [/(\w+)\(\) got multiple values for argument 'data'|(\w+plot)\(\) takes from 0 to 1 positional/, 'seaborn wants x and y by name now: x="a", y="b", data=df.', 'seaborn 0.12 (2022)'],
  [/takes from 1 to 2 positional arguments but 3 were given/, 'If the line calls drop: write df.drop("a", axis=1) instead of df.drop("a", 1).', 'pandas 2 (2023)'],
  [/too many positional arguments|takes (?:from \d+ to )?\d+ positional arguments? but \d+ /, 'This function now wants some of its settings by name. Look up their names and write name=value.', 'scikit-learn 1 (2021)'],
  [/setting an array element with a sequence/, 'The rows have different lengths. If you want that, add dtype=object.', 'NumPy 1.24 (2022)'],
  [/filepath provided must end in `\.keras`/, 'Keras now saves models in files that end in .keras.', 'Keras 3 (2023)'],
  [/must end in `\.weights\.h5`/, 'Weights must be saved in a file that ends in .weights.h5.', 'Keras 3 (2023)'],
  [/All estimators should implement fit and transform/, 'In make_column_transformer the transformer comes first now, then the columns.', 'scikit-learn 0.22 (2019)'],
  [/AR has been removed from statsmodels/, 'Use AutoReg from statsmodels.tsa.ar_model. It wants the number of lags: AutoReg(x, lags=3).', 'statsmodels 0.13 (2021)'],
  [/no longer supported in openai>=1\.0\.0/, 'The openai package works differently since version 1. Create a client first: client = OpenAI(), then client.chat.completions.create(...).', 'openai 1.0 (2023)'],
  [/statsmodels\.tsa\.arima_model\.ARMA and statsmodels\.tsa\.arima_model\.ARIMA have/, 'Import ARIMA from statsmodels.tsa.arima.model.', 'statsmodels 0.13 (2021)'],
  [/np\.(?:float64|int64|str_)\(/, 'This is not an error. NumPy 2 shows the type of a number in front of it. print(float(x)) shows the plain number.', 'NumPy 2 (2024)'],
  [/SyntaxError: invalid syntax/, 'Python cannot read this line. If the code is from before 2020, paste all of it here. It may be written for Python 2.'],
];

/** Is this a message from Python rather than a script? */
const isError = text => /^\s*Traceback \(most recent call last\)|^-{2,}> ?\d+ /m.test(text) || !/^\s*(?:import|from|def|class) \S/m.test(text) && (/^\s*(?:[\w.]+\.)?\w*(?:Error|Exception|Warning)(?:: |\s*$)/m.test(text) || /^\s*\[?np\.(?:float64|int64)\(/m.test(text));

/** Returns [{ say, when }], best first. */
function explain(text) {
  const last = text.trim().split('\n').filter(l => /(?:Error|Exception|Warning)\b/.test(l)).at(-1) || text, all = `${last}\n${text}`, out = [];
  const add = list => { for (const n of list) if (n.say && !out.some(o => o.say === n.say)) out.push(n); };
  const ask = code => add(FIXER.fix(code).notes.map(({ say, when, level }) => ({ say, when, level })));
  const of = (cls, kw, v) => { for (const p in DATA.KWARGS) if (p.endsWith('.' + cls) && Object.hasOwn(DATA.KWARGS[p], kw)) { const m = p.slice(0, p.lastIndexOf('.')); ask(`from ${m} import ${cls}\n${cls}(${kw}=${v})`); if (out.length) return; } };
  let m;
  if ((m = all.match(/cannot import name '(\w+)' from '([\w.]+)'/))) ask(`from ${m[2]} import ${m[1]}\n${m[1]}(x)`);
  if ((m = all.match(/`(np|numpy)\.(\w+)` was removed/))) ask(`import numpy as np\nnp.${m[2]}(x)`);
  if ((m = all.match(/[Mm]odule '([\w.]+)' has no attribute '(\w+)'/))) for (const tail of ['(x, 1)', '(x, y, 1)']) if (!out.length) { const as = { numpy: 'np', pandas: 'pd', 'matplotlib.pyplot': 'plt', seaborn: 'sns' }[m[1]]; ask(as ? `import ${m[1]} as ${as}\n${as}.${m[2]}${tail}` : `import ${m[1]}\n${m[1]}.${m[2]}${tail}`); }
  if ((m = all.match(/No module named '([\w.]+)'/))) { ask(`from ${m[1]} import x`); if (!out.length) ask(`import ${m[1]}\n${m[1]}.x`); if (!out.length) { const root = m[1].split('.')[0]; add([{ say: m[1].includes('.') ? `This part of ${root} does not exist. It may have moved, or your ${root} is too old: pip install -U ${PIP[root] || root}` : `This package is not installed. Run pip install ${PIP[root] || root}`, when: '' }]); } }
  if ((m = all.match(/'(?:[\w.]+\.)?(\w+)' object has no attribute '(\w+)'/))) { const start = { DataFrame: 'df', Series: "df['a']", DatetimeProperties: "df['a'].dt", Axes: 'ax', Sequential: 'model', Functional: 'model' }[m[1]] || (/Font/.test(m[1]) ? 'font' : /Canvas/.test(m[1]) ? 'fig.canvas' : m[1] === 'Dense' ? 'model.layers[0]' : /index/i.test(m[1]) ? 'df.index' : 'thing'); for (const tail of ['(x)', '', "('3D')", '(0, 1)', '()', '[0]']) if (!out.length) ask(`import pandas as pd\nfrom keras.models import Sequential\nmodel = Sequential()\n${start}.${m[2]}${tail}`); }
  if ((m = all.match(/(?:(\w+)\.)?(\w+)\(\) got an unexpected keyword argument '(\w+)'/))) { const [, was, fn, kw] = m, cls = was?.replace(/^_Base/, ''); if (fn === '__init__') { for (const v of ["'x'", 'True', 'False', "'none'", "'NaN'"]) if (!out.length) ask(whole(cls, kw, v)); if (!out.length) of(cls, kw, 'True'); } else { of(fn, kw, 'True'); of(fn, kw, 'False'); for (const s of [`import pandas as pd\npd.${fn}('a', ${kw}=False)`, `df.${fn}('M', ${kw}='mean')`, `df.${fn}(${kw}='ffill')`, `from xgboost import XGBClassifier\nm = XGBClassifier()\nm.${fn}(x, ${kw}=3)`, `from lightgbm import LGBMRegressor\nm = LGBMRegressor()\nm.${fn}(x, ${kw}=3)`, `import lightgbm as lgb\nlgb.${fn}(x, ${kw}=3)`, `import matplotlib.pyplot as plt\nplt.${fn}(${kw}='3d')`, `fig.${fn}(${kw}='3d')`, `from keras.models import Sequential\nm = Sequential()\nm.${fn}(${kw}=3)`]) if (!out.length) ask(s); } }
  if ((m = all.match(/`(\w+)` has been removed (?:from scikit-learn|in SciPy)/))) { ask(`from sklearn.datasets import ${m[1]}`); if (!out.length) ask(`from scipy.interpolate import ${m[1]}`); }
  if ((m = all.match(/got an unexpected keyword argument 'squared'/))) ask('from sklearn.metrics import mean_squared_error\nmean_squared_error(a, b, squared=False)');
  if ((m = all.match(/Unrecognized keyword arguments passed to (\w+): \{'(\w+)': (.+?)\}|Argument\(s\) not recognized: \{'(\w+)'/))) { if (m[1]) of(m[1], m[2], m[3]); else of('Adam', m[4], '0.1'); }
  if ((m = all.match(/The '(\w+)' parameter of (\w+) must be .*Got (\S+) instead/s))) of(m[2], m[1], m[3]);
  if ((m = all.match(/Invalid frequency: \d*(\w+)/))) ask(`df.resample('${m[1]}')`);
  if ((m = all.match(/'([\w-]+)' is not a valid package style/))) ask(`import matplotlib.pyplot as plt\nplt.style.use('${m[1]}')`);
  if ((m = all.match(/'(\w+)' is not a valid value for cmap/))) ask(`import matplotlib.pyplot as plt\nplt.imshow(x, cmap='${m[1]}')`);
  if ((m = all.match(/keyword grid_b is not recognized/))) ask('import matplotlib.pyplot as plt\nplt.grid(b=True)');
  if ((m = all.match(/(?:set|Axes\.set|Rectangle\.set)\(\) got an unexpected keyword argument '(\w+)'/))) ask(`import matplotlib.pyplot as plt\nplt.${m[1] === 'normed' ? 'hist' : 'subplot'}(x, ${m[1]}=True)`);
  if ((m = all.match(/name '(xrange|raw_input|unicode|unichr|basestring|long|reduce|reload)' is not defined/))) ask(`${m[1]}(x)`);
  if ((m = all.match(/'dict_(keys|values|items)' object is not subscriptable/))) ask(`d.${m[1]}()[0]`);
  if (!out.length) for (const [re, say, when = ''] of KNOWN) { const k = all.match(re); if (k && say) { add([{ say: say.replace(/\$(\d)/g, (_, n) => k[n] || ''), when }]); break; } }
  return out.slice(0, 3);
}
/** A line that creates one of the classes the rules know, with this setting. */
function whole(cls, kw, v) {
  const home = { LogisticRegression: 'sklearn.linear_model', OneHotEncoder: 'sklearn.preprocessing', KFold: 'sklearn.model_selection', StratifiedKFold: 'sklearn.model_selection' }[cls];
  return home ? `from ${home} import ${cls}\n${cls}(${kw}=${kw === 'categorical_features' ? '[0]' : v})` : '';
}

if (typeof module !== 'undefined') module.exports = { explain, isError };
