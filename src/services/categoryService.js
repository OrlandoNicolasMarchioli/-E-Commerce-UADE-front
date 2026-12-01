import { http } from './api/client';
import { CATEGORIES } from './api/endpoints';

// Llamadas reales a CategoryController (/api/category). Las lecturas son públicas.

/** GET /api/category → lista de CategoryResponseDTO. */
export const getCategories = () => http.get(CATEGORIES.BASE, { auth: false });

/** GET /api/category/{id} → CategoryResponseDTO. Lanza ApiError 404 si no existe. */
export const getCategoryById = (id) => http.get(CATEGORIES.BY_ID(id), { auth: false });
