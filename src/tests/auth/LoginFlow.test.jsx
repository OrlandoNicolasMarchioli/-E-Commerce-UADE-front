import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import LoginPage from '../../pages/LoginPage/LoginPage';

const USER = { id: 5, firstName: 'Ana', lastName: 'Gómez', email: 'ana@uade.edu.ar', role: 'USER' };

const Home = () => {
  const { user, logout } = useAuth();
  return <div>
    <p>Hola {user?.firstName ?? 'invitado'}</p>
    <button onClick={logout}>Salir</button>
  </div>;
};

const renderLogin = () => render(
  <MemoryRouter initialEntries={['/login']}>
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Home />} />
      </Routes>
    </AuthProvider>
  </MemoryRouter>,
);

const fillAndSubmit = async (user) => {
  await user.type(screen.getByLabelText('Email'), 'ana@uade.edu.ar');
  await user.type(screen.getByLabelText('Contraseña'), 'secreta');
  await user.click(screen.getByRole('button', { name: 'Ingresar' }));
};

let fetchMock;
beforeEach(() => {
  localStorage.clear();
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});

describe('Login real contra /api/auth/login', () => {
  it('manda email y password, guarda el JWT y el usuario', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'jwt.123', user: USER }) });
    const user = userEvent.setup();
    renderLogin();

    await fillAndSubmit(user);

    expect(await screen.findByText('Hola Ana')).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/auth/login');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({ email: 'ana@uade.edu.ar', password: 'secreta' });
    expect(init.headers.Authorization).toBeUndefined();
    expect(localStorage.getItem('auth_token')).toBe('jwt.123');
    expect(JSON.parse(localStorage.getItem('auth_user')).id).toBe(5);
  });

  it('con credenciales inválidas muestra el mensaje del backend y no guarda nada', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ message: 'Email o contraseña incorrectos' }) });
    const user = userEvent.setup();
    renderLogin();

    await fillAndSubmit(user);

    expect(await screen.findByRole('alert')).toHaveTextContent('Email o contraseña incorrectos');
    expect(localStorage.getItem('auth_token')).toBeNull();
  });

  it('logout borra el token y el usuario', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'jwt.123', user: USER }) });
    const user = userEvent.setup();
    renderLogin();
    await fillAndSubmit(user);
    await screen.findByText('Hola Ana');

    await user.click(screen.getByRole('button', { name: 'Salir' }));

    expect(screen.getByText('Hola invitado')).toBeInTheDocument();
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(localStorage.getItem('auth_user')).toBeNull();
  });
});
