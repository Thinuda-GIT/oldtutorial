'use strict';
// What changed in the Python libraries that machine learning tutorials use, and how to write it today.
// Every line here is checked by check.py, which runs the old and the new code with the real libraries.

// When each version came out, to say how old a piece of code is.
const YEARS = {
  Python: { 3: 2008, 3.3: 2012, 3.8: 2019, 3.9: 2020, '3.10': 2021, 3.11: 2022, 3.12: 2023 },
  NumPy: { 1.12: 2017, 1.18: 2019, 1.23: 2022, 1.24: 2022, 2: 2024, 2.3: 2025, 2.4: 2025 },
  pandas: { 0.23: 2018, 0.25: 2019, 1: 2020, 2: 2023, 2.1: 2023, 2.2: 2024, 3: 2026 },
  'scikit-learn': { 0.18: 2016, 0.19: 2017, '0.20': 2018, 0.21: 2019, 0.22: 2019, 0.23: 2020, 0.24: 2020, 1: 2021, 1.2: 2022, 1.3: 2023, 1.4: 2024, 1.5: 2024, 1.6: 2024, 1.7: 2025, 1.8: 2025, 1.9: 2026, '1.10': 2026 },
  SciPy: { 1: 2017, 1.3: 2019, 1.7: 2021, 1.8: 2022, 1.9: 2022, 1.11: 2023, 1.12: 2024, 1.13: 2024, 1.14: 2024 },
  Matplotlib: { 2.2: 2018, 3: 2018, 3.1: 2019, 3.4: 2021, 3.6: 2022, 3.7: 2023, 3.8: 2023, 3.9: 2024, '3.10': 2024, 3.11: 2026 },
  seaborn: { 0.9: 2018, 0.11: 2020, 0.12: 2022, 0.13: 2023 }, Keras: { 2: 2017, 2.3: 2019, 2.6: 2021, 3: 2023 }, TensorFlow: { 1: 2017, 2: 2019 },
  statsmodels: { 0.11: 2020, 0.13: 2021, 0.14: 2023 }, 'imbalanced-learn': { 0.6: 2019, 0.8: 2021, 0.12: 2024 }, XGBoost: { 1: 2020, 2.1: 2024 }, LightGBM: { 4: 2023 }, Pillow: { 10: 2023 }, OpenCV: { 3: 2015, 4: 2018, 4.4: 2020, 5: 2026 }, NLTK: { 3.9: 2024 }, joblib: { 0.12: 2018 },
};

// Names that moved or were renamed. "=x" means: write x as it is.
const PATHS = {};
const paths = (lib, v, list) => { for (const pair of list.trim().split(/\s*\n\s*/)) { const [from, to, ...why] = pair.split(/\s+/); for (const f of from.split('|')) PATHS[f] = { to, lib, v, why: why.join(' ') }; } };
const pre = (p, s) => s.trim().split(/\s*\n\s*/).map(l => l.split(/\s+/)).map(([a, b, ...w]) => `${a.split('|').map(x => p + x).join('|')} ${/^=|\./.test(b) ? b : p + b} ${w.join(' ')}`).join('\n');

