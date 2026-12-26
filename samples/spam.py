from __future__ import print_function
import string
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import SGDClassifier, PassiveAggressiveClassifier, LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.metrics import f1_score
from imblearn.over_sampling import SMOTE
from xgboost import XGBClassifier
import lightgbm as lgb

text = ['win cash now', 'lunch at noon', 'free prize call', 'see you soon', 'claim your cash', 'meeting moved'] * 20
label = ['spam', 'ham'] * 60
messages = pd.DataFrame({'label': label, 'message': text})
messages['length'] = messages['message'].apply(len)
messages['target'] = messages.label.map({'ham': 0, 'spam': 1})
messages.ix[0, 'length'] = 5
vec = TfidfVectorizer(ngram_range=(1, 2))
X = vec.fit_transform(messages['message'])
print(vec.get_feature_names()[:5])
X_train, X_test, y_train, y_test = train_test_split(X, messages['target'], test_size=0.25, random_state=3)
sgd = SGDClassifier(loss='log', n_iter=20, random_state=1).fit(X_train, y_train)
pipe = Pipeline([('v', CountVectorizer()), ('c', LogisticRegression(solver='liblinear'))])
search = GridSearchCV(pipe, {'c__penalty': ['l1', 'l2']}, cv=2, scoring='f1')
search.fit(messages['message'], messages['target'])
print(f1_score(y_test, sgd.predict(X_test), average='binary'))
D, t = np.random.rand(100, 4), np.array([0] * 80 + [1] * 20)
D2, t2 = SMOTE(random_state=0, ratio='minority').fit_sample(D, t)
print(D2.shape)
model = XGBClassifier(n_estimators=20, use_label_encoder=False)
model.fit(D2, t2, eval_set=[(D2, t2)], eval_metric='logloss', early_stopping_rounds=5, verbose=False)
print(model.predict(D2)[:3])
train_set = lgb.Dataset(D2, label=t2)
valid = lgb.Dataset(D, label=t)
booster = lgb.train({'objective': 'binary', 'verbose': -1}, train_set, num_boost_round=20, valid_sets=[valid], early_stopping_rounds=5, verbose_eval=10)
print(booster.best_iteration > 0)
