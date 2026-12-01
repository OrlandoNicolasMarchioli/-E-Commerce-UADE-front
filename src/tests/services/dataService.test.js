import { beforeEach, describe, expect, it } from 'vitest';
import {
  ApiError,
  getCategories,
  getCategoryById,
  getCategoryProductsWithDetails,
  getProductById,
  getProductDetail,
  getProductImages,
  getProducts,
  getProductsByCategory,
  getProductsWithDetails,
  getReviewsByProduct,
  getReviewsWithAuthors,
  getUserById,
} from '../../services';
import { stubDataFetch } from '../../test/mockDataFetch';

// Los servicios llaman a la API real (http://localhost:8080/api). En los tests
// responde el backend falso de stubDataFetch, armado con los JSON de /public/data.

const API = 'http://localhost:8080/api';
let fetchMock;
const lastCall = () => fetchMock.mock.calls.at(-1);

beforeEach(() => {
  localStorage.clear();
  fetchMock = stubDataFetch();
});

describe('productService', () => {
  it('getProducts pide GET /api/products sin token', async () => {
    localStorage.setItem('auth_token', 'jwt.viejo');
    const products = await getProducts();
    expect(products.length).toBeGreaterThan(0);
    const [url, init] = lastCall();
    expect(url).toBe(`${API}/products`);
    expect(init.method).toBe('GET');
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('getProductById acepta id numérico o string (viene de la URL)', async () => {
    expect((await getProductById(1)).id).toBe(1);
    expect((await getProductById('1')).id).toBe(1);
    expect(lastCall()[0]).toBe(`${API}/products/1`);
  });

  it('getProductById lanza ApiError 404 si no existe', async () => {
    await expect(getProductById(9999)).rejects.toMatchObject({ name: 'ApiError', status: 404 });
  });

  it('getProductById con un id no numérico lanza 404 sin llamar al backend', async () => {
    await expect(getProductById('abc')).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('getProductsByCategory pide GET /api/products/category/{id}', async () => {
    const products = await getProductsByCategory(1);
    expect(lastCall()[0]).toBe(`${API}/products/category/1`);
    expect(products.every((p) => p.category.id === 1)).toBe(true);
  });

  it('getProductImages pide GET /api/products/{id}/images', async () => {
    const images = await getProductImages(1);
    expect(lastCall()[0]).toBe(`${API}/products/1/images`);
    expect(images.map((i) => i.imageOrder)).toEqual([...images.map((i) => i.imageOrder)].sort((a, b) => a - b));
  });
});

describe('vistas para las cards', () => {
  it('getProductsWithDetails agrega imágenes, puntaje promedio y cantidad de reseñas', async () => {
    const products = await getProductsWithDetails();
    const notebook = products.find((p) => p.id === 1);
    expect(notebook.images.length).toBeGreaterThan(0);
    expect(notebook.reviewCount).toBeGreaterThan(0);
    expect(notebook.averageRating).toBeGreaterThanOrEqual(1);
    expect(notebook.averageRating).toBeLessThanOrEqual(5);
  });

  it('devuelve los productos en orden alfabético', async () => {
    const names = (await getProductsWithDetails()).map((p) => p.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' })));
  });

  it('si fallan las imágenes o reseñas de un producto, la card sale igual', async () => {
    const real = fetchMock.getMockImplementation();
    fetchMock.mockImplementation(async (url) => (/\/(images|reviews)$/.test(String(url))
      ? { ok: false, status: 500, json: async () => ({}) }
      : real(url)));
    const products = await getProductsWithDetails();
    expect(products.length).toBeGreaterThan(0);
    expect(products.every((p) => p.images.length === 0 && p.averageRating === null && p.reviewCount === 0)).toBe(true);
  });

  it('getCategoryProductsWithDetails solo trae productos de esa categoría', async () => {
    const products = await getCategoryProductsWithDetails(2);
    expect(products.length).toBeGreaterThan(0);
    expect(products.every((p) => p.category.id === 2 && Array.isArray(p.images))).toBe(true);
  });
});

describe('detalle de producto', () => {
  it('getProductDetail junta producto, imágenes, reseñas con autor y vendedor', async () => {
    const { product, images, reviews, seller } = await getProductDetail(1);
    expect(product.id).toBe(1);
    expect(images.length).toBeGreaterThan(0);
    expect(reviews.length).toBeGreaterThan(0);
    expect(reviews[0]).toHaveProperty('firstName');
    expect(reviews[0]).toHaveProperty('reviewDate');
    expect(seller).toMatchObject({ id: product.publisherId, firstName: product.publisherFirstName });
  });

  it('sin nombre de vendedor en el DTO, seller es null', async () => {
    const real = fetchMock.getMockImplementation();
    fetchMock.mockImplementation(async (url) => {
      const response = await real(url);
      if (!String(url).endsWith('/products/1')) return response;
      const body = await response.json();
      return { ok: true, status: 200, json: async () => ({ ...body, publisherFirstName: null }) };
    });
    expect((await getProductDetail(1)).seller).toBeNull();
  });

  it('getProductDetail lanza 404 si el producto no existe', async () => {
    await expect(getProductDetail(9999)).rejects.toMatchObject({ status: 404 });
  });
});

describe('reviewService', () => {
  it('getReviewsByProduct ordena de la más reciente a la más antigua', async () => {
    const reviews = await getReviewsByProduct(1);
    expect(lastCall()[0]).toBe(`${API}/products/1/reviews`);
    const dates = reviews.map((r) => new Date(r.date).getTime());
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });

  it('getReviewsWithAuthors usa el nombre del DTO, o "Usuario" si no viene', async () => {
    const real = fetchMock.getMockImplementation();
    fetchMock.mockImplementation(async (url) => {
      const response = await real(url);
      const body = await response.json();
      return { ok: true, status: 200, json: async () => body.map((r, i) => (i === 0 ? { ...r, userFirstName: null } : r)) };
    });
    const reviews = await getReviewsWithAuthors(1);
    expect(reviews.some((r) => r.firstName === 'Usuario')).toBe(true);
    expect(reviews.some((r) => r.firstName !== 'Usuario')).toBe(true);
  });
});

describe('categoryService y userService', () => {
  it('getCategories y getCategoryById', async () => {
    expect((await getCategories()).length).toBeGreaterThan(0);
    expect(lastCall()[0]).toBe(`${API}/category`);
    expect((await getCategoryById(1)).name).toBe('Tecnología');
    await expect(getCategoryById(999)).rejects.toMatchObject({ status: 404 });
  });

  it('getUserById manda el token (el endpoint requiere sesión)', async () => {
    localStorage.setItem('auth_token', 'jwt.valido');
    await getUserById(1);
    const [url, init] = lastCall();
    expect(url).toBe(`${API}/users/1`);
    expect(init.headers.Authorization).toBe('Bearer jwt.valido');
  });
});