paths('NumPy', 1.24, pre('numpy.', `float =float It was only another name for float.
int =int It was only another name for int.
object =object
str =str
complex =complex
unicode =str`));
paths('NumPy', 2, pre('numpy.', `float_ float64
complex_ complex128
string_ bytes_
unicode_ str_
Inf|Infinity|infty|PINF inf
NINF =-np.inf
NaN|NAN nan
round_ round
product prod
cumproduct cumprod
sometrue any
alltrue all
mat asmatrix
int0 intp
bool8 bool_
safe_eval ast.literal_eval`));
paths('NumPy', 2.4, pre('numpy.', `in1d isin
trapz trapezoid
row_stack vstack`));
paths('NumPy', 1.18, 'numpy.rank numpy.ndim');
paths('NumPy', 2, `numpy.lib.pad numpy.pad
numpy.loads pickle.loads`);
paths('pandas', 2, `pandas.datetime datetime.datetime
pandas.np numpy`);
paths('pandas', 3, `pandas.io.json.json_normalize pandas.json_normalize`);
paths('pandas', 2, `pandas.Int64Index|pandas.Float64Index|pandas.UInt64Index pandas.Index
pandas.util.testing.assert_frame_equal pandas.testing.assert_frame_equal
pandas.util.testing.assert_series_equal pandas.testing.assert_series_equal`);
paths('seaborn', 0.9, 'seaborn.lvplot seaborn.boxenplot');
paths('pandas', 0.25, `pandas.TimeSeries pandas.Series
pandas.get_store pandas.HDFStore
pandas.ordered_merge pandas.merge_ordered
pandas.scatter_matrix|pandas.tools.plotting.scatter_matrix pandas.plotting.scatter_matrix`);
paths('scikit-learn', 0.23, `sklearn.externals.joblib joblib joblib is a package of its own now.
sklearn.externals.six.StringIO io.StringIO
sklearn.externals.six.moves.xrange =range
sklearn.externals.six.moves.zip =zip
sklearn.externals.six six`);
paths('scikit-learn', 0.22, `sklearn.preprocessing.Imputer|sklearn.preprocessing.imputation.Imputer sklearn.impute.SimpleImputer
sklearn.covariance.GraphLasso sklearn.covariance.GraphicalLasso
sklearn.covariance.GraphLassoCV sklearn.covariance.GraphicalLassoCV
sklearn.covariance.graph_lasso sklearn.covariance.graphical_lasso
sklearn.datasets.base.Bunch|sklearn.datasets.Bunch sklearn.utils.Bunch
sklearn.utils.safe_indexing sklearn.utils._safe_indexing
sklearn.datasets.species_distributions.construct_grids sklearn.datasets._species_distributions.construct_grids
sklearn.datasets.twenty_newsgroups.strip_newsgroup_footer sklearn.datasets._twenty_newsgroups.strip_newsgroup_footer
sklearn.datasets.twenty_newsgroups.strip_newsgroup_quoting sklearn.datasets._twenty_newsgroups.strip_newsgroup_quoting
sklearn.datasets.twenty_newsgroups.strip_newsgroup_header sklearn.datasets._twenty_newsgroups.strip_newsgroup_header
sklearn.utils.extmath.logsumexp scipy.special.logsumexp
sklearn.utils.extmath.norm scipy.linalg.norm
sklearn.utils.extmath.pinvh scipy.linalg.pinvh`);
paths('scikit-learn', 1.3, 'sklearn.neighbors.DistanceMetric sklearn.metrics.DistanceMetric');
paths('scikit-learn', '0.20', `sklearn.mixture.GMM sklearn.mixture.GaussianMixture
sklearn.mixture.DPGMM|sklearn.mixture.VBGMM sklearn.mixture.BayesianGaussianMixture
sklearn.cross_validation.LabelKFold sklearn.model_selection.GroupKFold
sklearn.cross_validation.LabelShuffleSplit sklearn.model_selection.GroupShuffleSplit
sklearn.cross_validation.LeaveOneLabelOut sklearn.model_selection.LeaveOneGroupOut
sklearn.cross_validation.LeavePLabelOut sklearn.model_selection.LeavePGroupsOut
sklearn.cross_validation.FitFailedWarning sklearn.exceptions.FitFailedWarning
sklearn.datasets.load_lfw_people sklearn.datasets.fetch_lfw_people
sklearn.datasets.load_lfw_pairs sklearn.datasets.fetch_lfw_pairs
sklearn.decomposition.ProjectedGradientNMF sklearn.decomposition.NMF
sklearn.lda.LDA sklearn.discriminant_analysis.LinearDiscriminantAnalysis
sklearn.qda.QDA sklearn.discriminant_analysis.QuadraticDiscriminantAnalysis`);
paths('SciPy', 1.12, 'array zeros ones mean std var median sqrt exp log log10 sin cos tan pi arange linspace dot sum max min argmax argmin eye reshape polyfit polyval random concatenate absolute where interp'.split(' ').map(f => `scipy.${f} numpy.${f} SciPy no longer repeats what NumPy already has.`).join('\n'));
paths('SciPy', 1.14, `scipy.integrate.trapz scipy.integrate.trapezoid
scipy.integrate.simps scipy.integrate.simpson
scipy.integrate.cumtrapz scipy.integrate.cumulative_trapezoid`);
paths('SciPy', 1.13, `scipy.linalg.triu numpy.triu
scipy.linalg.tril numpy.tril`);
paths('SciPy', 1.3, `scipy.misc.comb scipy.special.comb
scipy.misc.factorial scipy.special.factorial
scipy.misc.logsumexp scipy.special.logsumexp`);
paths('SciPy', 1.13, 'hann hamming blackman bartlett gaussian boxcar triang kaiser tukey parzen flattop cosine'.split(' ').map(w => `scipy.signal.${w} scipy.signal.windows.${w}`).join('\n'));
paths('SciPy', 1.9, 'scipy.linalg.pinv2 scipy.linalg.pinv');
paths('SciPy', 1.12, `scipy.misc.face scipy.datasets.face It needs one more package: pooch.
scipy.misc.ascent scipy.datasets.ascent
scipy.misc.electrocardiogram scipy.datasets.electrocardiogram`);
paths('SciPy', 1, 'scipy.stats.chisqprob scipy.stats.chi2.sf');
paths('Matplotlib', 3.9, 'matplotlib.cm.get_cmap matplotlib.pyplot.get_cmap');
paths('Matplotlib', 3, 'matplotlib.backends.backend_tkagg.NavigationToolbar2TkAgg matplotlib.backends.backend_tkagg.NavigationToolbar2Tk');
paths('Matplotlib', 2.2, `matplotlib.cm.spectral matplotlib.cm.nipy_spectral
matplotlib.mlab.normpdf scipy.stats.norm.pdf
mpl_toolkits.axes_grid.make_axes_locatable mpl_toolkits.axes_grid1.make_axes_locatable`);
paths('Keras', 2.6, `keras.objectives.mse keras.losses.mse
keras.utils.visualize_util.plot keras.utils.plot_model
keras.utils.visualize_util.model_to_dot keras.utils.model_to_dot
keras.engine.topology.InputLayer|keras.engine.input_layer.InputLayer|keras.engine.InputLayer keras.layers.InputLayer
keras.engine.topology.InputSpec|keras.engine.base_layer.InputSpec|keras.engine.InputSpec keras.layers.InputSpec
keras.engine.topology.get_source_inputs|keras.engine.get_source_inputs keras.utils.get_source_inputs
keras.layers.Deconvolution2D keras.layers.Conv2DTranspose
keras.layers.AtrousConvolution2D keras.layers.Conv2D
keras.layers.AtrousConvolution1D keras.layers.Conv1D
keras.regularizers.activity_l1 keras.regularizers.l1
keras.regularizers.activity_l2 keras.regularizers.l2
keras.regularizers.l1l2|keras.regularizers.activity_l1l2|keras.regularizers.WeightRegularizer|keras.regularizers.L1L2Regularizer keras.regularizers.L1L2
keras.constraints.maxnorm keras.constraints.MaxNorm
keras.constraints.nonneg keras.constraints.NonNeg
keras.constraints.unitnorm keras.constraints.UnitNorm
keras.initializations keras.initializers
keras.losses.cosine_proximity keras.losses.cosine_similarity
keras.metrics.cosine_proximity keras.metrics.cosine_similarity
keras.losses.kullback_leibler_divergence keras.losses.kl_divergence
keras.metrics.kullback_leibler_divergence keras.metrics.kl_divergence
keras.layers.CuDNNLSTM keras.layers.LSTM It uses the graphics card by itself now.
keras.layers.CuDNNGRU keras.layers.GRU It uses the graphics card by itself now.
keras.optimizers.adam keras.optimizers.Adam
keras.optimizers.sgd keras.optimizers.SGD
keras.optimizers.rmsprop keras.optimizers.RMSprop
keras.optimizers.adagrad keras.optimizers.Adagrad
keras.optimizers.adadelta keras.optimizers.Adadelta
keras.engine.topology.Layer|keras.engine.base_layer.Layer|keras.engine.Layer keras.layers.Layer
keras.engine.topology.Input|keras.engine.input_layer.Input|keras.engine.Input keras.layers.Input
keras.engine.training.Model|keras.engine.Model keras.models.Model
keras.backend.image_dim_ordering keras.backend.image_data_format It answers channels_first or channels_last instead of th or tf.`);
paths('Keras', 3, 'mean sum square abs sqrt exp log max min argmax argmin equal cast concatenate reshape stack maximum minimum clip round sigmoid softmax relu tanh dot ones zeros ones_like zeros_like shape expand_dims squeeze transpose cumsum prod greater less not_equal any all std var sign sin cos repeat tile categorical_crossentropy binary_crossentropy'.split(' ').map(f => `keras.backend.${f} keras.ops.${f}`).join('\n'));
paths('TensorFlow', 2, `tensorflow.log tensorflow.math.log
tensorflow.is_nan tensorflow.math.is_nan
tensorflow.count_nonzero tensorflow.math.count_nonzero
tensorflow.random_normal tensorflow.random.normal
tensorflow.random_uniform tensorflow.random.uniform
tensorflow.truncated_normal tensorflow.random.truncated_normal
tensorflow.set_random_seed tensorflow.random.set_seed
tensorflow.arg_max tensorflow.argmax
tensorflow.matrix_inverse tensorflow.linalg.inv
tensorflow.read_file tensorflow.io.read_file`);
paths('statsmodels', 0.13, 'statsmodels.tsa.arima_model.ARIMA|statsmodels.api.tsa.ARIMA statsmodels.tsa.arima.model.ARIMA');
paths('statsmodels', 0.13, 'statsmodels.robust.scale.stand_mad|statsmodels.api.robust.scale.stand_mad statsmodels.robust.scale.mad');
paths('statsmodels', 0.11, 'OLS GLS WLS GLM Logit Probit Poisson MNLogit'.split(' ').map(m => `statsmodels.formula.api.${m} statsmodels.api.${m} The formula part only has the small letter versions, such as ols.`).join('\n'));
paths('Pillow', 10, 'PIL.Image.ANTIALIAS PIL.Image.LANCZOS');
paths('Python', 3, 'Image PIL.Image The old PIL package is called Pillow now.');
paths('OpenCV', 4.4, 'cv2.xfeatures2d.SIFT_create cv2.SIFT_create');
paths('OpenCV', 3, `cv2.CV_LOAD_IMAGE_GRAYSCALE cv2.IMREAD_GRAYSCALE
cv2.CV_LOAD_IMAGE_COLOR cv2.IMREAD_COLOR
cv2.CV_LOAD_IMAGE_UNCHANGED cv2.IMREAD_UNCHANGED
cv2.cv.CV_BGR2GRAY cv2.COLOR_BGR2GRAY`);
paths('Python', '3.10', 'Iterable Iterator Mapping MutableMapping Sequence MutableSequence Callable Hashable Sized Container Set MutableSet'.split(' ').map(c => `collections.${c} collections.abc.${c}`).join('\n'));
paths('Python', 3, `cPickle pickle
urllib2 urllib.request
StringIO|cStringIO io
StringIO.StringIO|cStringIO.StringIO io.StringIO
urllib.urlopen|urllib2.urlopen urllib.request.urlopen
urllib2.Request urllib.request.Request
urllib.urlretrieve urllib.request.urlretrieve
urllib.urlencode urllib.parse.urlencode
urllib.quote urllib.parse.quote
itertools.izip =zip
itertools.imap =map
ConfigParser configparser
Queue queue
Tkinter tkinter
sys.maxint sys.maxsize
string.letters string.ascii_letters
os.getcwdu os.getcwd`);
paths('Python', 3.8, 'time.clock time.perf_counter');
paths('Python', 3.9, 'fractions.gcd math.gcd');
paths('Python', 3.11, 'inspect.getargspec inspect.getfullargspec');

