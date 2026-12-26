import numpy as np
import keras
from keras.models import Sequential
from keras.layers.core import Dense, Dropout, Activation, Flatten
from keras.layers.convolutional import Convolution2D, MaxPooling2D
from keras.layers.normalization import BatchNormalization
from keras.optimizers import SGD, Adam
from keras.callbacks import ModelCheckpoint, EarlyStopping
from keras.utils import np_utils
from keras import backend as K

nb_classes = 3
X_train = np.random.rand(8, 28, 28, 1).astype('float32')
y_train = np_utils.to_categorical(np.arange(8) % 3, nb_classes)

def recall(y_true, y_pred):
    tp = K.sum(K.round(K.clip(y_true * y_pred, 0, 1)))
    possible = K.sum(K.round(K.clip(y_true, 0, 1)))
    return tp / (possible + K.epsilon())

model = Sequential()
model.add(Convolution2D(4, 3, 3, border_mode='valid', input_shape=(28, 28, 1), init='he_normal'))
model.add(Activation('relu'))
model.add(MaxPooling2D(pool_size=(2, 2)))
model.add(Dropout(p=0.25))
model.add(Flatten())
model.add(Dense(output_dim=16, activation='relu'))
model.add(BatchNormalization())
model.add(Dense(nb_classes, activation='softmax'))
print(model.layers[0].output_shape)
model.compile(loss='categorical_crossentropy', optimizer=Adam(lr=0.001, decay=1e-6), metrics=['accuracy'])
stop = EarlyStopping(monitor='val_acc', patience=2)
save = ModelCheckpoint('best.hdf5', monitor='val_acc', save_best_only=True)
small = Sequential()
small.add(Dense(8, input_dim=4, init='uniform', activation='relu'))
small.add(Dense(nb_classes, activation='softmax'))
print(small.predict_classes(np.random.rand(5, 4)))
print(float(recall(y_train, y_train)))
model.save_weights('w.h5')
model.load_weights('w.h5')
