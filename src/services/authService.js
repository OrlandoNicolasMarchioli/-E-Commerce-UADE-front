import { http } from './api/client';
import { AUTH } from './api/endpoints';

// Llamadas reales a AuthenticationController (/api/auth).
// Las dos devuelven AuthResponseDTO: { token, user: UserResponseDTO }.
// auth: false porque todavía no hay token que mandar.

// POST /api/auth/login  body { email, password }
export const loginRequest = (email, password) =>
  http.post(AUTH.LOGIN, { email, password }, { auth: false });

// POST /api/auth/register  body { firstName, lastName, email, password, regNumber }
export const registerRequest = ({ firstName, lastName, email, password, regNumber }) =>
  http.post(
    AUTH.REGISTER,
    { firstName, lastName, email, password, regNumber },
    { auth: false },
  );