// Whole modules that moved. The names inside kept their names.
const MODULES = [];
const modules = (lib, v, to, from) => from.split(' ').forEach(f => MODULES.push([f, to, lib, v]));
modules('scikit-learn', '0.20', 'sklearn.model_selection', 'sklearn.cross_validation sklearn.grid_search sklearn.learning_curve');
for (const [pack, list] of Object.entries({ ensemble: 'forest gradient_boosting weight_boosting bagging voting voting_classifier base iforest', tree: 'tree export', neighbors: 'kde classification regression unsupervised nearest_centroid base graph approximate lof', linear_model: 'logistic base ridge coordinate_descent stochastic_gradient perceptron bayes least_angle ransac huber omp theil_sen passive_aggressive randomized_l1 sag', cluster: 'k_means_ hierarchical dbscan_ mean_shift_ spectral birch affinity_propagation_ bicluster', covariance: 'empirical_covariance_ graph_lasso_ outlier_detection robust_covariance shrunk_covariance_ elliptic_envelope', cross_decomposition: 'cca_ pls_', metrics: 'classification regression ranking scorer', 'metrics.cluster': 'bicluster supervised unsupervised', preprocessing: 'data label imputation', decomposition: 'pca nmf online_lda truncated_svd fastica_ kernel_pca dict_learning factor_analysis incremental_pca sparse_pca', svm: 'classes base bounds', mixture: 'gmm dpgmm gaussian_mixture bayesian_mixture', manifold: 't_sne mds isomap locally_linear spectral_embedding_', datasets: 'samples_generator base lfw twenty_newsgroups california_housing olivetti_faces covtype rcv1 species_distributions svmlight_format mldata mlcomp', feature_extraction: 'dict_vectorizer hashing', feature_selection: 'univariate_selection rfe from_model variance_threshold base', neural_network: 'multilayer_perceptron rbm', gaussian_process: 'gpr gpc gaussian_process', semi_supervised: 'label_propagation' })) modules('scikit-learn', 0.24, 'sklearn.' + pack, list.split(' ').map(m => `sklearn.${pack}.${m}`).join(' '));
modules('scikit-learn', 0.23, 'sklearn.inspection', 'sklearn.ensemble.partial_dependence');
modules('scikit-learn', 0.23, 'joblib', 'sklearn.externals.joblib');
modules('scikit-learn', 0.23, 'six', 'sklearn.externals.six');
modules('pandas', 0.25, 'pandas', 'pandas.stats.moments');
modules('seaborn', 0.9, 'seaborn', 'seaborn.linearmodels seaborn.timeseries seaborn.apionly');
modules('scikit-learn', 0.24, 'sklearn.utils._testing', 'sklearn.utils.testing');
modules('pandas', 0.25, 'pandas.plotting', 'pandas.tools.plotting');
modules('Keras', 2.6, 'keras.layers', 'core convolutional recurrent normalization embeddings pooling wrappers advanced_activations merge noise local convolutional_recurrent cudnn_recurrent'.split(' ').map(m => 'keras.layers.' + m).join(' '));
modules('Keras', 2.6, 'keras.utils', 'keras.utils.np_utils keras.utils.vis_utils keras.utils.generic_utils keras.utils.data_utils');
modules('Keras', 2.6, 'keras.losses', 'keras.objectives');
for (const [pack, list] of Object.entries({ stats: 'stats kde morestats', ndimage: 'filters fourier interpolation measurements morphology', signal: 'signaltools filter_design fir_filter_design ltisys spectral waveforms wavelets bsplines', interpolate: 'interpolate fitpack fitpack2 ndgriddata polyint rbf', optimize: 'optimize minpack zeros nonlin lbfgsb slsqp', linalg: 'basic decomp decomp_svd decomp_qr decomp_lu decomp_cholesky matfuncs special_matrices', sparse: 'csr csc coo lil dok bsr dia base construct', spatial: 'kdtree ckdtree qhull', special: 'basic orthogonal', integrate: 'quadpack odepack', constants: 'codata' })) modules('SciPy', 1.8, 'scipy.' + pack, list.split(' ').map(m => `scipy.${pack}.${m}`).join(' '));
modules('Matplotlib', 3.6, 'mpl_toolkits.axes_grid1', 'mpl_toolkits.axes_grid');

// Settings of a function or class that were renamed, removed or got other values.
// { kw: 'new name' } renames, { kw: null } removes, { kw: { old: new } } changes the value, a function does more.
const KWARGS = {};
const kwargs = (lib, v, where, change, why = {}) => where.split(' ').forEach(w => { for (const k in change) (KWARGS[w] ||= {})[k] = { change: change[k], lib, v, why: why[k] || '' }; });
const sk = (pack, list) => list.split(' ').map(c => `sklearn.${pack}.${c}`).join(' ');
const ERRORS = { mse: 'squared_error', mae: 'absolute_error', friedman_mse: 'squared_error' };

