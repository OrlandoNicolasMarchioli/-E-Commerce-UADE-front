import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  fetchCartRequest,
  addCartItemRequest,
  updateCartItemRequest,
  removeCartItemRequest,
  clearCartRequest,
} from '../../services/cartApi';

// Misma forma que CartResponseDTO del backend.
const EMPTY_CART = { id: null, userId: null, items: [], total: 0 };

const initialState = {
  cart: EMPTY_CART,
  status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
  error: null,
};

// Convierte cualquier error (ApiError, red caída, etc.) en un mensaje serializable
// para guardarlo en el store.
const toMessage = (error) =>
  error?.message || 'No se pudo comunicar con el servidor';

// ---------- Thunks (llamadas al backend) ----------

// Trae el carrito del usuario. Si no existe, el backend lo crea vacío.
export const fetchCart = createAsyncThunk(
  'cart/fetchCart',
  async (userId, { rejectWithValue }) => {
    try {
      return await fetchCartRequest(userId);
    } catch (error) {
      return rejectWithValue(toMessage(error));
    }
  },
);

// Agrega un producto. El backend valida stock y devuelve el carrito completo.
export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async ({ userId, productId, quantity = 1 }, { rejectWithValue }) => {
    try {
      return await addCartItemRequest(userId, productId, quantity);
    } catch (error) {
      return rejectWithValue(toMessage(error));
    }
  },
);

// Cambia la cantidad de un producto que ya está en el carrito (botones +/-).
// El backend valida stock y devuelve el carrito completo.
export const updateCartQuantity = createAsyncThunk(
  'cart/updateCartQuantity',
  async ({ userId, productId, quantity }, { rejectWithValue }) => {
    try {
      return await updateCartItemRequest(userId, productId, quantity);
    } catch (error) {
      return rejectWithValue(toMessage(error));
    }
  },
);

// Quita un producto. El DELETE responde 204 sin cuerpo, así que volvemos a
// pedir el carrito para tener el total recalculado por el backend.
export const remFromCart = createAsyncThunk(
  'cart/remFromCart',
  async ({ userId, productId }, { rejectWithValue }) => {
    try {
      await removeCartItemRequest(userId, productId);
      return await fetchCartRequest(userId);
    } catch (error) {
      return rejectWithValue(toMessage(error));
    }
  },
);

// Vacía el carrito completo (DELETE /api/cart).
export const emptyCart = createAsyncThunk(
  'cart/emptyCart',
  async (userId, { rejectWithValue }) => {
    try {
      await clearCartRequest(userId);
      return await fetchCartRequest(userId);
    } catch (error) {
      return rejectWithValue(toMessage(error));
    }
  },
);

// ---------- Slice ----------

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    // Para el logout: no queremos que el próximo usuario vea este carrito.
    resetCart: () => initialState,
    // Para ocultar el cartel de error cuando el usuario lo cierra o reintenta.
    clearCartError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Todos los thunks devuelven un CartResponseDTO, así que comparten
    // el mismo manejo de pending / fulfilled / rejected.
    [fetchCart, addToCart, updateCartQuantity, remFromCart, emptyCart].forEach((thunk) => {
      builder
        .addCase(thunk.pending, (state) => {
          state.status = 'loading';
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.status = 'succeeded';
          state.cart = action.payload ?? EMPTY_CART;
        })
        .addCase(thunk.rejected, (state, action) => {
          // Si falla una modificación (ej. sin stock) el carrito anterior
          // sigue siendo válido: solo guardamos el error para mostrarlo.
          state.status = 'failed';
          state.error = action.payload ?? action.error.message;
        });
    });
  },
});

export const { resetCart, clearCartError } = cartSlice.actions;

// ---------- Selectores ----------
export const selectCart = (state) => state.cart.cart;
export const selectCartItems = (state) => state.cart.cart.items;
export const selectCartTotal = (state) => state.cart.cart.total;
export const selectCartStatus = (state) => state.cart.status;
export const selectCartError = (state) => state.cart.error;
export const selectCartCount = (state) =>
  state.cart.cart.items.reduce((sum, item) => sum + item.quantity, 0);

export default cartSlice.reducer;
