import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from scipy import stats
from sklearn.linear_model import LinearRegression, Ridge, Lasso
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor, AdaBoostRegressor
from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import mean_squared_error, r2_score
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import OneHotEncoder, StandardScaler
plt.style.use('seaborn-whitegrid')

np.random.seed(1)
data = pd.DataFrame({'area': np.random.normal(1500, 400, 300), 'rooms': np.random.randint(1, 6, 300), 'zone': np.random.choice(['A', 'B', 'C'], 300)})
data['price'] = 100 * data['area'] + 5000 * data.rooms + np.random.normal(0, 9000, 300)
corr = data.corr()
sns.heatmap(corr, square=True)
sns.jointplot('area', 'price', data=data, size=5)
sns.regplot(data['area'], data['price'])
sns.boxplot('zone', 'price', data=data)
plt.hist(data['price'], bins=30, normed=True)
plt.grid(b=True)
for col, values in data.iteritems():
    if values.dtype == 'object':
        print(col, 'is text')
data['log_price'] = np.log1p(data['price'])
new_row = {'area': 1000.0, 'rooms': 2, 'zone': 'A', 'price': 1e5, 'log_price': 11.5}
data = data.append(new_row, ignore_index=True)
enc = OneHotEncoder(sparse=False)
Z = enc.fit_transform(data[['zone']])
names = enc.get_feature_names()
X = np.hstack([data[['area', 'rooms']].values, Z])
y = data['price'].values
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=1)
lr = LinearRegression(normalize=True)
lr.fit(X_train, y_train)
rmse = mean_squared_error(y_test, lr.predict(X_test), squared=False)
print("RMSE", rmse)
models = [Ridge(alpha=1.0), Lasso(alpha=0.1), RandomForestRegressor(n_estimators=20, criterion='mse', max_features='auto'),
          GradientBoostingRegressor(loss='ls', n_estimators=20), AdaBoostRegressor(base_estimator=DecisionTreeRegressor(max_depth=3), n_estimators=5)]
for m in models:
    s = cross_val_score(m, X_train, y_train, scoring='neg_mean_squared_error', cv=3)
    print(type(m).__name__, np.sqrt(-s).mean())
z = np.abs(stats.zscore(data[['area', 'price']]))
data = data[(z < 3).all(axis=1)]
print(data.groupby('zone').mean())
print(data.describe())