kwargs('scikit-learn', 1.4, sk('preprocessing', 'OneHotEncoder'), { sparse: 'sparse_output' });
kwargs('scikit-learn', 0.22, sk('impute', 'SimpleImputer'), { axis: null, missing_values: { NaN: '=np.nan' } }, { axis: 'It always works on columns now.' });
kwargs('scikit-learn', '1.10', sk('linear_model', 'LogisticRegression'), { n_jobs: null, solver: { liblinear: null } }, { n_jobs: 'It had no effect any more.', solver: 'liblinear is going away and cannot handle three or more classes. Without it, scikit-learn picks a solver that fits.' });
kwargs('scikit-learn', 1.3, sk('ensemble', 'RandomForestClassifier ExtraTreesClassifier GradientBoostingClassifier') + ' ' + sk('tree', 'DecisionTreeClassifier ExtraTreeClassifier'), { max_features: { auto: 'sqrt' } }, { max_features: '“sqrt” is what “auto” meant.' });
kwargs('scikit-learn', 1.3, sk('ensemble', 'RandomForestRegressor ExtraTreesRegressor GradientBoostingRegressor') + ' ' + sk('tree', 'DecisionTreeRegressor ExtraTreeRegressor'), { max_features: { auto: '=1.0' } }, { max_features: '1.0 means all columns, which is what “auto” meant here.' });
kwargs('scikit-learn', 1.2, sk('ensemble', 'RandomForestRegressor ExtraTreesRegressor') + ' ' + sk('tree', 'DecisionTreeRegressor ExtraTreeRegressor'), { criterion: ERRORS });
kwargs('scikit-learn', '1.10', sk('ensemble', 'GradientBoostingRegressor GradientBoostingClassifier'), { criterion: null }, { criterion: 'It has no effect any more.' });
kwargs('scikit-learn', 1.3, sk('ensemble', 'GradientBoostingClassifier'), { loss: { deviance: 'log_loss' } });
kwargs('scikit-learn', 1.2, sk('ensemble', 'GradientBoostingRegressor'), { loss: { ls: 'squared_error', lad: 'absolute_error' } });
kwargs('scikit-learn', 1.3, sk('linear_model', 'SGDClassifier'), { loss: { log: 'log_loss', squared_loss: 'squared_error' } });
kwargs('scikit-learn', 1.2, sk('linear_model', 'SGDRegressor'), { loss: { squared_loss: 'squared_error' } });
kwargs('scikit-learn', 0.21, sk('linear_model', 'SGDClassifier SGDRegressor Perceptron'), { n_iter: 'max_iter' });
kwargs('scikit-learn', 1, sk('ensemble', 'RandomForestClassifier RandomForestRegressor ExtraTreesClassifier ExtraTreesRegressor GradientBoostingClassifier GradientBoostingRegressor') + ' ' + sk('tree', 'DecisionTreeClassifier DecisionTreeRegressor'), { min_impurity_split: null }, { min_impurity_split: 'min_impurity_decrease does a similar job.' });
kwargs('scikit-learn', 0.24, sk('tree', 'DecisionTreeClassifier DecisionTreeRegressor') + ' ' + sk('ensemble', 'GradientBoostingClassifier GradientBoostingRegressor'), { presort: null });
kwargs('scikit-learn', 1.2, sk('linear_model', 'LinearRegression'), { normalize: null }, { normalize: 'It never changed the predictions of plain linear regression.' });
kwargs('scikit-learn', 1.2, sk('linear_model', 'Ridge Lasso ElasticNet RidgeCV LassoCV ElasticNetCV Lars LassoLars LarsCV LassoLarsCV LassoLarsIC RidgeClassifier RidgeClassifierCV BayesianRidge ARDRegression MultiTaskLasso MultiTaskLassoCV MultiTaskElasticNet MultiTaskElasticNetCV OrthogonalMatchingPursuit OrthogonalMatchingPursuitCV'), { normalize: null }, { normalize: 'To get the same effect, put a StandardScaler in front with make_pipeline and choose alpha again.' });
kwargs('scikit-learn', 1, sk('cluster', 'KMeans'), { n_jobs: null, precompute_distances: null });
kwargs('scikit-learn', 1.3, sk('cluster', 'KMeans'), { algorithm: { full: 'lloyd', auto: 'lloyd' } });
kwargs('scikit-learn', 1.4, sk('cluster', 'AgglomerativeClustering FeatureAgglomeration'), { affinity: 'metric' });
kwargs('scikit-learn', 1.4, sk('ensemble', 'AdaBoostClassifier AdaBoostRegressor BaggingClassifier BaggingRegressor') + ' sklearn.calibration.CalibratedClassifierCV', { base_estimator: 'estimator' });
kwargs('scikit-learn', 1.3, sk('linear_model', 'RANSACRegressor'), { base_estimator: 'estimator', residual_metric: null, loss: { absolute_loss: 'absolute_error', squared_loss: 'squared_error' } });
kwargs('scikit-learn', 1.3, 'sklearn.calibration.calibration_curve', { normalize: null });
kwargs('scikit-learn', 0.22, sk('cluster', 'AgglomerativeClustering'), { pooling_func: null, n_components: null });
kwargs('scikit-learn', 0.21, sk('cluster', 'DBSCAN dbscan'), { random_state: null }, { random_state: 'DBSCAN does not use chance.' });
kwargs('scikit-learn', 1.8, sk('cluster', 'Birch'), { copy: null });
kwargs('scikit-learn', 1.2, sk('linear_model', 'lasso_path enet_path'), { fit_intercept: null, normalize: null });
kwargs('scikit-learn', 1, sk('cluster', 'SpectralBiclustering SpectralCoclustering k_means'), { n_jobs: null, precompute_distances: null });
kwargs('scikit-learn', 1.6, sk('model_selection', 'cross_val_score cross_validate cross_val_predict'), { fit_params: 'params' });
kwargs('scikit-learn', '0.20', sk('model_selection', 'permutation_test_score cross_val_score cross_val_predict learning_curve'), { labels: 'groups' });
kwargs('scikit-learn', 0.21, sk('model_selection', 'GridSearchCV RandomizedSearchCV'), { fit_params: null }, { fit_params: 'Give these settings to fit instead.' });
kwargs('scikit-learn', 1.6, 'sklearn.datasets.make_sparse_spd_matrix', { dim: 'n_dim' });
kwargs('scikit-learn', 1.4, sk('decomposition', 'MiniBatchDictionaryLearning MiniBatchSparsePCA dict_learning_online'), { n_iter: 'max_iter' }, { n_iter: 'It counts whole passes over the data now, so a smaller number may do.' });
kwargs('scikit-learn', 1.2, sk('decomposition', 'NMF MiniBatchNMF'), { alpha: 'alpha_W', nls_max_iter: null, sparseness: null, beta: null, eta: null });
kwargs('scikit-learn', 0.21, sk('discriminant_analysis', 'QuadraticDiscriminantAnalysis'), { store_covariances: 'store_covariance' });
kwargs('scikit-learn', 0.21, 'sklearn.feature_extraction.FeatureHasher sklearn.feature_extraction.text.HashingVectorizer', { non_negative: { True: ['alternate_sign', 'False'], False: null } });
kwargs('scikit-learn', 0.19, sk('feature_selection', 'RFE RFECV'), { estimator_params: null });
kwargs('scikit-learn', 1.5, sk('linear_model', 'BayesianRidge ARDRegression'), { n_iter: 'max_iter' });
kwargs('scikit-learn', 1.9, sk('linear_model', 'LassoCV ElasticNetCV MultiTaskLassoCV MultiTaskElasticNetCV'), { n_alphas: 'alphas' });
kwargs('scikit-learn', 0.22, sk('linear_model', 'Lars LarsCV'), { positive: null });
kwargs('scikit-learn', 1.8, sk('linear_model', 'TheilSenRegressor'), { copy_X: null });
kwargs('scikit-learn', 1.8, sk('linear_model', 'LogisticRegressionCV'), { multi_class: null });
kwargs('scikit-learn', '1.10', sk('linear_model', 'LogisticRegressionCV'), { penalty: { l2: null, l1: ['l1_ratios', '[1]'] } });
kwargs('scikit-learn', '1.10', sk('manifold', 'MDS'), { dissimilarity: 'metric', metric: { True: ['metric_mds', 'True'], False: ['metric_mds', 'False'] } });
kwargs('scikit-learn', 0.22, 'sklearn.metrics.auc', { reorder: null });
kwargs('scikit-learn', 1.7, 'sklearn.metrics.brier_score_loss', { y_prob: 'y_proba' });
kwargs('scikit-learn', 1.7, 'sklearn.metrics.precision_recall_curve', { probas_pred: 'y_score' });
kwargs('scikit-learn', 1.5, 'sklearn.metrics.log_loss', { eps: null });
kwargs('scikit-learn', 0.23, 'sklearn.metrics.hamming_loss', { labels: null, classes: null });
kwargs('scikit-learn', 0.22, sk('metrics', 'pairwise_distances_argmin pairwise_distances_argmin_min pairwise.pairwise_distances_argmin pairwise.pairwise_distances_argmin_min'), { batch_size: null });
kwargs('scikit-learn', 1.4, 'sklearn.metrics.pairwise.manhattan_distances', { sum_over_features: null });
kwargs('scikit-learn', 0.22, sk('preprocessing', 'FunctionTransformer'), { pass_y: null });
kwargs('scikit-learn', 0.22, sk('preprocessing', 'OneHotEncoder'), { n_values: null });
kwargs('scikit-learn', 0.21, sk('semi_supervised', 'LabelPropagation'), { alpha: null });
kwargs('scikit-learn', 0.22, sk('svm', 'OneClassSVM'), { random_state: null });
kwargs('scikit-learn', 1.8, 'sklearn.utils.check_array sklearn.utils.check_X_y sklearn.utils.validation.check_array', { force_all_finite: 'ensure_all_finite', warn_on_dtype: null });
kwargs('scikit-learn', '0.20', sk('mixture', 'GaussianMixture BayesianGaussianMixture'), { n_iter: 'max_iter', thresh: null, params: null, min_covar: 'reg_covar', init_params: { wmc: null, wm: null, wc: null, mc: null, m: null, c: null, w: null, '': null } });
kwargs('scikit-learn', '0.20', sk('mixture', 'BayesianGaussianMixture'), { alpha: 'weight_concentration_prior' });
kwargs('scikit-learn', 1.8, sk('ensemble', 'AdaBoostClassifier'), { algorithm: null }, { algorithm: 'There is only one method left.' });
kwargs('scikit-learn', 0.24, sk('model_selection', 'GridSearchCV RandomizedSearchCV'), { iid: null });
kwargs('scikit-learn', 0.24, sk('ensemble', 'IsolationForest'), { behaviour: null });
kwargs('scikit-learn', 1.7, sk('manifold', 'TSNE'), { n_iter: 'max_iter' });
kwargs('scikit-learn', 0.21, sk('decomposition', 'LatentDirichletAllocation'), { n_topics: 'n_components' });
kwargs('scikit-learn', 1.7, sk('linear_model', 'RidgeCV'), { store_cv_values: 'store_cv_results' });
kwargs('scikit-learn', '0.20', sk('model_selection', 'cross_val_score cross_validate GridSearchCV RandomizedSearchCV cross_val_predict learning_curve validation_curve'), { scoring: { mean_squared_error: 'neg_mean_squared_error', mean_absolute_error: 'neg_mean_absolute_error', median_absolute_error: 'neg_median_absolute_error', log_loss: 'neg_log_loss' } }, { scoring: 'The scores are negative, so that higher is always better.' });
kwargs('pandas', 2, 'pandas.read_csv pandas.read_table', { warn_bad_lines: null, prefix: null, mangle_dupe_cols: null });
kwargs('pandas', 3, 'pandas.read_csv pandas.read_table', { delim_whitespace: { True: ['sep', "r'\\s+'"], False: null }, infer_datetime_format: null, keep_date_col: null }, { infer_datetime_format: 'pandas always does this now.' });
kwargs('pandas', 3, 'pandas.to_datetime', { infer_datetime_format: null }, { infer_datetime_format: 'pandas always does this now.' });
kwargs('pandas', 1, 'pandas.read_excel', { sheetname: 'sheet_name', skip_footer: 'skipfooter', parse_cols: 'usecols' });
kwargs('pandas', 2, 'pandas.read_excel', { convert_float: null, mangle_dupe_cols: null });
kwargs('pandas', 1, 'pandas.read_csv pandas.read_table', { skip_footer: 'skipfooter', tupleize_cols: null, compact_ints: null });
kwargs('pandas', 1, 'pandas.read_stata', { index: 'index_col', encoding: null });
kwargs('pandas', 1, 'pandas.read_json', { numpy: null });
kwargs('pandas', 0.25, 'pandas.to_datetime pandas.to_timedelta', { coerce: { True: ['errors', "'coerce'"], False: null }, box: null });
kwargs('pandas', 2, 'pandas.date_range pandas.bdate_range', { closed: { left: ['inclusive', "'left'"], right: ['inclusive', "'right'"], None: null } });
kwargs('Matplotlib', 3.1, 'matplotlib.pyplot.hist', { normed: 'density' });
kwargs('Matplotlib', 2.2, 'matplotlib.pyplot.subplot matplotlib.pyplot.axes', { axisbg: 'facecolor' });
kwargs('Matplotlib', 3.6, 'matplotlib.pyplot.grid', { b: 'visible' });
kwargs('Matplotlib', 3.8, 'matplotlib.pyplot.contour matplotlib.pyplot.contourf', { linetypes: null }, { linetypes: 'It was ignored before. You may have meant linestyles.' });
kwargs('Matplotlib', 3.11, 'matplotlib.pyplot.boxplot', { labels: 'tick_labels' });
kwargs('Matplotlib', 3.11, 'matplotlib.pyplot.boxplot matplotlib.pyplot.violinplot', { vert: { False: ['orientation', "'horizontal'"], True: null, 0: ['orientation', "'horizontal'"], 1: null } });
kwargs('Matplotlib', 3.8, 'matplotlib.pyplot.stem', { use_line_collection: null });
kwargs('Matplotlib', 3.1, 'matplotlib.use', { warn: null });
kwargs('Matplotlib', 3.6, 'matplotlib.pyplot.savefig', { frameon: null });
kwargs('seaborn', 0.9, 'seaborn.catplot seaborn.lmplot seaborn.pairplot seaborn.FacetGrid seaborn.PairGrid seaborn.jointplot', { size: 'height' });
kwargs('seaborn', 0.12, 'seaborn.barplot seaborn.pointplot seaborn.lineplot seaborn.catplot', { ci: { None: ['errorbar', 'None'], sd: ['errorbar', "'sd'"] } });
kwargs('seaborn', 0.11, 'seaborn.kdeplot', { shade: 'fill', bw: 'bw_method', kernel: null, shade_lowest: { True: ['thresh', '0'], False: null } });
kwargs('seaborn', 0.11, 'seaborn.jointplot', { stat_func: null, annot_kws: null }, { stat_func: 'scipy.stats.pearsonr(x, y) gives the number.' });
kwargs('seaborn', 0.9, 'seaborn.JointGrid', { size: 'height' });
kwargs('seaborn', 0.13, 'seaborn.violinplot', { scale: 'density_norm', bw: 'bw_method' });
kwargs('seaborn', 0.13, 'seaborn.stripplot seaborn.swarmplot', { split: 'dodge' });
kwargs('statsmodels', 0.14, 'statsmodels.tsa.seasonal.seasonal_decompose statsmodels.api.tsa.seasonal_decompose', { freq: 'period' });
kwargs('imbalanced-learn', 0.6, 'imblearn.over_sampling.SMOTE imblearn.over_sampling.RandomOverSampler imblearn.under_sampling.RandomUnderSampler imblearn.over_sampling.ADASYN imblearn.combine.SMOTETomek', { ratio: 'sampling_strategy' });
kwargs('imbalanced-learn', 0.12, 'imblearn.over_sampling.SMOTE', { kind: null, n_jobs: null });
kwargs('imbalanced-learn', 0.6, 'imblearn.under_sampling.RandomUnderSampler', { return_indices: null }, { return_indices: 'The row numbers are in sample_indices_ after fitting.' });
kwargs('XGBoost', 2.1, 'xgboost.XGBClassifier xgboost.XGBRegressor', { use_label_encoder: null, silent: null, objective: { 'reg:linear': 'reg:squarederror' } });
kwargs('LightGBM', 4, 'lightgbm.Dataset', { silent: null });

