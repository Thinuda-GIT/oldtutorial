import numpy as np
from collections import Iterable
from scipy import stats
from scipy import interp
from scipy.integrate import trapz
from sklearn import datasets, neighbors, svm
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE
from sklearn.metrics import roc_curve, auc, classification_report, confusion_matrix
from sklearn.model_selection import StratifiedKFold, KFold, cross_val_predict
from sklearn.multiclass import OneVsRestClassifier
from sklearn.feature_selection import RFE
from mpl_toolkits.mplot3d import Axes3D
import matplotlib.pyplot as plt

iris = datasets.load_iris()
X, y = iris.data, iris.target

class KNN(object):
    def __init__(self, k=3):
        self.k = k
    def fit(self, X, y):
        self.X, self.y = X, y
        return self
    def predict(self, Q):
        out = np.zeros(len(Q), dtype=np.int)
        for i, q in enumerate(Q):
            d = np.sqrt(((self.X - q) ** 2).sum(axis=1))
            nearest = self.y[np.argsort(d)[:self.k]]
            out[i] = stats.mode(nearest)[0][0]
        return out

pred = KNN(5).fit(X, y).predict(X)
print("accuracy: %f" % np.mean(pred == y))
print(classification_report(y, pred, [0, 1, 2]))
print(confusion_matrix(y, pred, [0, 1, 2]))
cv = StratifiedKFold(n_splits=3, random_state=0)
mean_fpr = np.linspace(0, 1, 20)
tprs = []
clf = svm.SVC(kernel='linear', probability=False, random_state=0)
yb = (y == 1).astype(np.int)
for train, test in cv.split(X, yb):
    s = clf.fit(X[train], yb[train]).decision_function(X[test])
    fpr, tpr, _ = roc_curve(yb[test], s)
    tprs.append(interp(mean_fpr, fpr, tpr))
print("area", trapz(np.mean(tprs, axis=0), mean_fpr))
fig = plt.figure(1, figsize=(6, 5))
ax = Axes3D(fig, elev=-150, azim=110)
Z = PCA(n_components=3).fit_transform(X)
ax.scatter(Z[:, 0], Z[:, 1], Z[:, 2], c=y, cmap=plt.cm.Set1, edgecolor='k', s=40)
ax.w_xaxis.set_ticklabels([])
ax.w_yaxis.set_ticklabels([])
print("plots in figure:", len(fig.axes))
T = TSNE(n_components=2, n_iter=300, init='random').fit_transform(X[:60])
sel = RFE(svm.SVC(kernel='linear'), 2).fit(X, y)
print(sel.support_, isinstance([1], Iterable))
cmap = plt.cm.get_cmap('viridis', 3)
plt.boxplot([X[:, 0], X[:, 1]], labels=['a', 'b'])
