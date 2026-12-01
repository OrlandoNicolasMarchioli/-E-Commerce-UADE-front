import { createContext, useCallback, useContext, useState } from 'react';
import { loginRequest, registerRequest } from '../services/authService';
import { clearToken, setToken } from '../services/api/client';

const AuthContext = createContext(null);

// El JWT se guarda en 'auth_token' (lo maneja client.js, que lo manda en cada
// request). Acá guardamos además los datos del usuario para no perderlos al
// recargar la página. Nunca se guarda la contraseña.
const USER_KEY = 'auth_user';

const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) ?? null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);

  const logout = useCallback(() => {
    clearToken();
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  // Recibe el AuthResponseDTO del backend: { token, user }.
  const saveSession = useCallback((response) => {
    if (!response?.token || !response?.user?.id) {
      throw new Error('Respuesta de autenticación inválida');
    }
    setToken(response.token);
    localStorage.setItem(USER_KEY, JSON.stringify(response.user));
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
      user, isAuthenticated: Boolean(user), login, register, logout,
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
