import { configureStore } from '@reduxjs/toolkit';
import cartReducer from '../features/cart/cartSlice';

// Store global de Redux. Cada slice nuevo (auth, products, orders...) se suma acá.
// Se exporta una función además del store para que los tests usen uno limpio.
export const createAppStore = (preloadedState) =>
  configureStore({
    reducer: {
      cart: cartReducer,
    },
    preloadedState,
  });

export const store = createAppStore();
