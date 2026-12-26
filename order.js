'use strict';
// Old functions that now want some of their inputs by name: how many may still come without one, and the names in order.
// Made by comparing scikit-learn 0.17 (2016) and pandas 0.18 with the versions of 2026.
const ORDER = {}, ORDERED = {};
const order = (pack, lib, v, list) => { for (const line of list.trim().split('\n')) { const [name, n, ...names] = line.trim().split(' '); ORDER[pack + name] = [+n, names.join(' '), lib, v]; } };
order('sklearn.calibration.', 'scikit-learn', 1, `CalibratedClassifierCV 1 base_estimator method cv
IsotonicRegression 0 y_min y_max increasing out_of_bounds
LinearSVC 2 penalty loss dual tol C multi_class
calibration_curve 2 y_true y_prob normalize n_bins
column_or_1d 1 y warn`);
order('sklearn.cluster.', 'scikit-learn', 1, `AffinityPropagation 0 damping max_iter convergence_iter copy preference affinity
AgglomerativeClustering 1 n_clusters affinity memory connectivity n_components compute_full_tree
Birch 0 threshold branching_factor n_clusters compute_labels copy
BisectingKMeans 1 n_clusters init n_init random_state max_iter
DBSCAN 1 eps min_samples metric algorithm leaf_size p
FeatureAgglomeration 1 n_clusters affinity memory connectivity n_components compute_full_tree
KMeans 1 n_clusters init n_init max_iter tol precompute_distances
MeanShift 0 bandwidth seeds bin_seeding min_bin_freq cluster_all n_jobs
MiniBatchKMeans 1 n_clusters init max_iter batch_size verbose compute_labels
OPTICS 0 min_samples max_eps metric p
SpectralBiclustering 1 n_clusters method n_components n_best svd_method n_svd_vecs
SpectralClustering 1 n_clusters eigen_solver random_state n_init gamma affinity
SpectralCoclustering 1 n_clusters svd_method n_svd_vecs mini_batch init n_init
affinity_propagation 1 S preference convergence_iter max_iter damping copy
cluster_optics_dbscan 0 reachability core_distances ordering eps
cluster_optics_xi 0 reachability predecessor ordering min_samples
compute_optics_graph 1 X min_samples max_eps metric p
dbscan 2 X eps min_samples metric algorithm leaf_size
estimate_bandwidth 1 X quantile n_samples random_state
k_means 2 X n_clusters init precompute_distances n_init max_iter
kmeans_plusplus 2 X n_clusters sample_weight x_squared_norms random_state n_local_trials
linkage_tree 2 X connectivity n_components n_clusters linkage affinity
mean_shift 1 X bandwidth seeds bin_seeding min_bin_freq cluster_all
spectral_clustering 1 affinity n_clusters n_components eigen_solver random_state n_init
ward_tree 1 X connectivity n_components n_clusters return_distance`);
order('sklearn.compose.', 'scikit-learn', 1, `ColumnTransformer 1 transformers remainder sparse_threshold n_jobs transformer_weights
TransformedTargetRegressor 1 regressor transformer func inverse_func check_inverse`);
order('sklearn.covariance.', 'scikit-learn', 1, `EllipticEnvelope 0 store_precision assume_centered support_fraction contamination random_state
EmpiricalCovariance 0 store_precision assume_centered
GraphicalLasso 1 alpha mode covariance tol enet_tol
GraphicalLassoCV 0 alphas n_refinements cv tol
LedoitWolf 0 store_precision assume_centered block_size
MinCovDet 0 store_precision assume_centered support_fraction random_state
OAS 0 store_precision assume_centered
ShrunkCovariance 0 store_precision assume_centered shrinkage
empirical_covariance 1 X assume_centered
graphical_lasso 2 emp_cov alpha mode tol enet_tol max_iter
ledoit_wolf 1 X assume_centered block_size
oas 1 X assume_centered`);
order('sklearn.cross_decomposition.', 'scikit-learn', 1, `CCA 1 n_components scale max_iter tol copy
PLSCanonical 1 n_components scale algorithm max_iter tol
PLSRegression 1 n_components scale max_iter tol copy
PLSSVD 1 n_components scale copy`);
order('sklearn.datasets.', 'scikit-learn', 1, `dump_svmlight_file 3 X y f zero_based comment query_id multilabel
fetch_20newsgroups 0 data_home subset categories shuffle random_state remove
fetch_20newsgroups_vectorized 0 subset remove data_home
fetch_california_housing 0 data_home download_if_missing
fetch_covtype 0 data_home download_if_missing random_state shuffle
fetch_kddcup99 0 subset data_home shuffle random_state
fetch_lfw_pairs 0 subset data_home funneled resize color slice_
fetch_lfw_people 0 data_home funneled resize min_faces_per_person color slice_
fetch_olivetti_faces 0 data_home shuffle random_state download_if_missing
fetch_openml 1 name version data_id data_home target_column
fetch_rcv1 0 data_home subset download_if_missing random_state shuffle
fetch_species_distributions 0 data_home download_if_missing
load_digits 0 n_class
load_files 1 container_path description categories load_content shuffle encoding
load_svmlight_file 1 f n_features dtype multilabel zero_based query_id
load_svmlight_files 1 files n_features dtype multilabel zero_based query_id
load_wine 0 return_X_y as_frame
make_biclusters 2 shape n_clusters noise minval maxval shuffle
make_blobs 2 n_samples n_features centers cluster_std center_box shuffle
make_checkerboard 2 shape n_clusters noise minval maxval shuffle
make_circles 1 n_samples shuffle noise random_state factor
make_classification 2 n_samples n_features n_informative n_redundant n_repeated n_classes
make_friedman1 2 n_samples n_features noise random_state
make_friedman2 1 n_samples noise random_state
make_friedman3 1 n_samples noise random_state
make_gaussian_quantiles 0 mean cov n_samples n_features n_classes shuffle
make_hastie_10_2 1 n_samples random_state
make_low_rank_matrix 2 n_samples n_features effective_rank tail_strength random_state
make_moons 1 n_samples shuffle noise random_state
make_multilabel_classification 2 n_samples n_features n_classes n_labels length allow_unlabeled
make_regression 2 n_samples n_features n_informative n_targets bias effective_rank
make_s_curve 1 n_samples noise random_state
make_sparse_coded_signal 1 n_samples n_components n_features n_nonzero_coefs random_state
make_sparse_spd_matrix 1 dim alpha norm_diag smallest_coef largest_coef random_state
make_sparse_uncorrelated 2 n_samples n_features random_state
make_spd_matrix 1 n_dim random_state
make_swiss_roll 1 n_samples noise random_state`);
order('sklearn.decomposition.', 'scikit-learn', 1, `DictionaryLearning 1 n_components alpha max_iter tol fit_algorithm transform_algorithm
FactorAnalysis 1 n_components tol copy max_iter noise_variance_init svd_method
FastICA 1 n_components algorithm whiten fun fun_args max_iter
IncrementalPCA 1 n_components whiten copy batch_size
KernelPCA 1 n_components kernel gamma degree coef0 kernel_params
LatentDirichletAllocation 1 n_topics doc_topic_prior topic_word_prior learning_method learning_decay learning_offset
MiniBatchDictionaryLearning 1 n_components alpha n_iter fit_algorithm n_jobs batch_size
MiniBatchNMF 1 n_components init batch_size beta_loss tol
MiniBatchSparsePCA 1 n_components alpha ridge_alpha n_iter callback batch_size
NMF 1 n_components init solver tol max_iter random_state
PCA 1 n_components copy whiten
SparseCoder 1 dictionary transform_algorithm transform_n_nonzero_coefs transform_alpha split_sign n_jobs
SparsePCA 1 n_components alpha ridge_alpha max_iter tol method
TruncatedSVD 1 n_components algorithm n_iter random_state tol
dict_learning 2 X n_components alpha max_iter tol method
dict_learning_online 2 X n_components alpha n_iter return_code dict_init
fastica 2 X n_components algorithm whiten fun fun_args
non_negative_factorization 4 X W H n_components init update_H solver beta_loss
randomized_svd 2 M n_components n_oversamples n_iter transpose flip_sign
sparse_encode 2 X dictionary gram cov algorithm n_nonzero_coefs`);
order('sklearn.discriminant_analysis.', 'scikit-learn', 1, `QuadraticDiscriminantAnalysis 0 priors reg_param store_covariances tol`);
order('sklearn.dummy.', 'scikit-learn', 1, `DummyClassifier 0 strategy random_state constant
DummyRegressor 0 strategy constant quantile`);
order('sklearn.ensemble.', 'scikit-learn', 1, `AdaBoostClassifier 1 base_estimator n_estimators learning_rate algorithm random_state
AdaBoostRegressor 1 base_estimator n_estimators learning_rate loss random_state
BaggingClassifier 2 base_estimator n_estimators max_samples max_features bootstrap bootstrap_features
BaggingRegressor 2 base_estimator n_estimators max_samples max_features bootstrap bootstrap_features
BaseEnsemble 1 base_estimator n_estimators estimator_params
ExtraTreesClassifier 1 n_estimators criterion max_depth min_samples_split min_samples_leaf min_weight_fraction_leaf
ExtraTreesRegressor 1 n_estimators criterion max_depth min_samples_split min_samples_leaf min_weight_fraction_leaf
GradientBoostingClassifier 0 loss learning_rate n_estimators subsample min_samples_split min_samples_leaf
GradientBoostingRegressor 0 loss learning_rate n_estimators subsample min_samples_split min_samples_leaf
IsolationForest 0 n_estimators max_samples contamination max_features
RandomForestClassifier 1 n_estimators criterion max_depth min_samples_split min_samples_leaf min_weight_fraction_leaf
RandomForestRegressor 1 n_estimators criterion max_depth min_samples_split min_samples_leaf min_weight_fraction_leaf
RandomTreesEmbedding 1 n_estimators max_depth min_samples_split min_samples_leaf min_weight_fraction_leaf max_leaf_nodes
StackingClassifier 2 estimators final_estimator cv stack_method n_jobs passthrough
StackingRegressor 2 estimators final_estimator cv n_jobs passthrough verbose
VotingClassifier 1 estimators voting weights
VotingRegressor 1 estimators weights n_jobs verbose`);
order('sklearn.ensemble.gradient_boosting.', 'scikit-learn', 1, `HistGradientBoostingClassifier 1 loss learning_rate max_iter max_leaf_nodes max_depth
HistGradientBoostingRegressor 1 loss quantile learning_rate max_iter max_leaf_nodes`);
order('sklearn.feature_extraction.', 'scikit-learn', 1, `DictVectorizer 0 dtype separator sparse sort
FeatureHasher 1 n_features input_type dtype non_negative
grid_to_graph 3 n_x n_y n_z mask return_as dtype
img_to_graph 1 img mask return_as dtype`);
order('sklearn.feature_extraction.image.', 'scikit-learn', 1, `PatchExtractor 0 patch_size max_patches random_state
extract_patches_2d 2 image patch_size max_patches random_state
grid_to_graph 3 n_x n_y n_z mask return_as dtype
img_to_graph 1 img mask return_as dtype`);
order('sklearn.feature_extraction.text.', 'scikit-learn', 1, `CountVectorizer 0 input encoding decode_error strip_accents lowercase preprocessor
HashingVectorizer 0 input encoding decode_error strip_accents
TfidfTransformer 0 norm use_idf smooth_idf sublinear_tf
TfidfVectorizer 0 input encoding decode_error strip_accents lowercase preprocessor`);
order('sklearn.feature_selection.', 'scikit-learn', 1, `GenericUnivariateSelect 1 score_func mode param
RFE 1 estimator n_features_to_select step estimator_params verbose
RFECV 1 estimator step cv scoring estimator_params verbose
SelectFdr 1 score_func alpha
SelectFpr 1 score_func alpha
SelectFromModel 1 estimator threshold prefit
SelectFwe 1 score_func alpha
SelectKBest 1 score_func k
SelectPercentile 1 score_func percentile
SequentialFeatureSelector 1 estimator n_features_to_select tol direction scoring
f_regression 2 X y center
mutual_info_classif 2 X y discrete_features n_neighbors copy random_state
mutual_info_regression 2 X y discrete_features n_neighbors copy random_state
r_regression 2 X y center force_finite`);
order('sklearn.gaussian_process.', 'scikit-learn', 1, `GaussianProcessClassifier 1 kernel optimizer n_restarts_optimizer max_iter_predict warm_start
GaussianProcessRegressor 1 kernel alpha optimizer n_restarts_optimizer normalize_y`);
order('sklearn.impute.', 'scikit-learn', 1, `IterativeImputer 1 estimator missing_values sample_posterior max_iter tol
KNNImputer 0 missing_values n_neighbors weights metric
MissingIndicator 0 missing_values features sparse error_on_new
SimpleImputer 0 missing_values strategy fill_value copy`);
order('sklearn.inspection.', 'scikit-learn', 1, `partial_dependence 3 estimator X features sample_weight categorical_features feature_names response_method
permutation_importance 3 estimator X y scoring n_repeats n_jobs random_state`);
order('sklearn.isotonic.', 'scikit-learn', 1, `IsotonicRegression 0 y_min y_max increasing out_of_bounds
isotonic_regression 1 y sample_weight y_min y_max increasing`);
order('sklearn.linear_model.', 'scikit-learn', 1, `ARDRegression 0 n_iter tol alpha_1 alpha_2 lambda_1 lambda_2
BayesianRidge 0 n_iter tol alpha_1 alpha_2 lambda_1 lambda_2
ElasticNet 1 alpha l1_ratio fit_intercept normalize precompute max_iter
ElasticNetCV 0 l1_ratio eps n_alphas alphas fit_intercept normalize
HuberRegressor 0 epsilon max_iter alpha warm_start
Lars 0 fit_intercept verbose normalize precompute n_nonzero_coefs eps
LarsCV 0 fit_intercept verbose max_iter normalize precompute cv
Lasso 1 alpha fit_intercept normalize precompute copy_X max_iter
LassoCV 0 eps n_alphas alphas fit_intercept normalize precompute
LassoLars 1 alpha fit_intercept verbose normalize precompute max_iter
LassoLarsCV 0 fit_intercept verbose max_iter normalize precompute cv
LassoLarsIC 1 criterion fit_intercept verbose normalize precompute max_iter
LinearRegression 0 fit_intercept normalize copy_X n_jobs
LogisticRegression 0 penalty dual tol C fit_intercept intercept_scaling
LogisticRegressionCV 0 Cs fit_intercept cv dual penalty scoring
MultiTaskElasticNet 1 alpha l1_ratio fit_intercept normalize copy_X max_iter
MultiTaskElasticNetCV 0 l1_ratio eps n_alphas alphas fit_intercept normalize
MultiTaskLasso 1 alpha fit_intercept normalize copy_X max_iter tol
MultiTaskLassoCV 0 eps n_alphas alphas fit_intercept normalize max_iter
OrthogonalMatchingPursuit 0 n_nonzero_coefs tol fit_intercept normalize precompute
OrthogonalMatchingPursuitCV 0 copy fit_intercept normalize max_iter cv n_jobs
Perceptron 0 penalty alpha fit_intercept n_iter shuffle verbose
QuantileRegressor 0 quantile alpha fit_intercept solver
RANSACRegressor 1 base_estimator min_samples residual_threshold is_data_valid is_model_valid max_trials
Ridge 1 alpha fit_intercept normalize copy_X max_iter tol
RidgeCV 1 alphas fit_intercept normalize scoring cv gcv_mode
RidgeClassifier 1 alpha fit_intercept normalize copy_X max_iter tol
RidgeClassifierCV 1 alphas fit_intercept normalize scoring cv class_weight
SGDClassifier 1 loss penalty alpha l1_ratio fit_intercept n_iter
SGDRegressor 1 loss penalty alpha l1_ratio fit_intercept n_iter
TheilSenRegressor 0 fit_intercept copy_X max_subpopulation n_subsamples max_iter tol
enet_path 2 X y l1_ratio eps n_alphas alphas
lars_path 3 X y Xy Gram max_iter alpha_min method
lars_path_gram 2 Xy Gram n_samples max_iter alpha_min method
lasso_path 2 X y eps n_alphas alphas precompute
orthogonal_mp 2 X y n_nonzero_coefs tol precompute copy_X
orthogonal_mp_gram 2 Gram Xy n_nonzero_coefs tol norms_squared copy_Gram
ridge_regression 3 X y alpha sample_weight solver max_iter tol`);
order('sklearn.linear_model.glm.', 'scikit-learn', 1, `GammaRegressor 0 alpha l1_ratio fit_intercept solver
PoissonRegressor 0 alpha l1_ratio fit_intercept solver
TweedieRegressor 0 power alpha l1_ratio fit_intercept`);
order('sklearn.manifold.', 'scikit-learn', 1, `ClassicalMDS 1 n_components metric metric_params
Isomap 0 n_neighbors n_components eigen_solver tol max_iter path_method
LocallyLinearEmbedding 0 n_neighbors n_components reg eigen_solver tol max_iter
MDS 1 n_components metric n_init max_iter verbose eps
SpectralEmbedding 1 n_components affinity gamma random_state eigen_solver n_neighbors
TSNE 1 n_components perplexity early_exaggeration learning_rate n_iter n_iter_without_progress
locally_linear_embedding 1 X n_neighbors n_components reg eigen_solver tol
smacof 1 dissimilarities metric n_components init n_init
spectral_embedding 1 adjacency n_components eigen_solver random_state eigen_tol norm_laplacian
trustworthiness 2 X X_embedded n_neighbors metric`);
order('sklearn.metrics.', 'scikit-learn', 1, `accuracy_score 2 y_true y_pred normalize sample_weight
auc 2 x y reorder
average_precision_score 2 y_true y_score average sample_weight
balanced_accuracy_score 2 y_true y_pred sample_weight adjusted
brier_score_loss 2 y_true y_prob sample_weight pos_label
class_likelihood_ratios 2 y_true y_pred labels sample_weight replace_undefined_by
classification_report 2 y_true y_pred labels target_names sample_weight digits
cohen_kappa_score 2 y1 y2 labels weights sample_weight replace_undefined_by
confusion_matrix 2 y_true y_pred labels
confusion_matrix_at_thresholds 2 y_true y_score pos_label sample_weight
consensus_score 2 a b similarity
coverage_error 2 y_true y_score sample_weight
d2_absolute_error_score 2 y_true y_pred sample_weight multioutput
d2_brier_score 2 y_true y_proba sample_weight pos_label labels
d2_log_loss_score 2 y_true y_proba sample_weight labels y_pred
d2_pinball_score 2 y_true y_pred sample_weight alpha multioutput
d2_tweedie_score 2 y_true y_pred sample_weight power
dcg_score 2 y_true y_score k log_base sample_weight ignore_ties
euclidean_distances 2 X Y Y_norm_squared squared X_norm_squared
explained_variance_score 2 y_true y_pred sample_weight multioutput
f1_score 2 y_true y_pred labels pos_label average sample_weight
fbeta_score 2 y_true y_pred beta labels pos_label average
hamming_loss 2 y_true y_pred classes
hinge_loss 2 y_true pred_decision labels sample_weight
jaccard_score 2 y_true y_pred labels pos_label average sample_weight
label_ranking_loss 2 y_true y_score sample_weight
log_loss 2 y_true y_pred eps normalize sample_weight
make_scorer 1 score_func greater_is_better needs_proba needs_threshold
mean_absolute_error 2 y_true y_pred sample_weight multioutput
mean_absolute_percentage_error 2 y_true y_pred sample_weight multioutput
mean_gamma_deviance 2 y_true y_pred sample_weight
mean_pinball_loss 2 y_true y_pred sample_weight alpha multioutput
mean_poisson_deviance 2 y_true y_pred sample_weight
mean_squared_error 2 y_true y_pred sample_weight multioutput
mean_squared_log_error 2 y_true y_pred sample_weight multioutput
mean_tweedie_deviance 2 y_true y_pred sample_weight power
metric_at_thresholds 3 y_true y_score metric_func sample_weight metric_params
multilabel_confusion_matrix 2 y_true y_pred sample_weight labels samplewise
mutual_info_score 2 labels_true labels_pred contingency
ndcg_score 2 y_true y_score k sample_weight ignore_ties
pairwise_distances 3 X Y metric n_jobs
pairwise_distances_argmin 2 X Y axis metric batch_size metric_kwargs
pairwise_distances_argmin_min 2 X Y axis metric batch_size metric_kwargs
pairwise_kernels 3 X Y metric filter_params n_jobs
precision_recall_curve 2 y_true probas_pred pos_label sample_weight
precision_recall_fscore_support 2 y_true y_pred beta labels pos_label average
precision_score 2 y_true y_pred labels pos_label average sample_weight
r2_score 2 y_true y_pred sample_weight multioutput
recall_score 2 y_true y_pred labels pos_label average sample_weight
roc_auc_score 2 y_true y_score average sample_weight
roc_curve 2 y_true y_score pos_label sample_weight drop_intermediate
root_mean_squared_error 2 y_true y_pred sample_weight multioutput
root_mean_squared_log_error 2 y_true y_pred sample_weight multioutput
silhouette_samples 2 X labels metric
silhouette_score 2 X labels metric sample_size random_state
top_k_accuracy_score 2 y_true y_score k normalize sample_weight labels
zero_one_loss 2 y_true y_pred normalize sample_weight`);
order('sklearn.metrics.cluster.', 'scikit-learn', 1, `consensus_score 2 a b similarity
contingency_matrix 2 labels_true labels_pred eps
mutual_info_score 2 labels_true labels_pred contingency
silhouette_samples 2 X labels metric
silhouette_score 2 X labels metric sample_size random_state`);
order('sklearn.metrics.pairwise.', 'scikit-learn', 1, `euclidean_distances 2 X Y Y_norm_squared squared X_norm_squared
manhattan_distances 2 X Y sum_over_features size_threshold
nan_euclidean_distances 2 X Y squared missing_values copy
normalize 2 X norm axis copy
paired_distances 2 X Y metric
pairwise_distances 3 X Y metric n_jobs
pairwise_distances_argmin 2 X Y axis metric batch_size metric_kwargs
pairwise_distances_argmin_min 2 X Y axis metric batch_size metric_kwargs
pairwise_distances_chunked 2 X Y reduce_func metric n_jobs working_memory
pairwise_kernels 3 X Y metric filter_params n_jobs
safe_sparse_dot 2 a b dense_output`);
order('sklearn.mixture.', 'scikit-learn', 1, `BayesianGaussianMixture 0 n_components covariance_type tol reg_covar
GaussianMixture 1 n_components covariance_type tol reg_covar max_iter`);
order('sklearn.model_selection.', 'scikit-learn', 1, `FixedThresholdClassifier 1 estimator threshold pos_label response_method
GridSearchCV 2 estimator param_grid scoring fit_params n_jobs iid
ParameterSampler 2 param_distributions n_iter random_state
RandomizedSearchCV 2 estimator param_distributions n_iter scoring fit_params n_jobs
TunedThresholdClassifierCV 1 estimator scoring response_method thresholds cv
cross_val_predict 3 estimator X y cv n_jobs verbose fit_params
cross_val_score 3 estimator X y scoring cv n_jobs verbose
cross_validate 3 estimator X y groups scoring cv n_jobs
learning_curve 3 estimator X y train_sizes cv scoring exploit_incremental_learning
permutation_test_score 3 estimator X y cv n_permutations n_jobs labels
validation_curve 3 estimator X y param_name param_range cv scoring`);
order('sklearn.multiclass.', 'scikit-learn', 1, `OneVsOneClassifier 1 estimator n_jobs
OneVsRestClassifier 1 estimator n_jobs
OutputCodeClassifier 1 estimator code_size random_state n_jobs`);
order('sklearn.multioutput.', 'scikit-learn', 1, `ClassifierChain 1 estimator order cv chain_method random_state
MultiOutputClassifier 1 estimator n_jobs
MultiOutputRegressor 1 estimator n_jobs
RegressorChain 1 estimator order cv random_state verbose`);
order('sklearn.naive_bayes.', 'scikit-learn', 1, `BernoulliNB 0 alpha binarize fit_prior class_prior
CategoricalNB 0 alpha force_alpha fit_prior class_prior
ComplementNB 0 alpha force_alpha fit_prior class_prior
GaussianNB 0 priors var_smoothing
MultinomialNB 0 alpha fit_prior class_prior`);
order('sklearn.neighbors.', 'scikit-learn', 1, `KNeighborsClassifier 1 n_neighbors weights algorithm leaf_size p metric
KNeighborsRegressor 1 n_neighbors weights algorithm leaf_size p metric
KNeighborsTransformer 0 mode n_neighbors algorithm leaf_size
KernelDensity 0 bandwidth algorithm kernel metric atol rtol
LocalOutlierFactor 1 n_neighbors algorithm leaf_size metric p
NearestCentroid 1 metric shrink_threshold
NearestNeighbors 0 n_neighbors radius algorithm leaf_size metric p
NeighborhoodComponentsAnalysis 1 n_components init warm_start max_iter tol
RadiusNeighborsClassifier 1 radius weights algorithm leaf_size p metric
RadiusNeighborsRegressor 1 radius weights algorithm leaf_size p metric
RadiusNeighborsTransformer 0 mode radius algorithm leaf_size
kneighbors_graph 2 X n_neighbors mode metric p metric_params
radius_neighbors_graph 2 X radius mode metric p metric_params`);
order('sklearn.neural_network.', 'scikit-learn', 1, `BernoulliRBM 1 n_components learning_rate batch_size n_iter verbose random_state
MLPClassifier 2 hidden_layer_sizes activation solver alpha batch_size learning_rate
MLPRegressor 3 loss hidden_layer_sizes activation solver alpha batch_size learning_rate`);
order('sklearn.pipeline.', 'scikit-learn', 1, `FeatureUnion 1 transformer_list n_jobs transformer_weights`);
order('sklearn.preprocessing.', 'scikit-learn', 1, `Binarizer 0 threshold copy
FunctionTransformer 2 func validate accept_sparse pass_y
KBinsDiscretizer 1 n_bins encode strategy quantile_method dtype
LabelBinarizer 0 neg_label pos_label sparse_output
MaxAbsScaler 0 copy
MinMaxScaler 1 feature_range copy
MultiLabelBinarizer 0 classes sparse_output
Normalizer 1 norm copy
OneHotEncoder 0 n_values categorical_features dtype sparse handle_unknown
OrdinalEncoder 0 categories dtype handle_unknown unknown_value
PolynomialFeatures 1 degree interaction_only include_bias
PowerTransformer 1 method standardize copy
QuantileTransformer 0 n_quantiles output_distribution ignore_implicit_zeros subsample
RobustScaler 0 with_centering with_scaling copy
SplineTransformer 2 n_knots degree knots extrapolation include_bias order
StandardScaler 0 copy with_mean with_std
binarize 1 X threshold copy
label_binarize 1 y classes neg_label pos_label sparse_output
maxabs_scale 1 X axis copy
minmax_scale 2 X feature_range axis copy
normalize 2 X norm axis copy
power_transform 2 X method standardize copy
quantile_transform 1 X axis n_quantiles output_distribution ignore_implicit_zeros
robust_scale 1 X axis with_centering with_scaling copy
scale 1 X axis with_mean with_std copy`);
order('sklearn.random_projection.', 'scikit-learn', 1, `GaussianRandomProjection 1 n_components eps random_state
SparseRandomProjection 1 n_components density eps dense_output random_state
johnson_lindenstrauss_min_dim 1 n_samples eps`);
order('sklearn.semi_supervised.', 'scikit-learn', 1, `LabelPropagation 1 kernel gamma n_neighbors alpha max_iter tol
LabelSpreading 1 kernel gamma n_neighbors alpha max_iter tol`);
order('sklearn.svm.', 'scikit-learn', 1, `LinearSVC 2 penalty loss dual tol C multi_class
LinearSVR 0 epsilon tol C loss fit_intercept intercept_scaling
NuSVC 0 nu kernel degree gamma coef0 shrinking
NuSVR 0 nu C kernel degree gamma coef0
OneClassSVM 0 kernel degree gamma coef0 tol nu
SVC 0 C kernel degree gamma coef0 shrinking
SVR 0 kernel degree gamma coef0 tol C
l1_min_c 2 X y loss fit_intercept intercept_scaling`);
order('sklearn.tree.', 'scikit-learn', 1, `DecisionTreeClassifier 0 criterion splitter max_depth min_samples_split min_samples_leaf min_weight_fraction_leaf
DecisionTreeRegressor 0 criterion splitter max_depth min_samples_split min_samples_leaf min_weight_fraction_leaf
ExtraTreeClassifier 0 criterion splitter max_depth min_samples_split min_samples_leaf min_weight_fraction_leaf
ExtraTreeRegressor 0 criterion splitter max_depth min_samples_split min_samples_leaf min_weight_fraction_leaf
export_graphviz 2 decision_tree out_file max_depth feature_names class_names label
export_text 1 decision_tree feature_names class_names max_depth spacing
plot_tree 1 decision_tree max_depth feature_names class_names label`);
order('pandas.', 'pandas', 2, `read_csv 1 filepath_or_buffer sep delimiter header names index_col usecols
read_table 1 filepath_or_buffer sep delimiter header names index_col usecols
concat 1 objs axis join join_axes ignore_index
read_html 1 io match flavor header index_col
read_json 1 path_or_buf orient typ dtype
read_stata 1 filepath_or_buffer convert_dates convert_categoricals
pivot 1 data index columns values
read_excel 2 io sheet_name header skiprows skip_footer index_col names`);
order('seaborn.', 'seaborn', 0.12, `pairplot 1 data hue hue_order palette vars
PairGrid 1 data hue hue_order palette
FacetGrid 1 data row col hue
heatmap 1 data vmin vmax cmap center
clustermap 1 data pivot_kws method metric`);

// The same for the methods of tables and columns.
for (const line of `to_csv 1 path_or_buf sep na_rep float_format columns header index
to_excel 1 excel_writer sheet_name na_rep float_format columns header index
to_json 1 path_or_buf orient date_format
to_html 1 buf columns col_space
to_latex 1 buf columns col_space
to_sql 2 name con flavor schema if_exists index
to_hdf 1 path_or_buf key
sort_values 1 by axis ascending inplace kind
sort_index 0 axis level ascending inplace
set_index 1 keys drop append inplace
reset_index 1 level drop inplace
drop_duplicates 1 subset keep inplace
dropna 0 axis how thresh subset inplace
fillna 1 value method axis inplace limit
groupby 1 by axis level as_index sort`.split('\n')) { const [name, n, ...names] = line.split(' '); ORDERED[name] = [+n, names]; }

if (typeof module !== 'undefined') module.exports = { ORDER, ORDERED };
