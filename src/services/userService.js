import { http } from './api/client';
import { USERS } from './api/endpoints';

// Llamadas reales a UserController (/api/users). Requieren JWT.

/** GET /api/users → lista de UserResponseDTO (solo ADMIN en el back). */
export const getUsers = () => http.get(USERS.BASE);

/** GET /api/users/{id} → UserResponseDTO. Lanza ApiError 404 si no existe. */
export const getUserById = (id) => http.get(USERS.BY_ID(id));
