import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '../../context/AuthContext';
import MyProductsPage from '../../pages/MyProductsPage/MyProductsPage';
import ProductFormPage from '../../pages/ProductFormPage/ProductFormPage';
import { stubDataFetch } from '../../test/mockDataFetch';

// Las lecturas las responde el backend falso común (en los JSON de ejemplo
// todos los productos son del usuario 1). Las escrituras se simulan acá y se
// guardan en `calls` para revisar qué se mandó.

const OWNER = { id: 1, firstName: 'Ana', lastName: 'Gómez', email: 'ana@uade.edu.ar', role: 'USER' };
const OTHER = { id: 2, firstName: 'Beto', lastName: 'Pérez', email: 'beto@uade.edu.ar', role: 'USER' };

let fetchMock;
let calls;
let failWith; // { match: RegExp, status, message } para simular un error del back

const json = (body, status = 200) => ({ ok: true, status, json: async () => body });

beforeEach(() => {
  localStorage.clear();
  calls = [];
  failWith = null;
  fetchMock = stubDataFetch();
  const readOnly = fetchMock.getMockImplementation();
  fetchMock.mockImplementation(async (url, init = {}) => {
    const method = init.method ?? 'GET';
    if (method === 'GET') return readOnly(url, init);
    const { pathname } = new URL(String(url));
    const body = init.body instanceof FormData ? init.body : init.body ? JSON.parse(init.body) : null;
    calls.push({ method, pathname, body, headers: init.headers });
    if (failWith && failWith.match.test(`${method} ${pathname}`)) {
      return { ok: false, status: failWith.status, json: async () => ({ message: failWith.message }) };
    }
    if (method === 'DELETE') return { ok: true, status: 204, json: async () => null };
    if (pathname.endsWith('/images/upload')) {
      return json(body.getAll('files').map((file, i) => ({ id: 100 + i, url: `http://x/${file.name}`, imageOrder: i + 1 })), 201);
    }
    const id = pathname.match(/\/products\/(\d+)$/)?.[1] ?? 77;
    return json({ ...body, id: Number(id), publisherId: OWNER.id }, 200);
  });
});

const loginAs = (user) => {
  localStorage.setItem('auth_user', JSON.stringify(user));
  localStorage.setItem('auth_token', 'jwt.de.prueba');
};

const Where = () => {
  const { pathname } = useLocation();
  return <div data-testid="where">{pathname}</div>;
};

const renderAt = (path) => render(
  <MemoryRouter initialEntries={[path]}>
    <AuthProvider>
      <Routes>
        <Route path="/my-products" element={<><MyProductsPage /><Where /></>} />
        <Route path="/my-products/new" element={<><ProductFormPage /><Where /></>} />
        <Route path="/my-products/:id/edit" element={<><ProductFormPage /><Where /></>} />
        <Route path="*" element={<Where />} />
      </Routes>
    </AuthProvider>
  </MemoryRouter>,
);

const callsTo = (method, pattern) => calls.filter((c) => c.method === method && pattern.test(c.pathname));

