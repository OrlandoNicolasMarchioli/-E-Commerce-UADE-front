import { http } from './api/client';
import { CART } from './api/endpoints';

// Llamadas reales al backend (CartController, /api/cart).
// Todas requieren JWT: client.js agrega el header Authorization si hay token.
// El backend identifica el carrito por userId (query param), no por id de carrito.

// GET /api/cart?userId=1 → CartResponseDTO { id, userId, items, total }
export const fetchCartRequest = (userId) =>
  http.get(CART.BASE, { params: { userId } });

// POST /api/cart/items?userId=1  body { productId, quantity } → CartResponseDTO
// Si el producto ya está en el carrito, el backend suma la cantidad.
export const addCartItemRequest = (userId, productId, quantity) =>
  http.post(CART.ITEMS, { productId, quantity }, { params: { userId } });

// PUT /api/cart/items/{productId}?userId=1  body { quantity } → CartResponseDTO
// Reemplaza la cantidad (no la suma): es lo que usan los botones +/- del carrito.
export const updateCartItemRequest = (userId, productId, quantity) =>
  http.put(CART.ITEM(productId), { quantity }, { params: { userId } });

// DELETE /api/cart/items/{productId}?userId=1 → 204 sin cuerpo
export const removeCartItemRequest = (userId, productId) =>
  http.delete(CART.ITEM(productId), { params: { userId } });

// DELETE /api/cart?userId=1 → 204 sin cuerpo
export const clearCartRequest = (userId) =>
  http.delete(CART.BASE, { params: { userId } });
