import { http } from './api/client';
import { ORDERS } from './api/endpoints';

// Llamadas reales a OrderController (/api/orders). Todas requieren JWT.
// Las respuestas tienen la forma de OrderResponseDTO:
// { id, userId, orderDate, status, items, total }

// GET /api/orders?userId=1 → historial de compras del usuario
export const getOrders = (userId) =>
  http.get(ORDERS.BASE, { params: { userId } });

// GET /api/orders/{id}?userId=1 → el backend verifica que la orden sea del usuario
export const getOrderById = (userId, orderId) =>
  http.get(ORDERS.BY_ID(orderId), { params: { userId } });

// POST /api/orders?userId=1 → checkout. Sin body: la orden se arma con el
// carrito guardado en la base. El backend valida y descuenta stock, y vacía el carrito.
export const createOrder = (userId) =>
  http.post(ORDERS.BASE, undefined, { params: { userId } });
