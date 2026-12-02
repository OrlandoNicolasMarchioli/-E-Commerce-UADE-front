import { beforeEach, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import App from '../../App';
import { AuthProvider } from '../../context/AuthContext';
import { createAppStore } from '../../app/store';
import { stubDataFetch } from '../../test/mockDataFetch';

// Flujo del carrito y la compra contra un backend falso: el catálogo lo responde
// stubDataFetch y /api/cart y /api/orders se simulan acá, con los mismos DTOs
// que el backend real (CartResponseDTO / OrderResponseDTO).

const USER = { id: 7, firstName: 'Ana', lastName: 'Gómez', email: 'ana@uade.edu.ar', role: 'USER' };
const NOTEBOOK = { productId: 1, productName: 'Notebook Lenovo IdeaPad 15"', unitPrice: 950000 };

let fetchMock;
let backend;

const json = (body, status = 200) => ({ ok: true, status, json: async () => body });
const noContent = () => ({ ok: true, status: 204, json: async () => null });
const fail = (status, message) => ({ ok: false, status, json: async () => ({ message }) });

const cartDto = () => {
  const items = backend.items.map((item) => ({ ...item, subtotal: item.unitPrice * item.quantity }));
  return { id: 1, userId: USER.id, items, total: items.reduce((sum, i) => sum + i.subtotal, 0) };
};

// Simula CartController y OrderController, guardando el carrito en memoria.
const fakeBackend = async (url, init = {}) => {
  const { pathname } = new URL(url);
  const method = init.method ?? 'GET';
  const body = init.body ? JSON.parse(init.body) : null;
  backend.calls.push({ method, pathname, body });

  if (backend.failWith) return fail(...backend.failWith);
  if (pathname === '/api/cart' && method === 'GET') return json(cartDto());
  if (pathname === '/api/cart' && method === 'DELETE') { backend.items = []; return noContent(); }
  if (pathname === '/api/cart/items' && method === 'POST') {
    const old = backend.items.find((i) => i.productId === body.productId);
    if (old) old.quantity += body.quantity;
    else backend.items.push({ ...NOTEBOOK, productId: body.productId, quantity: body.quantity });
    return json(cartDto(), 201);
  }
  const item = pathname.match(/^\/api\/cart\/items\/(\d+)$/);
  if (item && method === 'PUT') {
    backend.items.find((i) => i.productId === Number(item[1])).quantity = body.quantity;
    return json(cartDto());
  }
  if (item && method === 'DELETE') {
    backend.items = backend.items.filter((i) => i.productId !== Number(item[1]));
    return noContent();
  }
  if (pathname === '/api/orders' && method === 'POST') {
    backend.order = { ...cartDto(), id: 42, orderDate: '2026-11-30T10:00:00', status: 'PENDING' };
    backend.items = [];
    return json(backend.order, 201);
  }
  if (pathname === '/api/orders/42' && method === 'GET') return json(backend.order);
  return fail(404, 'No encontrado');
};

beforeEach(() => {
  localStorage.clear();
  backend = { items: [], calls: [], order: null, failWith: null };
  fetchMock = stubDataFetch();
  const serveData = fetchMock.getMockImplementation();
  // /api/cart y /api/orders los maneja fakeBackend; el catálogo, el backend falso común.
  fetchMock.mockImplementation((url, init) =>
    /\/api\/(cart|orders)/.test(String(url)) ? fakeBackend(String(url), init) : serveData(url, init));
});

const login = () => {
  localStorage.setItem('auth_user', JSON.stringify(USER));
  localStorage.setItem('auth_token', 'jwt.de.prueba');
};

const renderRoute = (path) => render(
  <MemoryRouter initialEntries={[path]}>
    <Provider store={createAppStore()}>
      <AuthProvider><App /></AuthProvider>
    </Provider>
  </MemoryRouter>,
);

const callsTo = (method, pathname) =>
  backend.calls.filter((c) => c.method === method && c.pathname === pathname);

it('la ruta /cart sin sesión redirige al login', () => {
  renderRoute('/cart');
  expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
});

it('al iniciar con sesión, el contador de la navbar sale del carrito de la base', async () => {
  login();
  backend.items = [{ ...NOTEBOOK, quantity: 3 }];
  renderRoute('/');
  expect(await screen.findByRole('button', { name: 'Carrito (3 productos)' })).toBeInTheDocument();
});

it('agregar desde el detalle hace POST y actualiza el contador', async () => {
  login();
  const user = userEvent.setup();
  renderRoute('/products/1');
  expect(await screen.findByRole('heading', { name: /Notebook Lenovo/ })).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Agregar al carrito' }));

  expect(await screen.findByText('Agregado al carrito')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Carrito (1 productos)' })).toBeInTheDocument();
  expect(callsTo('POST', '/api/cart/items')[0].body).toEqual({ productId: 1, quantity: 1 });
});

it('si el backend rechaza el agregado, muestra el error y no confirma', async () => {
  login();
  const user = userEvent.setup();
  renderRoute('/products/1');
  expect(await screen.findByRole('heading', { name: /Notebook Lenovo/ })).toBeInTheDocument();
  backend.failWith = [409, 'Stock insuficiente'];

  await user.click(screen.getByRole('button', { name: 'Agregar al carrito' }));

  expect(await screen.findByText('Stock insuficiente')).toBeInTheDocument();
  expect(screen.queryByText('Agregado al carrito')).not.toBeInTheDocument();
});

it('la página del carrito muestra lo guardado y permite cambiar la cantidad', async () => {
  login();
  backend.items = [{ ...NOTEBOOK, quantity: 1 }];
  const user = userEvent.setup();
  renderRoute('/cart');
  const item = (await screen.findByText(NOTEBOOK.productName)).closest('.ui-cart-item');

  await user.click(within(item).getByRole('button', { name: 'Sumar' }));

  await waitFor(() => expect(screen.getByRole('button', { name: 'Carrito (2 productos)' })).toBeInTheDocument());
  expect(callsTo('PUT', '/api/cart/items/1')[0].body).toEqual({ quantity: 2 });
});

it('eliminar un ítem hace DELETE y deja el carrito vacío', async () => {
  login();
  backend.items = [{ ...NOTEBOOK, quantity: 2 }];
  const user = userEvent.setup();
  renderRoute('/cart');
  await screen.findByText(NOTEBOOK.productName);

  await user.click(screen.getByRole('button', { name: /Quitar/ }));

  expect(await screen.findByText('Tu carrito está vacío')).toBeInTheDocument();
  expect(callsTo('DELETE', '/api/cart/items/1')).toHaveLength(1);
});

it('vaciar el carrito hace DELETE /api/cart', async () => {
  login();
  backend.items = [{ ...NOTEBOOK, quantity: 2 }];
  const user = userEvent.setup();
  renderRoute('/cart');
  await screen.findByText(NOTEBOOK.productName);

  await user.click(screen.getByRole('button', { name: 'Vaciar carrito' }));

  expect(await screen.findByText('Tu carrito está vacío')).toBeInTheDocument();
  expect(callsTo('DELETE', '/api/cart')).toHaveLength(1);
});

it('confirmar la compra hace POST /api/orders y muestra el detalle de la orden', async () => {
  login();
  backend.items = [{ ...NOTEBOOK, quantity: 1 }];
  const user = userEvent.setup();
  renderRoute('/cart');
  await screen.findByText(NOTEBOOK.productName);

  await user.click(screen.getByRole('button', { name: 'Confirmar compra' }));
  await user.click(screen.getByRole('button', { name: 'Confirmar', exact: true }));

  expect(await screen.findByRole('heading', { name: /Detalle de compra/ })).toBeInTheDocument();
  expect(callsTo('POST', '/api/orders')).toHaveLength(1);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Carrito (0 productos)' })).toBeInTheDocument());
});