describe('Mis publicaciones', () => {
  it('lista solo los productos del usuario logueado', async () => {
    loginAs(OWNER);
    renderAt('/my-products');
    expect(await screen.findByRole('link', { name: /Cuaderno Rivadavia/ })).toBeInTheDocument();
    expect(screen.getAllByRole('row').length).toBeGreaterThan(5);
  });

  it('si no publicó nada muestra el estado vacío con el botón para publicar', async () => {
    loginAs(OTHER);
    const user = userEvent.setup();
    renderAt('/my-products');
    expect(await screen.findByText('Todavía no publicaste productos')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /Publicar producto/ })[0]);
    expect(screen.getByTestId('where')).toHaveTextContent('/my-products/new');
  });

  it('cambiar el stock en la fila hace PUT con el producto completo', async () => {
    loginAs(OWNER);
    const user = userEvent.setup();
    renderAt('/my-products');
    const input = await screen.findByRole('spinbutton', { name: /Stock de Cuaderno Rivadavia/ });

    await user.clear(input);
    await user.type(input, '50');
    await user.click(within(input.closest('td')).getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Stock de “Cuaderno Rivadavia A4 rayado” actualizado a 50.')).toBeInTheDocument();
    const [put] = callsTo('PUT', /^\/api\/products\/2$/);
    expect(put.body).toMatchObject({ name: 'Cuaderno Rivadavia A4 rayado', stock: 50, type: 'PHYSICAL', categoryId: 2 });
    expect(put.headers.Authorization).toBe('Bearer jwt.de.prueba');
  });

  it('los servicios no tienen stock editable', async () => {
    loginAs(OWNER);
    renderAt('/my-products');
    await screen.findByRole('link', { name: /Curso de Introducción a SQL/ });
    expect(screen.queryByRole('spinbutton', { name: /Stock de Curso de Introducción a SQL/ })).not.toBeInTheDocument();
  });

  it('eliminar pide confirmación y hace DELETE', async () => {
    loginAs(OWNER);
    const user = userEvent.setup();
    renderAt('/my-products');
    await user.click(await screen.findByRole('button', { name: 'Eliminar Agenda universitaria 2027' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Agenda universitaria 2027');

    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    expect(await screen.findByText('“Agenda universitaria 2027” se eliminó.')).toBeInTheDocument();
    expect(callsTo('DELETE', /^\/api\/products\/12$/)).toHaveLength(1);
  });

  it('si el producto ya tiene compras muestra el error del backend', async () => {
    loginAs(OWNER);
    failWith = { match: /^DELETE /, status: 409, message: 'No se puede eliminar el producto 1 porque ya tiene compras' };
    const user = userEvent.setup();
    renderAt('/my-products');
    await user.click(await screen.findByRole('button', { name: /Eliminar Notebook Lenovo/ }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('ya tiene compras');
  });

  it('cancelar la confirmación no borra nada', async () => {
    loginAs(OWNER);
    const user = userEvent.setup();
    renderAt('/my-products');
    await user.click(await screen.findByRole('button', { name: /Eliminar Notebook Lenovo/ }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });
});

describe('Publicar producto', () => {
  const fillPhysical = async (user) => {
    await user.type(await screen.findByLabelText('Nombre'), 'Termo Stanley');
    await user.type(screen.getByLabelText('Descripción'), 'Termo de 1 litro');
    await user.selectOptions(screen.getByLabelText('Categoría'), 'Accesorios');
    await user.type(screen.getByLabelText('Precio ($)'), '45000');
    await user.type(screen.getByLabelText('Stock'), '3');
  };

  it('crea el producto, sube las fotos y vuelve a Mis publicaciones', async () => {
    loginAs(OWNER);
    const user = userEvent.setup();
    renderAt('/my-products/new');
    await fillPhysical(user);
    const photo = new File(['png'], 'termo.png', { type: 'image/png' });
    await user.upload(document.querySelector('input[type="file"]'), photo);
    expect(await screen.findByAltText('Foto nueva 1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Publicar producto' }));

    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent(/^\/my-products$/));
    expect(await screen.findByText('“Termo Stanley” se guardó correctamente.')).toBeInTheDocument();
    const [post] = callsTo('POST', /^\/api\/products$/);
    expect(post.body).toEqual({
      name: 'Termo Stanley', description: 'Termo de 1 litro', price: 45000, type: 'PHYSICAL',
      stock: 3, minutesDuration: null, attendanceType: null, categoryId: 3,
    });
    const [upload] = callsTo('POST', /^\/api\/products\/77\/images\/upload$/);
    expect(upload.body.getAll('files').map((f) => f.name)).toEqual(['termo.png']);
    expect(upload.headers['Content-Type']).toBeUndefined();
  });

  it('un servicio pide duración y modalidad y no manda stock', async () => {
    loginAs(OWNER);
    const user = userEvent.setup();
    renderAt('/my-products/new');
    await user.type(await screen.findByLabelText('Nombre'), 'Clases de inglés');
    await user.selectOptions(screen.getByLabelText('Tipo'), 'Servicio');
    expect(screen.queryByLabelText('Stock')).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Categoría'), 'Clases y cursos');
    await user.type(screen.getByLabelText('Precio ($)'), '9000');
    await user.type(screen.getByLabelText('Duración (minutos)'), '60');
    await user.selectOptions(screen.getByLabelText('Modalidad'), 'Presencial');

    await user.click(screen.getByRole('button', { name: 'Publicar producto' }));

    await waitFor(() => expect(callsTo('POST', /^\/api\/products$/)).toHaveLength(1));
    expect(callsTo('POST', /^\/api\/products$/)[0].body).toMatchObject({
      type: 'SERVICE', stock: null, minutesDuration: 60, attendanceType: 'PRESENCIAL', categoryId: 4,
    });
  });

  it('valida en el front antes de llamar al backend', async () => {
    loginAs(OWNER);
    const user = userEvent.setup();
    renderAt('/my-products/new');
    await screen.findByLabelText('Nombre');
    await user.click(screen.getByRole('button', { name: 'Publicar producto' }));
    expect(screen.getByRole('alert')).toHaveTextContent('El nombre es obligatorio');
    expect(calls).toHaveLength(0);
  });

  it('si fallan las fotos, reintentar edita el producto creado en vez de duplicarlo', async () => {
    loginAs(OWNER);
    failWith = { match: /images\/upload$/, status: 413, message: 'Las imágenes no pueden pesar más de 5 MB cada una' };
    const user = userEvent.setup();
    renderAt('/my-products/new');
    await fillPhysical(user);
    await user.upload(document.querySelector('input[type="file"]'), new File(['x'], 'grande.png', { type: 'image/png' }));
    await screen.findByAltText('Foto nueva 1');

    await user.click(screen.getByRole('button', { name: 'Publicar producto' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('5 MB');

    failWith = null;
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent(/^\/my-products$/));
    expect(callsTo('POST', /^\/api\/products$/)).toHaveLength(1);
    expect(callsTo('PUT', /^\/api\/products\/77$/)).toHaveLength(1);
  });
});

describe('Editar producto', () => {
  it('carga los datos actuales, permite quitar fotos y guarda con PUT', async () => {
    loginAs(OWNER);
    const user = userEvent.setup();
    renderAt('/my-products/1/edit');
    expect(await screen.findByLabelText('Nombre')).toHaveValue('Notebook Lenovo IdeaPad 15"');
    expect(screen.getByLabelText('Stock')).toHaveValue(10);

    await user.click(screen.getByRole('button', { name: 'Quitar foto 1' }));
    await user.clear(screen.getByLabelText('Stock'));
    await user.type(screen.getByLabelText('Stock'), '7');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent(/^\/my-products$/));
    expect(callsTo('PUT', /^\/api\/products\/1$/)[0].body).toMatchObject({ stock: 7, categoryId: 1 });
    expect(callsTo('DELETE', /^\/api\/products\/1\/images\/1$/)).toHaveLength(1);
  });

  it('no deja editar el producto de otro usuario', async () => {
    loginAs(OTHER);
    renderAt('/my-products/1/edit');
    expect(await screen.findByRole('alert')).toHaveTextContent('Solo quien publicó este producto puede editarlo');
    expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument();
  });

  it('un producto inexistente lo avisa', async () => {
    loginAs(OWNER);
    renderAt('/my-products/9999/edit');
    expect(await screen.findByRole('alert')).toHaveTextContent('El producto no existe');
  });
});
