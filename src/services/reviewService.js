import { http } from './api/client';
import { REVIEWS } from './api/endpoints';

// Llamadas reales a ReviewController (/api/products/{productId}/reviews).

const newestFirst = (a, b) => new Date(b.date) - new Date(a.date);

/** GET /api/products/{productId}/reviews → reseñas, de la más reciente a la más antigua. */
export async function getReviewsByProduct(productId) {
  const reviews = await http.get(REVIEWS.FOR_PRODUCT(productId), { auth: false });
  return [...reviews].sort(newestFirst);
}

/**
 * Reseñas listas para un ReviewCard. ReviewResponseDTO ya trae el nombre del
 * autor (userFirstName / userLastName); acá solo se adapta a los nombres que
 * espera el componente. Si falta el nombre, queda "Usuario".
 */
export async function getReviewsWithAuthors(productId) {
  const reviews = await getReviewsByProduct(productId);
  return reviews.map((review) => ({
    ...review,
    reviewDate: review.date,
    firstName: review.userFirstName ?? 'Usuario',
    lastName: review.userLastName ?? '',
  }));
}
