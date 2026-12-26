import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import statsmodels.api as sm
from statsmodels.tsa.arima_model import ARIMA
from statsmodels.tsa.seasonal import seasonal_decompose
from sklearn.metrics import mean_absolute_error
from math import sqrt

idx = pd.date_range('2020-01-01', periods=900, freq='D')
ts = pd.Series(np.sin(np.arange(900) / 58.0) * 10 + 50 + np.random.normal(0, 1, 900), index=idx)
ts[5] = np.nan
ts = ts.fillna(method='ffill')
monthly = ts.resample('M').mean()
quarterly = ts.resample('Q').sum()
hourly = pd.date_range('2020-01-01', periods=5, freq='6H')
print(monthly.head(), quarterly.head(), hourly)
frame = pd.DataFrame({'value': ts})
frame['week'] = frame.index.week
frame['day'] = frame.index.weekday_name
print(frame.groupby('day')['value'].mean())
roll = pd.rolling_mean(ts, 30)
plt.plot(ts)
plt.plot(roll, 'r')
result = seasonal_decompose(monthly, freq=12)
result.plot()
model = ARIMA(monthly, order=(1, 1, 0))
fit = model.fit(disp=0)
forecast = fit.forecast(3)
print(forecast)
print(sm.tsa.stattools.adfuller(monthly)[1])
for name, col in frame.iteritems():
    print(name)
print(np.product([1, 2, 3]), np.alltrue([True]))
