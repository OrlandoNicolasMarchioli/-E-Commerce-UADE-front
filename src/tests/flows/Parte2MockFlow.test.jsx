import { beforeEach, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../../App';
import { AuthProvider } from '../../context/AuthContext';
import { CartProvider } from '../../context/CartContext';
import { Provider } from 'react-redux';
import { createAppStore } from '../../app/store';
import { stubDataFetch } from '../../test/mockDataFetch';
import { clearMockCache } from '../../services/api/mockClient';

beforeEach(() => {
  localStorage.clear();
  clearMockCache();
  stubDataFetch();
});

const renderRoute = (path) => render(
  <MemoryRouter initialEntries={[path]}>
    <Provider store={createAppStore()}>
      <AuthProvider><CartProvider><App /></CartProvider></AuthProvider>
    </Provider>
  </MemoryRouter>,
);

it('la ruta /cart sin sesión demostrativa redirige al login', () => {
  renderRoute('/cart');
  expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
});

it('usuario agrega al carrito: el detalle llama a POST /api/cart/items', async () => {
  const users = await (await fetch('/data/users.json')).json();
  localStorage.setItem('uade_mock_session', JSON.stringify(users[0]));
  // Los JSON siguen saliendo de /public/data; el carrito va al backend (simulado acá).
  const fetchMock = stubDataFetch();
  const serveData = fetchMock.getMockImplementation();
  fetchMock.mockImplementation(async (url, init) => {
    if (!String(url).startsWith('http://localhost:8080/api/cart')) return serveData(url);
    return { ok: true, status: 201, json: async () => ({
      id: 1, userId: users[0].id, total: 950000,
      items: [{ productId: 1, productName: 'Notebook', quantity: 1, unitPrice: 950000, subtotal: 950000 }],
    }) };
  });
  const user = userEvent.setup();
  renderRoute('/products/1');
  expect(await screen.findByRole('heading', { name: /Notebook Lenovo/ })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Add to cart' }));
  expect(await screen.findByText('Agregado al carrito')).toBeInTheDocument();

  const [url, init] = fetchMock.mock.calls.find(([u]) => String(u).includes('/api/cart/items'));
  expect(url).toBe(`http://localhost:8080/api/cart/items?userId=${users[0].id}`);
  expect(init.method).toBe('POST');
  expect(JSON.parse(init.body)).toEqual({ productId: 1, quantity: 1 });
});

it('si el backend rechaza el agregado, muestra el error y no confirma', async () => {
  const users = await (await fetch('/data/users.json')).json();
  localStorage.setItem('uade_mock_session', JSON.stringify(users[0]));
  const fetchMock = stubDataFetch();
  const serveData = fetchMock.getMockImplementation();
  fetchMock.mockImplementation(async (url) => String(url).includes('/api/cart')
    ? { ok: false, status: 401, json: async () => ({ message: 'Se requiere autenticación' }) }
    : serveData(url));
  const user = userEvent.setup();
  renderRoute('/products/1');
  expect(await screen.findByRole('heading', { name: /Notebook Lenovo/ })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Add to cart' }));
  expect(await screen.findByText('Se requiere autenticación')).toBeInTheDocument();
  expect(screen.queryByText('Agregado al carrito')).not.toBeInTheDocument();
});

it('usuario mock confirma una compra simulada desde el carrito', async () => {
  const users = await (await fetch('/data/users.json')).json();
  localStorage.setItem('uade_mock_session', JSON.stringify(users[0]));
  // La página del carrito y el checkout todavía usan el carrito simulado (CartContext).
  localStorage.setItem(`uade_mock_cart_${users[0].id}`, JSON.stringify({
    id: users[0].id, userId: users[0].id, total: 950000,
    items: [{ productId: 1, productName: 'Notebook', quantity: 1, unitPrice: 950000, subtotal: 950000 }],
  }));
  const user = userEvent.setup();
  renderRoute('/');
  await user.click(await screen.findByRole('button', { name: /Cart \(1 items\)/ }));
  expect(await screen.findByRole('heading', { name: 'Carrito' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Confirm purchase' }));
  await user.click(screen.getByRole('button', { name: 'Confirm', exact: true }));
  await waitFor(() => expect(screen.getByRole('heading', { name: /Detalle de compra/ })).toBeInTheDocument());
  expect(localStorage.getItem(`uade_mock_orders_${users[0].id}`)).toContain('PENDING');
});