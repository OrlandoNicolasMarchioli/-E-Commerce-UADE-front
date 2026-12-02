import { readFileSync } from 'node:fs';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import ProductDetailPage from '../../pages/ProductDetailPage/ProductDetailPage';
import { AuthProvider } from '../../context/AuthContext';
import { Provider } from 'react-redux';
import { createAppStore } from '../../app/store';
import { stubDataFetch } from '../../test/mockDataFetch';

// Nombres tomados de los JSON reales, así los tests no dependen de qué usuarios haya cargados.
const readData = (name) => JSON.parse(readFileSync(`public/data/${name}.json`, 'utf-8'));
const fullName = (userId) => {
  const u = readData('users').find((x) => x.id === userId);
  return `${u.firstName} ${u.lastName}`;
};

const Where = () => <div data-testid="where">{useLocation().pathname}</div>;

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Provider store={createAppStore()}><AuthProvider>
        <Routes>
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="*" element={<Where />} />
        </Routes>
      </AuthProvider></Provider>
    </MemoryRouter>,
  );

// Espera a que termine la carga (el título del producto es el h1)
const loaded = (name) => screen.findByRole('heading', { level: 1, name });

beforeEach(() => {
  localStorage.clear();
  stubDataFetch();
});

describe('ProductDetailPage · producto físico con imágenes y reseñas', () => {
  it('muestra título, categoría, precio y datos del producto', async () => {
    renderAt('/products/1');
    await loaded(/Notebook Lenovo/);
    expect(screen.getAllByText('Tecnología').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/950\.000/).length).toBeGreaterThan(0);
    expect(screen.getByRole('row', { name: new RegExp(`Publicado por ${fullName(1)}`) })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Stock disponible 10 unidades/ })).toBeInTheDocument();
  });

  it('muestra el breadcrumb con links a Inicio y a la categoría', async () => {
    const user = userEvent.setup();
    renderAt('/products/1');
    await loaded(/Notebook Lenovo/);
    await user.click(screen.getByRole('link', { name: 'Tecnología' }));
    expect(screen.getByTestId('where')).toHaveTextContent('/category/1');
  });

  it('la galería cambia de imagen al elegir una miniatura', async () => {
    const user = userEvent.setup();
    renderAt('/products/1');
    await loaded(/Notebook Lenovo/);
    const main = document.querySelector('.ui-gallery-main img');
    const firstSrc = main.getAttribute('src');
    await user.click(screen.getByRole('button', { name: 'Miniatura 2' }));
    expect(document.querySelector('.ui-gallery-main img').getAttribute('src')).not.toBe(firstSrc);
  });

  it('muestra el resumen de reseñas y el listado con el nombre de cada autor', async () => {
    renderAt('/products/1');
    await loaded(/Notebook Lenovo/);
    const section = screen.getByRole('region', { name: 'Reseñas del producto' });
    expect(within(section).getByText(/\d+ reseñas/)).toBeInTheDocument();
    const reviews = readData('reviews').filter((r) => r.productId === 1);
    expect(section.querySelectorAll('.ui-review-card')).toHaveLength(reviews.length);
    expect(within(section).getAllByText(new RegExp(fullName(reviews[0].userId))).length).toBeGreaterThan(0);
  });

  it('muestra puntaje promedio y cantidad de reseñas en la cabecera', async () => {
    renderAt('/products/1');
    await loaded(/Notebook Lenovo/);
    const reviews = readData('reviews').filter((r) => r.productId === 1);
    const avg = (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1);
    expect(screen.getByLabelText(`Puntaje ${avg} de 5`)).toHaveTextContent(`${reviews.length} reseñas`);
  });

  it('sin sesión el carrito redirige a login y no confirma una compra falsa', async () => {
    const user = userEvent.setup();
    renderAt('/products/1');
    await loaded(/Notebook Lenovo/);
    await user.click(screen.getByRole('button', { name: 'Agregar al carrito' }));
    expect(screen.getByTestId('where')).toHaveTextContent('/login');
    expect(screen.queryByText('Agregado al carrito')).not.toBeInTheDocument();
  });
});

