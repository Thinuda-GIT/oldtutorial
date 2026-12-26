'use strict';
// The example on the page. check.py runs it before and after.
const EXAMPLE = `import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.cross_validation import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score

ages = [22, 38, 26, None, 35, 54, 2, 27, 14, 4, 58, 20]
df = pd.DataFrame({'age': ages, 'sex': ['m', 'f'] * 6, 'survived': [0, 1] * 6})
df = df.append({'age': 31, 'sex': 'f', 'survived': 1}, ignore_index=True)

df['age'].fillna(df['age'].mean(), inplace=True)
df['age'][df['age'] > 50] = 50
print df.describe()
sns.distplot(df['age'])

X = pd.get_dummies(df.drop('survived', 1)).as_matrix().astype(np.float)
y = df['survived']
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=0)

model = LogisticRegression(penalty='l2', C=10)
model.fit(X_train, y_train)
print 'Accuracy:', accuracy_score(y_test, model.predict(X_test))
`;
if (typeof module !== 'undefined') module.exports = EXAMPLE;
