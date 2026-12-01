import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import CategoryStrip from '../../components/navigation/CategoryStrip/CategoryStrip';
import SearchInput from '../../components/primitives/SearchInput/SearchInput';
import ProductGrid from '../../components/products/ProductGrid/ProductGrid';
import { useAsync } from '../../hooks/useAsync';
import { getCategories, getProductsWithDetails } from '../../services';

const loadCategories = () => getCategories();
const loadProducts = () => getProductsWithDetails();

// Minúsculas y sin tildes, para que "libreria" encuentre "Librería".
const normalize = (text = '') =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const matches = (product, query) => {
  if (!query) return true;
  const haystack = normalize(`${product.name} ${product.description ?? ''} ${product.category?.name ?? ''}`);
  return normalize(query).split(/\s+/).every((word) => haystack.includes(word));
};

// Campo de búsqueda que arranca con el texto actual de la URL.
const SearchBox = ({ initial, onSearch }) => {
  const [text, setText] = useState(initial);
  return <SearchInput value={text} onChange={setText} onSearch={(value) => onSearch(value.trim())}
    placeholder="Buscar por nombre, descripción o categoría…" />;
};

/**
 * Búsqueda: trae el catálogo de la API y lo filtra en el front por texto
 * (nombre, descripción o categoría) y por categoría. El filtro vive en la URL
 * (/search?q=notebook&category=1), así el buscador de la navbar llega directo
 * y el resultado se puede compartir o recargar.
 */
const SearchPage = () => {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const categoryId = params.get('category') ? Number(params.get('category')) : null;

  const categories = useAsync(loadCategories);
  const products = useAsync(loadProducts);

  const results = useMemo(
    () => products.data?.filter((p) =>
      matches(p, query) && (categoryId === null || p.category?.id === categoryId)),
    [products.data, query, categoryId],
  );

  // Actualiza un parámetro de la URL sin perder el otro.
  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value === null || value === '') next.delete(key);
    else next.set(key, value);
    setParams(next);
  };

  return (
    <div className="app-container app-section">
      <h1 className="app-section-title">Búsqueda de productos</h1>
      {/* key: si cambia la búsqueda desde la navbar, el campo se reinicia con el texto nuevo */}
      <SearchBox key={query} initial={query} onSearch={(text) => setParam('q', text)} />
      <div className="app-categories">
        <CategoryStrip categories={categories.data ?? []} activeId={categoryId}
          onSelect={(id) => setParam('category', id)} />
      </div>
      {results && (
        <p role="status" aria-live="polite">
          {results.length === 1 ? '1 producto' : `${results.length} productos`}
          {query && <> para “{query}”</>}
        </p>
      )}
      <ProductGrid
        products={results}
        loading={products.loading}
        error={products.error}
        onRetry={products.reload}
        emptyMessage="No encontramos productos con esos filtros."
      />
    </div>
  );
};

export default SearchPage;