describe('ProductDetailPage · casos particulares', () => {
  it('producto sin stock: avisa y deshabilita la compra', async () => {
    renderAt('/products/4');
    await loaded(/Mochila/);
    expect(screen.getAllByText(/Sin stock|Out of stock/).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Comprar ahora' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toBeDisabled();
  });

  it('producto sin imágenes ni reseñas: muestra placeholders y mensaje vacío', async () => {
    const fetchMock = stubDataFetch();
    const real = fetchMock.getMockImplementation();
    fetchMock.mockImplementation(async (url) =>
      /\/(images|reviews)$/.test(String(url)) ? { ok: true, status: 200, json: async () => [] } : real(url),
    );
    renderAt('/products/4');
    await loaded(/Mochila/);
    expect(document.querySelector('.ui-gallery-main img')).toBeNull();
    expect(screen.getByText('Todavía no tiene reseñas')).toBeInTheDocument();
    expect(screen.getByText('Este producto todavía no tiene reseñas.')).toBeInTheDocument();
  });

  it('servicio: muestra duración y modalidad, sin cantidad ni stock', async () => {
    renderAt('/products/6');
    await loaded(/Clases particulares/);
    expect(screen.getByRole('row', { name: /Duración 60 minutos/ })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Modalidad Virtual/ })).toBeInTheDocument();
    expect(screen.queryByText('Cantidad:')).not.toBeInTheDocument();
    expect(screen.queryByText(/null/)).not.toBeInTheDocument();
    expect(screen.getByText('✓ Disponible')).toBeInTheDocument();
  });

  it('pocas unidades: muestra la advertencia de stock bajo', async () => {
    renderAt('/products/8');
    await loaded(/Resaltadores/);
    expect(screen.getByText('⚠ Últimas 8 unidades')).toBeInTheDocument();
  });
});

describe('ProductDetailPage · errores', () => {
  it('producto inexistente muestra "Producto no encontrado" y permite volver al catálogo', async () => {
    const user = userEvent.setup();
    renderAt('/products/9999');
    expect(await screen.findByRole('heading', { name: 'Producto no encontrado' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ver todos los productos' }));
    expect(screen.getByTestId('where')).toHaveTextContent('/search');
  });

  it('un id no numérico también muestra "Producto no encontrado"', async () => {
    renderAt('/products/abc');
    expect(await screen.findByRole('heading', { name: 'Producto no encontrado' })).toBeInTheDocument();
  });

  it('si falla la carga muestra el error y permite reintentar', async () => {
    const fetchMock = stubDataFetch();
    fetchMock.mockImplementation(async () => ({ ok: false, status: 500, json: async () => ({}) }));
    const user = userEvent.setup();
    renderAt('/products/1');
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar el producto');
    stubDataFetch();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    await loaded(/Notebook Lenovo/);
  });

  it('si fallan las reseñas o no viene el vendedor, igual muestra el producto', async () => {
    const fetchMock = stubDataFetch();
    const real = fetchMock.getMockImplementation();
    fetchMock.mockImplementation(async (url) => {
      if (String(url).endsWith('/reviews')) return { ok: false, status: 500, json: async () => ({}) };
      const response = await real(url);
      if (!/\/products\/1$/.test(String(url))) return response;
      const product = await response.json();
      return { ok: true, status: 200, json: async () => ({ ...product, publisherFirstName: null }) };
    });
    renderAt('/products/1');
    await loaded(/Notebook Lenovo/);
    expect(screen.queryByText(/Publicado por/)).not.toBeInTheDocument();
    expect(screen.getByText('Este producto todavía no tiene reseñas.')).toBeInTheDocument();
  });

  it('un id no numérico no llega a consultar al backend', async () => {
    const fetchMock = stubDataFetch();
    renderAt('/products/abc');
    expect(await screen.findByRole('heading', { name: 'Producto no encontrado' })).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/products/abc'))).toBe(false);
  });

  it('muestra el estado de carga inicial', () => {
    renderAt('/products/1');
    expect(screen.getByRole('status')).toHaveTextContent('Cargando producto');
    return waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
  });
});