kwargs('joblib', 0.12, 'joblib.Memory', { cachedir: 'location' });

const OPT = 'Adam SGD RMSprop Adagrad Adadelta Adamax Nadam'.split(' ').map(o => 'keras.optimizers.' + o).join(' ');
kwargs('Keras', 3, OPT, { lr: 'learning_rate', decay: null }, { decay: 'To lower the learning rate over time, pass a schedule such as keras.optimizers.schedules.ExponentialDecay.' });
const LAYERS = 'Dense LSTM GRU SimpleRNN Conv1D Conv2D Conv3D Convolution1D Convolution2D MaxPooling1D MaxPooling2D MaxPooling3D AveragePooling2D Embedding Dropout BatchNormalization SeparableConv2D Conv2DTranspose UpSampling2D ZeroPadding2D GlobalAveragePooling2D Activation Flatten Reshape'.split(' ').map(l => 'keras.layers.' + l);
kwargs('Keras', 2.6, LAYERS.join(' '), { init: 'kernel_initializer', W_regularizer: 'kernel_regularizer', b_regularizer: 'bias_regularizer', W_constraint: 'kernel_constraint', border_mode: 'padding', subsample: 'strides', nb_filter: 'filters', dim_ordering: { th: ['data_format', "'channels_first'"], tf: ['data_format', "'channels_last'"] } });
kwargs('Keras', 2.6, 'keras.layers.Dense keras.layers.LSTM keras.layers.GRU keras.layers.SimpleRNN', { output_dim: 'units', bias: 'use_bias' });
const LAYER = s => s.split(' ').map(l => 'keras.layers.' + l).join(' ');
kwargs('Keras', 2.6, LAYER('Conv1D Conv2D Conv3D Convolution1D Convolution2D Convolution3D SeparableConv2D Conv2DTranspose Dense LSTM GRU SimpleRNN'), { nb_filter: 'filters', filter_length: 'kernel_size', subsample_length: 'strides', atrous_rate: 'dilation_rate', bias: 'use_bias', b_constraint: 'bias_constraint', W_constraint: 'kernel_constraint', border_mode: 'padding', subsample: 'strides', init: 'kernel_initializer', W_regularizer: 'kernel_regularizer', b_regularizer: 'bias_regularizer' });
kwargs('Keras', 2.6, LAYER('MaxPooling1D AveragePooling1D'), { pool_length: 'pool_size', stride: 'strides', border_mode: 'padding' });
kwargs('Keras', 2.6, LAYER('MaxPooling2D MaxPooling3D AveragePooling2D AveragePooling3D Conv3D Convolution3D GlobalMaxPooling2D GlobalAveragePooling2D UpSampling2D UpSampling3D ZeroPadding2D ZeroPadding3D Cropping2D SpatialDropout2D'), { border_mode: 'padding', dim_ordering: { th: ['data_format', "'channels_first'"], tf: ['data_format', "'channels_last'"], default: null } });
kwargs('Keras', 2.6, LAYER('LSTM GRU SimpleRNN'), { inner_init: 'recurrent_initializer', inner_activation: 'recurrent_activation', dropout_W: 'dropout', dropout_U: 'recurrent_dropout', U_regularizer: 'recurrent_regularizer', forget_bias_init: { one: ['unit_forget_bias', 'True'], zero: ['unit_forget_bias', 'False'] }, consume_less: null, implementation: null });
kwargs('Keras', 2.6, LAYER('Embedding'), { init: 'embeddings_initializer', W_regularizer: 'embeddings_regularizer', W_constraint: 'embeddings_constraint', dropout: null }, { dropout: 'Add a SpatialDropout1D layer after it for the same effect.' });
kwargs('Keras', 2.6, LAYER('GaussianNoise'), { sigma: 'stddev' });
kwargs('Keras', 2.6, LAYER('SpatialDropout1D SpatialDropout2D GaussianDropout'), { p: 'rate' });
kwargs('Keras', 2.6, LAYER('UpSampling1D'), { length: 'size' });
kwargs('Keras', 2.6, LAYER('BatchNormalization'), { beta_init: 'beta_initializer', gamma_init: 'gamma_initializer' });
kwargs('Keras', 3, LAYER('LeakyReLU'), { alpha: 'negative_slope' });
kwargs('Keras', 2.6, 'keras.models.Model keras.Model', { input: 'inputs', output: 'outputs' });
kwargs('Keras', 2.6, 'keras.datasets.imdb.load_data keras.datasets.reuters.load_data', { nb_words: 'num_words' });
kwargs('Keras', 2.6, 'keras.utils.to_categorical', { nb_classes: 'num_classes' });
kwargs('Keras', 3, 'keras.callbacks.TensorBoard', { write_grads: null, batch_size: null, embeddings_layer_names: null, embeddings_data: null });
kwargs('Keras', 2.6, 'keras.optimizers.Nadam', { schedule_decay: null });
kwargs('Keras', 2.6, 'keras.constraints.MaxNorm', { m: 'max_value' });
kwargs('Keras', 2.6, 'keras.layers.Dropout', { p: 'rate' });
kwargs('Keras', 2.6, 'keras.layers.BatchNormalization', { mode: null });
kwargs('Keras', 3, 'keras.layers.Embedding', { input_length: null }, { input_length: 'Keras finds the length by itself.' });
kwargs('Keras', 3, 'keras.callbacks.ModelCheckpoint', { period: null });

