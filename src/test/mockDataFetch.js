import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { vi } from 'vitest';

// Backend falso para los tests: responde las lecturas públicas de la API
// (productos, categorías, imágenes, reseñas, usuarios) con los mismos DTOs que
// el backend real, armados a partir de los JSON de /public/data/.
// También sirve /data/*.json tal cual, porque las páginas de admin todavía los leen.

const API = 'http://localhost:8080/api';

const read = (name) => JSON.parse(readFileSync(resolve(process.cwd(), 'public', 'data', `${name}.json`), 'utf-8'));

const ok = (body) => ({ ok: true, status: 200, json: async () => body });
const notFound = (message = 'No encontrado') => ({ ok: false, status: 404, json: async () => ({ message }) });

const byName = (a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });

// ProductResponseDTO: el back agrega el nombre del vendedor.
const productDto = (product, users) => {
  const publisher = users.find((u) => u.id === product.publisherId);
  return { ...product, publisherFirstName: publisher?.firstName ?? null, publisherLastName: publisher?.lastName ?? null };
};

// ReviewResponseDTO: el back agrega el nombre del autor.
const reviewDto = (review, users) => {
  const author = users.find((u) => u.id === review.userId);
  return { ...review, userFirstName: author?.firstName ?? null, userLastName: author?.lastName ?? null };
};

/** Responde un GET a la API como lo haría el backend. Exportado para tests puntuales. */
export function fakeCatalogApi(url) {
  const { pathname } = new URL(url);
  const path = pathname.replace(/^\/api/, '');
  const users = read('users');
  const products = read('products');
  let m;

  if (path === '/products') return ok(products.map((p) => productDto(p, users)).sort(byName));
  if ((m = path.match(/^\/products\/category\/(\d+)$/))) {
    return ok(products.filter((p) => p.category.id === Number(m[1])).map((p) => productDto(p, users)).sort(byName));
  }
  if ((m = path.match(/^\/products\/(\d+)\/images$/))) {
    return ok(read('images').filter((i) => i.productId === Number(m[1])).sort((a, b) => a.imageOrder - b.imageOrder));
  }
  if ((m = path.match(/^\/products\/(\d+)\/reviews$/))) {
    return ok(read('reviews').filter((r) => r.productId === Number(m[1])).map((r) => reviewDto(r, users)));
  }
  if ((m = path.match(/^\/products\/(\d+)$/))) {
    const product = products.find((p) => p.id === Number(m[1]));
    return product ? ok(productDto(product, users)) : notFound(`Producto no encontrado con id: ${m[1]}`);
  }
  if (path === '/category') return ok(read('category'));
  if ((m = path.match(/^\/category\/(\d+)$/))) {
    const category = read('category').find((c) => c.id === Number(m[1]));
    return category ? ok(category) : notFound();
  }
  if ((m = path.match(/^\/users\/(\d+)$/))) {
    const user = users.find((u) => u.id === Number(m[1]));
    return user ? ok(user) : notFound();
  }
  return notFound();
}

/**
 * Reemplaza fetch por el backend falso. Devuelve el mock para poder hacer
 * asserts o envolver su implementación (getMockImplementation) en un test.
 */
export function stubDataFetch() {
  const fetchMock = vi.fn(async (url) => {
    const text = String(url);
    if (text.startsWith(API)) return fakeCatalogApi(text);
    const file = resolve(process.cwd(), 'public', text.replace(/^\//, ''));
    if (!existsSync(file)) return notFound();
    return ok(JSON.parse(readFileSync(file, 'utf-8')));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
