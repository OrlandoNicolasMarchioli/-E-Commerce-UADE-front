import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import SearchPage from '../../pages/SearchPage/SearchPage';
import CategoryPage from '../../pages/CategoryPage/CategoryPage';
import { stubDataFetch } from '../../test/mockDataFetch';

const Where = () => {
  const { pathname, search } = useLocation();
  return <div data-testid="where">{pathname + search}</div>;
};

const renderAt = (path) => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/search" element={<><SearchPage /><Where /></>} />
      <Route path="/category/:id" element={<><CategoryPage /><Where /></>} />
      <Route path="*" element={<Where />} />
    </Routes>
  </MemoryRouter>,
);

const cardNames = () => [...document.querySelectorAll('.ui-product-card')].map((c) => c.getAttribute('aria-label'));
const waitForCards = () => waitFor(() => expect(cardNames().length).toBeGreaterThan(0));

beforeEach(() => {
  stubDataFetch();
});

describe('SearchPage', () => {
  it('sin búsqueda muestra todo el catálogo', async () => {
    renderAt('/search');
    await waitForCards();
    expect(screen.getByText(/\d+ productos/)).toBeInTheDocument();
  });

  it('filtra por el texto de la URL, sin importar tildes ni mayúsculas', async () => {
    renderAt('/search?q=NOTEBOOK');
    await waitForCards();
    const names = cardNames();
    expect(names.length).toBeGreaterThan(0);
    expect(names.every((name) => /notebook/i.test(name))).toBe(true);
    expect(screen.getByText(new RegExp(`${names.length} productos? para “NOTEBOOK”`))).toBeInTheDocument();
  });

  it('busca también por categoría ("libreria" encuentra "Librería")', async () => {
    renderAt('/search?q=libreria');
    await waitForCards();
    expect(cardNames().length).toBeGreaterThan(0);
  });

  it('buscar desde el campo actualiza la URL', async () => {
    const user = userEvent.setup();
    renderAt('/search');
    await waitForCards();
    await user.type(screen.getByRole('textbox', { name: 'Campo de búsqueda' }), 'mochila{Enter}');
    expect(screen.getByTestId('where')).toHaveTextContent('/search?q=mochila');
    await waitFor(() => expect(cardNames()).toEqual([expect.stringMatching(/Mochila/)]));
  });

  it('elegir una categoría filtra y la guarda en la URL', async () => {
    const user = userEvent.setup();
    renderAt('/search');
    await waitForCards();
    await user.click(await screen.findByRole('tab', { name: 'Tecnología' }));
    expect(screen.getByTestId('where')).toHaveTextContent('/search?category=1');
    expect(screen.getByRole('tab', { name: 'Tecnología' })).toHaveAttribute('aria-selected', 'true');
  });

  it('sin resultados muestra un mensaje', async () => {
    renderAt('/search?q=zzzz-no-existe');
    expect(await screen.findByText('No encontramos productos con esos filtros.')).toBeInTheDocument();
  });

  it('si falla el backend muestra el error y permite reintentar', async () => {
    const fetchMock = stubDataFetch();
    const real = fetchMock.getMockImplementation();
    fetchMock.mockImplementation(async () => ({ ok: false, status: 500, json: async () => ({}) }));
    const user = userEvent.setup();
    renderAt('/search');
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar los productos');
    fetchMock.mockImplementation(real);
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitForCards();
  });
});

describe('CategoryPage', () => {
  it('muestra el nombre de la categoría y solo sus productos, en orden alfabético', async () => {
    renderAt('/category/2');
    await waitForCards();
    expect(screen.getAllByText('Librería').length).toBeGreaterThan(0);
    const names = cardNames();
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' })));
    expect(screen.getByText(`${names.length} productos`)).toBeInTheDocument();
  });

  it('cambiar de categoría navega a la otra', async () => {
    const user = userEvent.setup();
    renderAt('/category/2');
    await waitForCards();
    await user.click(screen.getByRole('tab', { name: 'Tecnología' }));
    expect(screen.getByTestId('where')).toHaveTextContent('/category/1');
  });

  it('una categoría inexistente muestra "Categoría no encontrada"', async () => {
    renderAt('/category/999');
    expect(await screen.findByRole('heading', { name: 'Categoría no encontrada' })).toBeInTheDocument();
  });
});