// Functions that now want some of their inputs by name: how many may come without a name, and the names in order.
const NAMED = {
  'sklearn.metrics.confusion_matrix': [2, 'y_true y_pred labels'], 'sklearn.metrics.classification_report': [2, 'y_true y_pred labels target_names'], 'sklearn.metrics.precision_score': [2, 'y_true y_pred labels pos_label average'], 'sklearn.metrics.recall_score': [2, 'y_true y_pred labels pos_label average'], 'sklearn.metrics.f1_score': [2, 'y_true y_pred labels pos_label average'],
  'matplotlib.patches.Ellipse': [3, 'xy width height angle', 'Matplotlib', 3.8], 'matplotlib.patches.Rectangle': [3, 'xy width height angle', 'Matplotlib', 3.8], 'matplotlib.patches.Arc': [3, 'xy width height angle theta1 theta2', 'Matplotlib', 3.8], 'matplotlib.patches.RegularPolygon': [2, 'xy numVertices radius orientation', 'Matplotlib', 3.8],
  'sklearn.metrics.accuracy_score': [2, 'y_true y_pred normalize'], 'sklearn.metrics.roc_curve': [2, 'y_true y_score pos_label'], 'sklearn.feature_selection.RFE': [1, 'estimator n_features_to_select step'], 'sklearn.model_selection.validation_curve': [3, 'estimator X y param_name param_range'],
  'pandas.DataFrame.pivot': [0, 'index columns values', 'pandas', 2],
};
const PLOTS = 'scatterplot lineplot barplot boxplot violinplot stripplot swarmplot pointplot countplot regplot residplot jointplot kdeplot lmplot catplot boxenplot'.split(' ').map(p => 'seaborn.' + p);

