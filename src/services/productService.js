import { http, ApiError } from './api/client';
import { PRODUCTS } from './api/endpoints';
import { getReviewsByProduct, getReviewsWithAuthors } from './reviewService';

// Llamadas reales a ProductController y ProductImageController (/api/products).
// Las lecturas del catálogo son públicas: van sin token (auth: false) para que
// un token vencido no moleste a quien solo está mirando productos.
const PUBLIC = { auth: false };

// Los ids vienen de la URL: si no son números, ni preguntamos al backend
// (respondería 400) y devolvemos directamente "no encontrado".
const assertValidId = (id) => {
  if (!/^\d+$/.test(String(id))) throw new ApiError(404, `Producto ${id} no encontrado`);
};

// Orden alfabético como pide la consigna. El backend ya los manda ordenados
// (findAllByOrderByNameAsc); lo repetimos acá para listas filtradas o combinadas.
const byName = (a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });

/** GET /api/products → lista de ProductResponseDTO, en orden alfabético. */
export const getProducts = () => http.get(PRODUCTS.BASE, PUBLIC);

/** GET /api/products/{id} → ProductResponseDTO. Lanza ApiError 404 si no existe. */
export async function getProductById(id) {
  assertValidId(id);
  return http.get(PRODUCTS.BY_ID(id), PUBLIC);
}

/** GET /api/products/category/{categoryId} → productos de esa categoría. */
export const getProductsByCategory = (categoryId) =>
  http.get(PRODUCTS.BY_CATEGORY(categoryId), PUBLIC);

/** GET /api/products/{productId}/images → imágenes ordenadas por imageOrder. */
export const getProductImages = (productId) =>
  http.get(PRODUCTS.IMAGES(productId), PUBLIC);

// Promedio con un decimal, o null si no hay reseñas.
const averageOf = (reviews) => {
  if (!reviews.length) return null;
  const total = reviews.reduce((sum, r) => sum + r.rating, 0);
  return Math.round((total / reviews.length) * 10) / 10;
};

/**
 * Agrega a cada producto lo que muestra la ProductCard: imágenes, puntaje
 * promedio y cantidad de reseñas. Si fallan las imágenes o reseñas de un
 * producto, la card se muestra igual (sin foto o sin estrellas).
 */
async function withCardDetails(products) {
  const detailed = await Promise.all(products.map(async (product) => {
    const [images, reviews] = await Promise.all([
      getProductImages(product.id).catch(() => []),
      getReviewsByProduct(product.id).catch(() => []),
    ]);
    return {
      ...product,
      images,
      reviewCount: reviews.length,
      averageRating: averageOf(reviews),
    };
  }));
  return detailed.sort(byName);
}

/** Catálogo completo para el Home y la búsqueda, en orden alfabético. */
export async function getProductsWithDetails() {
  return withCardDetails(await getProducts());
}

/** Productos de una categoría listos para las cards, en orden alfabético. */
export async function getCategoryProductsWithDetails(categoryId) {
  return withCardDetails(await getProductsByCategory(categoryId));
}

/**
 * Todo lo que necesita la pantalla de detalle: producto, imágenes, reseñas
 * con autor y vendedor. Lanza ApiError 404 si el producto no existe.
 */
export async function getProductDetail(id) {
  const product = await getProductById(id);
  const [images, reviews] = await Promise.all([
    getProductImages(product.id).catch(() => []),
    getReviewsWithAuthors(product.id).catch(() => []),
  ]);
  // El nombre del vendedor viene en el mismo DTO del producto.
  const seller = product.publisherFirstName
    ? { id: product.publisherId, firstName: product.publisherFirstName, lastName: product.publisherLastName ?? '' }
    : null;
  return { product, images, reviews, seller };
}
