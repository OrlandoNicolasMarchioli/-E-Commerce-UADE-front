import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createAppStore } from '../../../app/store';
import {
  addToCart, emptyCart, fetchCart, remFromCart, resetCart, updateCartQuantity,
  selectCartCount, selectCartError, selectCartStatus,
} from '../../../features/cart/cartSlice';

const API = 'http://localhost:8080/api';
const item = (productId, quantity, unitPrice) =>
  ({ productId, productName: `P${productId}`, quantity, unitPrice, subtotal: quantity * unitPrice });
const cartDto = (items) =>
  ({ id: 7, userId: 1, items, total: items.reduce((s, i) => s + i.subtotal, 0) });

const ok = (body, status = 200) => ({ ok: true, status, json: async () => body });
const fail = (status, message) => ({ ok: false, status, json: async () => ({ message }) });

let fetchMock;
beforeEach(() => {
  localStorage.clear();
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});

describe('cartSlice', () => {
  it('fetchCart pide el carrito del usuario y lo guarda', async () => {
    const store = createAppStore();
    fetchMock.mockResolvedValueOnce(ok(cartDto([item(1, 2, 100)])));

    await store.dispatch(fetchCart(1));

    expect(fetchMock).toHaveBeenCalledWith(`${API}/cart?userId=1`, expect.objectContaining({ method: 'GET' }));
    expect(store.getState().cart.cart.total).toBe(200);
    expect(selectCartCount(store.getState())).toBe(2);
    expect(selectCartStatus(store.getState())).toBe('succeeded');
  });

  it('addToCart hace POST con productId y quantity y usa el carrito que devuelve el backend', async () => {
    const store = createAppStore();
    fetchMock.mockResolvedValueOnce(ok(cartDto([item(3, 1, 50)]), 201));

    await store.dispatch(addToCart({ userId: 1, productId: 3, quantity: 1 }));

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API}/cart/items?userId=1`);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ productId: 3, quantity: 1 });
    expect(store.getState().cart.cart.items).toHaveLength(1);
  });

  it('manda el JWT guardado en el header Authorization', async () => {
    localStorage.setItem('auth_token', 'abc.def.ghi');
    const store = createAppStore();
    fetchMock.mockResolvedValueOnce(ok(cartDto([])));

    await store.dispatch(fetchCart(1));

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer abc.def.ghi');
  });

  it('si no hay stock, queda el mensaje del backend y el carrito no cambia', async () => {
    const store = createAppStore();
    fetchMock.mockResolvedValueOnce(ok(cartDto([item(1, 1, 100)])));
    await store.dispatch(fetchCart(1));
    fetchMock.mockResolvedValueOnce(fail(409, 'Stock insuficiente'));

    const result = await store.dispatch(addToCart({ userId: 1, productId: 1, quantity: 99 }));

    expect(result.meta.requestStatus).toBe('rejected');
    expect(selectCartError(store.getState())).toBe('Stock insuficiente');
    expect(selectCartCount(store.getState())).toBe(1);
  });

  it('updateCartQuantity hace PUT con la cantidad nueva y usa el carrito que devuelve', async () => {
    const store = createAppStore();
    fetchMock.mockResolvedValueOnce(ok(cartDto([item(4, 3, 20)])));

    await store.dispatch(updateCartQuantity({ userId: 1, productId: 4, quantity: 3 }));

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API}/cart/items/4?userId=1`);
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body)).toEqual({ quantity: 3 });
    expect(selectCartCount(store.getState())).toBe(3);
  });

  it('remFromCart hace DELETE y vuelve a pedir el carrito para tener el total actualizado', async () => {
    const store = createAppStore();
    fetchMock
      .mockResolvedValueOnce({ ok: true, status: 204, json: async () => null })
      .mockResolvedValueOnce(ok(cartDto([item(2, 1, 30)])));

    await store.dispatch(remFromCart({ userId: 1, productId: 5 }));

    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/cart/items/5?userId=1`);
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');
    expect(fetchMock.mock.calls[1][0]).toBe(`${API}/cart?userId=1`);
    expect(store.getState().cart.cart.total).toBe(30);
  });

  it('emptyCart hace DELETE /api/cart y deja el carrito vacío', async () => {
    const store = createAppStore();
    fetchMock
      .mockResolvedValueOnce({ ok: true, status: 204, json: async () => null })
      .mockResolvedValueOnce(ok(cartDto([])));

    await store.dispatch(emptyCart(1));

    expect(fetchMock.mock.calls[0][0]).toBe(`${API}/cart?userId=1`);
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');
    expect(selectCartCount(store.getState())).toBe(0);
  });

  it('resetCart limpia el estado (logout)', async () => {
    const store = createAppStore();
    fetchMock.mockResolvedValueOnce(ok(cartDto([item(1, 3, 10)])));
    await store.dispatch(fetchCart(1));

    store.dispatch(resetCart());

    expect(selectCartCount(store.getState())).toBe(0);
    expect(selectCartStatus(store.getState())).toBe('idle');
  });
});