// Methods whose name appears nowhere else, so the kind of object does not matter.
const METHODS = {
  iterkv: ['items', 'pandas', 0.25],
  iteritems: ['items', 'pandas', 2, 'Dictionaries lost it in Python 3 as well.'], as_matrix: ['to_numpy', 'pandas', 1], applymap: ['map', 'pandas', 3], get_feature_names: ['get_feature_names_out', 'scikit-learn', 1.2], fit_sample: ['fit_resample', 'imbalanced-learn', 0.8],
  fit_generator: ['fit', 'Keras', 3, 'fit takes generators too.'], predict_generator: ['predict', 'Keras', 3], evaluate_generator: ['evaluate', 'Keras', 3], tostring: ['tobytes', 'NumPy', 2.3], reindex_axis: ['reindex', 'pandas', 1], get_values: ['to_numpy', 'pandas', 1], convert_objects: ['infer_objects', 'pandas', 1], viewkeys: ['keys', 'Python', 3], itervalues: ['values', 'Python', 3], iterkeys: ['keys', 'Python', 3], viewitems: ['items', 'Python', 3],
};
// Attributes, used without brackets.
const ATTRIBUTES = { covars_: ['covariances_', 'scikit-learn', '0.20'], cv_mse_path_: ['mse_path_', 'scikit-learn', '0.20'], w_xaxis: ['xaxis', 'Matplotlib', 3.8], w_yaxis: ['yaxis', 'Matplotlib', 3.8], w_zaxis: ['zaxis', 'Matplotlib', 3.8], sigma_: ['var_', 'scikit-learn', 1.2], n_features_: ['n_features_in_', 'scikit-learn', 1.2], weekday_name: ['day_name()', 'pandas', 1], weekofyear: ['isocalendar().week', 'pandas', 2], best_ntree_limit: ['best_iteration', 'XGBoost', 2.1] };

