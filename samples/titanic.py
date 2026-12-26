# Titanic: who survives? (old style)
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.cross_validation import train_test_split, cross_val_score, KFold
from sklearn.preprocessing import Imputer, LabelEncoder
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, plot_confusion_matrix
from sklearn.grid_search import GridSearchCV
from sklearn.externals import joblib
%matplotlib inline

rng = np.random.RandomState(0)
n = 400
df = pd.DataFrame({'PassengerId': range(n), 'Survived': rng.randint(0, 2, n), 'Pclass': rng.randint(1, 4, n), 'Name': ['Mr. A', 'Mrs. B'] * (n // 2), 'Sex': ['male', 'female'] * (n // 2), 'Age': rng.normal(30, 10, n), 'Fare': rng.gamma(2, 15, n), 'Embarked': rng.choice(['S', 'C', 'Q'], n)})
df['Age'][::9] = np.NaN
df['Embarked'][3] = 'S'
print df.shape
print("missing:"), df.isnull().sum()[0]
df['Age'].fillna(df['Age'].median(), inplace=True)
df['Embarked'].fillna('S', inplace=True)
df['Fare'][df['Fare'] > 100] = 100
df['Sex'].replace({'male': 0, 'female': 1}, inplace=True)
cat_cols = df.columns[df.dtypes == 'object']
print list(cat_cols)
sns.factorplot('Pclass', 'Survived', hue='Embarked', data=df, size=4)
sns.countplot('Survived', data=df)
sns.distplot(df['Age'], bins=20)
plt.figure(figsize=(8, 6))
sns.heatmap(df.corr(), annot=True)
df = pd.get_dummies(df.drop(['Name', 'PassengerId'], 1), columns=['Embarked'])
X = df.drop('Survived', 1).as_matrix().astype(np.float)
y = df['Survived'].values
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=0)
clf = LogisticRegression(C=100, penalty='l2', multi_class='ovr', solver='liblinear')
clf.fit(X_train, y_train)
print 'accuracy', accuracy_score(y_test, clf.predict(X_test))
rf = RandomForestClassifier(n_estimators=20, max_features='auto', min_impurity_split=None)
grid = GridSearchCV(rf, {'max_depth': [2, 4]}, cv=3, iid=False)
grid.fit(X_train, y_train)
print grid.best_params_
plot_confusion_matrix(grid.best_estimator_, X_test, y_test)
gb = GradientBoostingClassifier(loss='deviance', n_estimators=10).fit(X_train, y_train)
scores = cross_val_score(gb, X, y, cv=3, scoring='accuracy')
print("mean %.3f" % scores.mean())
joblib.dump(clf, 'model.pkl')
