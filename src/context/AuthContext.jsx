import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { loginRequest, registerRequest } from '../services/authService';
import {
  SESSION_EXPIRED_EVENT,
  clearToken,
  getToken,
  getTokenExpiration,
  setToken,
} from '../services/api/client';

const AuthContext = createContext(null);

// El JWT se guarda en 'auth_token' (lo maneja client.js, que lo manda en cada
// request). Acá guardamos además los datos del usuario para no perderlos al
// recargar la página. Nunca se guarda la contraseña.
const USER_KEY = 'auth_user';

const isExpired = (token) => {
  const expiration = token ? getTokenExpiration(token) : null;
  return expiration !== null && expiration <= Date.now();
};

// Al cargar la página: si el token ya venció, la sesión no se restaura.
const readUser = () => {
  try {
    if (isExpired(getToken())) return null;
    return JSON.parse(localStorage.getItem(USER_KEY)) ?? null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);
  // true cuando la sesión se cerró sola porque venció el token: el login lo avisa.
  const [sessionExpired, setSessionExpired] = useState(() => isExpired(getToken()));

  const clearSession = useCallback(() => {
    clearToken();
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  const logout = useCallback(() => {
    setSessionExpired(false);
    clearSession();
  }, [clearSession]);

  const expireSession = useCallback(() => {
    setSessionExpired(true);
    clearSession();
  }, [clearSession]);

  // Si al abrir la página el token ya estaba vencido, borramos los datos viejos
  // (el usuario ya arrancó en null, así que no hace falta tocar el estado).
  useEffect(() => {
    if (isExpired(getToken())) {
      clearToken();
      localStorage.removeItem(USER_KEY);
    }
  }, []);

  // Si el token vence mientras la página está abierta, cerramos la sesión en
  // ese momento (sin esperar a que falle un pedido al backend).
  useEffect(() => {
    if (!user) return undefined;
    const expiration = getTokenExpiration(getToken() ?? '');
    if (expiration === null) return undefined;
    const timer = setTimeout(expireSession, Math.max(0, expiration - Date.now()));
    return () => clearTimeout(timer);
  }, [user, expireSession]);

  // Si el backend rechaza el token (401), client.js dispara este evento.
  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, expireSession);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, expireSession);
  }, [expireSession]);

  // Recibe el AuthResponseDTO del backend: { token, user }.
  const saveSession = useCallback((response) => {
    if (!response?.token || !response?.user?.id) {
      throw new Error('Respuesta de autenticación inválida');
    }
    setToken(response.token);
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
    setSessionExpired(false);
    setUser(response.user);
  }, []);

  const login = useCallback(async (email, password) => {
    saveSession(await loginRequest(email, password));
  }, [saveSession]);

  const register = useCallback(async (fields) => {
    saveSession(await registerRequest(fields));
  }, [saveSession]);

  return (
    <AuthContext.Provider value={{
      user, isAuthenticated: Boolean(user), sessionExpired, login, register, logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth requiere AuthProvider');
  return context;
}