// No new version exists, or a person has to decide.
const NOTES = {};
const note = (lib, v, say, list) => list.split(' ').forEach(p => { NOTES[p] = { lib, v, say }; });
note('scikit-learn', 1.2, 'The Boston housing data was taken out because one of its columns is racist. Use sklearn.datasets.fetch_california_housing instead. Its columns are different, so check the rest of the tutorial.', 'sklearn.datasets.load_boston');
note('scikit-learn', 0.22, 'The website behind it is gone. For MNIST, write fetch_openml("mnist_784", version=1, as_frame=False). The labels are text there, so add .astype(int) to target.', 'sklearn.datasets.fetch_mldata');
note('scikit-learn', '1.10', 'It is gone. SGDClassifier(loss="hinge", penalty=None, learning_rate="pa1", eta0=1.0) does the same. eta0 is the old C.', 'sklearn.linear_model.PassiveAggressiveClassifier');
note('scikit-learn', 0.21, 'It was taken out without a replacement. Try sklearn.feature_selection.SelectFromModel.', 'sklearn.linear_model.RandomizedLasso sklearn.linear_model.RandomizedLogisticRegression sklearn.linear_model.lasso_stability_path');
note('scikit-learn', '1.10', 'It is gone. SGDRegressor(loss="epsilon_insensitive", penalty=None, learning_rate="pa1", eta0=1.0) does the same. eta0 is the old C.', 'sklearn.linear_model.PassiveAggressiveRegressor');
note('scikit-learn', '0.20', 'GaussianProcessRegressor replaced it, with other settings: kernel=RBF() instead of corr and theta0, and predict(X, return_std=True) instead of eval_MSE.', 'sklearn.gaussian_process.GaussianProcess');
note('scikit-learn', 0.21, 'It is gone. Use NearestNeighbors, or the package annoy for very large data.', 'sklearn.neighbors.LSHForest');
note('scikit-learn', 0.21, 'It is gone. Download the data yourself and use load_files.', 'sklearn.datasets.load_mlcomp');
note('pandas', 0.25, 'It is a package of its own now. Install pandas-datareader and write from pandas_datareader import data.', 'pandas.io.data pandas.io.data.DataReader pandas.io.data.get_data_yahoo pandas.io.wb');
note('pandas', 0.25, 'It is gone. Use statsmodels: sm.OLS(y, sm.add_constant(x)).fit().', 'pandas.ols pandas.stats.api.ols pandas.stats.ols.MovingOLS');
note('pandas', 1, 'It is gone. A normal table can hold sparse columns: df.astype(pd.SparseDtype(float)).', 'pandas.SparseDataFrame pandas.SparseSeries');
note('pandas', 1, 'It is gone. Save the table with to_parquet or to_pickle instead.', 'pandas.read_msgpack pandas.to_msgpack');
note('seaborn', 0.9, 'It is gone. sns.heatmap(df.corr(), annot=True) shows the same.', 'seaborn.corrplot seaborn.symmatplot');
note('seaborn', 0.9, 'It is gone. Use lmplot with hue, or statsmodels.', 'seaborn.interactplot seaborn.coefplot');
note('Keras', 3, 'It is gone. Use keras.metrics.Precision(), Recall() or F1Score() as objects.', 'keras.metrics.precision keras.metrics.recall keras.metrics.fmeasure keras.metrics.fbeta_score keras.metrics.matthews_correlation');
note('Keras', 3, 'It is gone. Use keras.models.model_from_json.', 'keras.models.model_from_yaml keras.models.model_from_config');
note('Keras', 3, 'It is gone from Keras 3. To run the old code as it is, install tf-keras and write import tf_keras as keras.', 'keras.layers.LocallyConnected1D keras.layers.LocallyConnected2D keras.layers.MaxoutDense keras.layers.Highway keras.preprocessing.sequence.TimeseriesGenerator keras.preprocessing.sequence.skipgrams keras.preprocessing.sequence.make_sampling_table keras.utils.HDF5Matrix keras.utils.io_utils.HDF5Matrix');
note('TensorFlow', 2, 'There are no sessions any more. For the graphics card memory, use tf.config.experimental.set_memory_growth.', 'keras.backend.set_session keras.backend.get_session keras.backend.tensorflow_backend.set_session keras.backend.tensorflow_backend.get_session');
note('scikit-learn', 1.3, 'It is gone. Use sklearn.metrics.get_scorer_names() for the list.', 'sklearn.metrics.SCORERS');
note('scikit-learn', 0.23, 'It is gone. Use linear_sum_assignment from scipy.optimize.', 'sklearn.utils.linear_assignment_.linear_assignment');
note('scikit-learn', 0.23, 'It is now jaccard_score, and it works differently. For what the old one did, use accuracy_score.', 'sklearn.metrics.jaccard_similarity_score');
note('Keras', 3, 'Keras 3 has no Tokenizer. Use keras.layers.TextVectorization. To run the old code as it is, install tf-keras and write import tf_keras as keras.', 'keras.preprocessing.text.Tokenizer keras.preprocessing.text.one_hot keras.preprocessing.text.text_to_word_sequence keras.preprocessing.text');
note('Keras', 3, 'Keras 3 has no ImageDataGenerator. Use keras.utils.image_dataset_from_directory and layers such as keras.layers.RandomFlip. To run the old code as it is, install tf-keras and write import tf_keras as keras.', 'keras.preprocessing.image.ImageDataGenerator');
note('Keras', 2.6, 'It moved to a package of its own. Install scikeras and write from scikeras.wrappers import KerasClassifier or KerasRegressor. build_fn is now called model.', 'keras.wrappers.scikit_learn.KerasClassifier keras.wrappers.scikit_learn.KerasRegressor');
note('Keras', 2.6, 'It is gone. Use keras.distribution, or tf.distribute.MirroredStrategy.', 'keras.utils.multi_gpu_model keras.utils.training_utils.multi_gpu_model keras.utils.multi_gpu_utils.multi_gpu_model');
note('Keras', 2.6, 'It is gone. Use concatenate, add or multiply from keras.layers.', 'keras.layers.Merge keras.layers.merge');
note('SciPy', 1.3, 'It is gone. Write from PIL import Image, then np.array(Image.open(path)).', 'scipy.misc.imread scipy.ndimage.imread');
note('SciPy', 1.3, 'It is gone. Write from PIL import Image, then np.array(Image.fromarray(picture).resize((width, height))).', 'scipy.misc.imresize');
note('SciPy', 1.3, 'It is gone. Write from PIL import Image, then Image.fromarray(picture).save(path).', 'scipy.misc.imsave scipy.misc.toimage');
note('SciPy', 1.14, 'It is gone. For points on a grid, use scipy.interpolate.RegularGridInterpolator.', 'scipy.interpolate.interp2d');
note('SciPy', 1.3, 'It is gone. Use np.unique(values, return_counts=True).', 'scipy.stats.itemfreq');
note('Matplotlib', 2.2, 'It is gone. Use sklearn.decomposition.PCA.', 'matplotlib.mlab.PCA');
note('Matplotlib', 2.2, 'It is a package of its own now. Install mplfinance.', 'matplotlib.finance matplotlib.finance.candlestick_ohlc matplotlib.finance.quotes_historical_yahoo_ohlc');
note('seaborn', 0.9, 'It is gone. Use lineplot with your data in a long table: one row per point.', 'seaborn.tsplot');
note('statsmodels', 0.13, 'It is gone. Use ARIMA from statsmodels.tsa.arima.model with order=(p, 0, q).', 'statsmodels.tsa.arima_model.ARMA statsmodels.api.tsa.ARMA');
note('statsmodels', 0.13, 'It is gone. AutoReg from statsmodels.tsa.ar_model does this now, and it wants the number of lags.', 'statsmodels.tsa.ar_model.AR statsmodels.api.tsa.AR');
note('statsmodels', 0.14, 'It is gone. pd.get_dummies does the same.', 'statsmodels.api.categorical statsmodels.tools.tools.categorical');
note('OpenCV', 5, 'OpenCV 5 no longer has it in the main package. Install the version before: pip install "opencv-python<5".', 'cv2.CascadeClassifier cv2.ml.KNearest_create cv2.ml.SVM_create cv2.dnn.readNetFromCaffe');
note('NumPy', 2, 'It is gone. Use np.result_type.', 'numpy.find_common_type');
note('NumPy', 2, 'It is gone. np.genfromtxt(path, delimiter=",", names=True, dtype=None) does the same.', 'numpy.recfromcsv');
note('pandas', 1, 'It is gone. Use a normal table with one more column, or the xarray package.', 'pandas.Panel');
note('TensorFlow', 2, 'tf.contrib is gone. Most parts moved to Keras, tensorflow-addons or tf-slim.', 'tensorflow.contrib');
note('TensorFlow', 2, 'It is gone. Load the pictures with tf.keras.datasets.mnist.load_data().', 'tensorflow.examples.tutorials.mnist tensorflow.examples.tutorials.mnist.input_data');
note('Python', 3.12, 'It is gone. Use importlib.', 'imp');
note('Python', 3.12, 'distutils is gone. For versions, use packaging.version.Version.', 'distutils.version.LooseVersion distutils.version.StrictVersion');

const TF1 = new Set('Session InteractiveSession placeholder placeholder_with_default global_variables_initializer local_variables_initializer initialize_all_variables get_variable variable_scope reset_default_graph get_default_graph ConfigProto GPUOptions layers app flags logging gfile trainable_variables'.split(' '));

// Letters for time steps, which changed in pandas 2.2 and stopped working in 3.0.
const STEPS = { M: 'ME', Q: 'QE', A: 'YE', Y: 'YE', H: 'h', T: 'min', S: 's', L: 'ms', U: 'us', N: 'ns', BM: 'BME', BQ: 'BQE', BA: 'BYE', BY: 'BYE', BH: 'bh', SM: 'SME', CBM: 'CBME' };

const GUESS = { np: 'numpy', pd: 'pandas', plt: 'matplotlib.pyplot', sns: 'seaborn', tf: 'tensorflow', sm: 'statsmodels.api', cv2: 'cv2', nltk: 'nltk', xgb: 'xgboost', lgb: 'lightgbm', keras: 'keras', stats: 'scipy.stats', time: 'time', K: 'keras.backend' };

if (typeof module !== 'undefined') module.exports = { YEARS, PATHS, MODULES, KWARGS, NAMED, PLOTS, METHODS, ATTRIBUTES, NOTES, TF1, STEPS, GUESS };
