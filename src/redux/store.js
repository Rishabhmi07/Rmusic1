import { combineReducers, configureStore } from "@reduxjs/toolkit";
import {
  persistReducer,
  persistStore,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from "redux-persist";
import playerReducer from "./features/playerSlice";
import libraryReducer from "./features/librarySlice";

function createNoopStorage() {
  return {
    getItem() {
      return Promise.resolve(null);
    },
    setItem(_key, value) {
      return Promise.resolve(value);
    },
    removeItem() {
      return Promise.resolve();
    },
  };
}

const storage =
  typeof window !== "undefined"
    ? {
        getItem(key) {
          return Promise.resolve(window.localStorage.getItem(key));
        },
        setItem(key, value) {
          window.localStorage.setItem(key, value);
          return Promise.resolve(value);
        },
        removeItem(key) {
          window.localStorage.removeItem(key);
          return Promise.resolve();
        },
      }
    : createNoopStorage();

const rootReducer = combineReducers({
  player: playerReducer,
  library: libraryReducer,
});

const persistConfig = {
  key: "hayasaka-root",
  storage,
  whitelist: ["library"],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);
