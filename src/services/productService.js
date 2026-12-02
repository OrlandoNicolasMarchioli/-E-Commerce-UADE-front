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

// ---------- Gestión de productos (requiere sesión) ----------
// Cualquier usuario logueado publica; editar y borrar solo puede el dueño
// (el backend responde 403 si no lo es).

/**
 * Arma el ProductRequestDTO que espera el backend a partir de los datos del
 * formulario. Los campos que no aplican al tipo van en null (un servicio no
 * tiene stock; un producto físico no tiene duración ni modalidad).
 */
export function toProductRequest(fields) {
  const isService = fields.type === 'SERVICE';
  const numberOrNull = (value) => (value === '' || value === null || value === undefined ? null : Number(value));
  return {
    name: fields.name?.trim(),
    description: fields.description?.trim() || null,
    price: Number(fields.price),
    type: fields.type,
    stock: isService ? null : numberOrNull(fields.stock),
    minutesDuration: isService ? numberOrNull(fields.minutesDuration) : null,
    attendanceType: isService ? fields.attendanceType || null : null,
    categoryId: Number(fields.categoryId ?? fields.category?.id),
  };
}

/** POST /api/products → crea el producto con el usuario logueado como vendedor. */
export const createProduct = (fields) => http.post(PRODUCTS.BASE, toProductRequest(fields));

/** PUT /api/products/{id} → reemplaza los datos del producto. */
export const updateProduct = (id, fields) => http.put(PRODUCTS.BY_ID(id), toProductRequest(fields));

/** Cambia solo el stock: el PUT necesita el producto completo, así que reenvía el resto igual. */
export const updateProductStock = (product, stock) => updateProduct(product.id, { ...product, stock });

/** DELETE /api/products/{id}. 409 si el producto ya tiene compras. */
export const deleteProduct = (id) => http.delete(PRODUCTS.BY_ID(id));

/** POST /api/products/{id}/images/upload (multipart) → sube una o más fotos. */
export function uploadProductImages(productId, files) {
  const form = new FormData();
  files.forEach((file) => form.append('files', file));
  return http.post(PRODUCTS.UPLOAD(productId), form);
}

/** DELETE /api/products/{productId}/images/{imageId}. */
export const deleteProductImage = (productId, imageId) =>
  http.delete(PRODUCTS.IMAGE(productId, imageId));

/** Productos publicados por un usuario, listos para mostrar (con imágenes), de la A a la Z. */
export async function getMyProducts(userId) {
  const products = await getProducts();
  return withCardDetails(products.filter((p) => p.publisherId === userId));
}
