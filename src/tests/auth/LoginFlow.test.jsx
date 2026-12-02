import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import LoginPage from '../../pages/LoginPage/LoginPage';
import RegisterPage from '../../pages/RegisterPage/RegisterPage';
import { http } from '../../services/api/client';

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

// JWT de prueba con el "exp" que indiquemos (segundos desde 1970).
const fakeJwt = (exp) => {
  const encode = (obj) => btoa(JSON.stringify(obj)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256' })}.${encode({ sub: USER.email, exp })}.firma`;
};
const nowInSeconds = () => Math.floor(Date.now() / 1000);

const renderHome = () => render(
  <MemoryRouter initialEntries={['/']}>
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<LoginPage />} />
      </Routes>
    </AuthProvider>
  </MemoryRouter>,
);

describe('Vencimiento de la sesión', () => {
  it('si el token guardado ya venció, no restaura la sesión y el login lo avisa', async () => {
    localStorage.setItem('auth_user', JSON.stringify(USER));
    localStorage.setItem('auth_token', fakeJwt(nowInSeconds() - 60));
    renderLogin();
    expect(screen.getByText(/Tu sesión venció/)).toBeInTheDocument();
    expect(localStorage.getItem('auth_token')).toBeNull();
    expect(localStorage.getItem('auth_user')).toBeNull();
  });

  it('con un token vigente la sesión sigue abierta', () => {
    localStorage.setItem('auth_user', JSON.stringify(USER));
    localStorage.setItem('auth_token', fakeJwt(nowInSeconds() + 3600));
    renderHome();
    expect(screen.getByText('Hola Ana')).toBeInTheDocument();
  });

  it('cierra la sesión sola cuando llega la hora de vencimiento', async () => {
    localStorage.setItem('auth_user', JSON.stringify(USER));
    localStorage.setItem('auth_token', fakeJwt(nowInSeconds() + 1));
    renderHome();
    expect(screen.getByText('Hola Ana')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Hola invitado')).toBeInTheDocument(), { timeout: 3000 });
    expect(localStorage.getItem('auth_token')).toBeNull();
  });

  it('si el backend responde 401 a un pedido con token, cierra la sesión', async () => {
    localStorage.setItem('auth_user', JSON.stringify(USER));
    localStorage.setItem('auth_token', fakeJwt(nowInSeconds() + 3600));
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ message: 'Se requiere autenticación' }) });
    renderHome();
    expect(screen.getByText('Hola Ana')).toBeInTheDocument();

    await act(() => http.get('/cart', { params: { userId: 5 } }).catch(() => {}));

    expect(screen.getByText('Hola invitado')).toBeInTheDocument();
    expect(localStorage.getItem('auth_token')).toBeNull();
  });

  it('un 401 en el login (credenciales malas) no dispara el cierre de sesión', async () => {
    const listener = vi.fn();
    window.addEventListener('auth:session-expired', listener);
    fetchMock.mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ message: 'Credenciales inválidas' }) });
    const user = userEvent.setup();
    renderLogin();
    await fillAndSubmit(user);
    await screen.findByRole('alert');
    expect(listener).not.toHaveBeenCalled();
    window.removeEventListener('auth:session-expired', listener);
  });
});

describe('Registro con nombre de usuario', () => {
  const renderRegister = () => render(
    <MemoryRouter initialEntries={['/register']}>
      <AuthProvider>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<Home />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );

  const fill = async (user, username) => {
    await user.type(screen.getByLabelText('Nombre de usuario'), username);
    await user.type(screen.getByLabelText('Nombre'), 'Ana');
    await user.type(screen.getByLabelText('Apellido'), 'Gómez');
    await user.type(screen.getByLabelText('Email'), 'ana@uade.edu.ar');
    await user.type(screen.getByLabelText('Legajo'), '1234');
    await user.type(screen.getByLabelText('Contraseña'), 'secreta');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'secreta');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));
  };

  it('manda el nombre de usuario al backend junto con el resto de los datos', async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ token: 'jwt.1', user: { ...USER, username: 'ana.g' } }) });
    const user = userEvent.setup();
    renderRegister();
    await fill(user, 'ana.g');

    expect(await screen.findByText('Hola Ana')).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://localhost:8080/api/auth/register');
    expect(JSON.parse(init.body)).toEqual({
      username: 'ana.g', firstName: 'Ana', lastName: 'Gómez', email: 'ana@uade.edu.ar', regNumber: '1234', password: 'secreta',
    });
  });

  it('un nombre de usuario inválido no llega al backend', async () => {
    const user = userEvent.setup();
    renderRegister();
    await fill(user, 'a b');
    expect(screen.getByRole('alert')).toHaveTextContent('entre 3 y 30 caracteres');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('muestra el error del backend si el nombre de usuario ya existe', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 409, json: async () => ({ message: 'El nombre de usuario "ana.g" ya está en uso' }) });
    const user = userEvent.setup();
    renderRegister();
    await fill(user, 'ana.g');
    expect(await screen.findByRole('alert')).toHaveTextContent('ya está en uso');
  });
});
