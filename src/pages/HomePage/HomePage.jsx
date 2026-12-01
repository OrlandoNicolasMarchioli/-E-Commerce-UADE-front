import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import HeroBanner from '../../components/layout/HeroBanner/HeroBanner';
import CategoryStrip from '../../components/navigation/CategoryStrip/CategoryStrip';
import ProductGrid from '../../components/products/ProductGrid/ProductGrid';
import { useAsync } from '../../hooks/useAsync';
import { getCategories, getProductsWithDetails } from '../../services';

// Definidas fuera del componente para que useAsync reciba siempre la misma referencia.
const loadCategories = () => getCategories();
const loadProducts = () => getProductsWithDetails();

/**
 * Home: como pide la consigna, muestra los tipos de producto (categorías)
 * y el listado de productos ordenado alfabéticamente, todo desde la API.
 */
const HomePage = () => {
  const navigate = useNavigate();
  const productsRef = useRef(null);
  const categories = useAsync(loadCategories);
  const products = useAsync(loadProducts);

  return (
    <>
      <div className="app-container app-categories">
        {/* Elegir una categoría lleva a su página; en el Home no hay ninguna activa */}
        <CategoryStrip
          categories={categories.data ?? []}
          activeId={null}
          onSelect={(id) => navigate(id === null ? '/search' : `/category/${id}`)}
        />
      </div>

      <HeroBanner
        title="Todo lo que necesitás en un solo lugar"
        subtitle="Comprá y vendé productos y servicios dentro de la comunidad UADE."
        ctaLabel="Ver productos →"
        onCta={() => productsRef.current?.scrollIntoView?.({ behavior: 'smooth' })}
        imagePlaceholder="🎓 📚 ✏️"
      />

      <section ref={productsRef} className="app-section" aria-labelledby="products-title">
        <div className="app-container">
          <div className="app-section-header">
            <h2 id="products-title" className="app-section-title">Productos de la A a la Z</h2>
            <a
              className="app-section-link"
              href="/search"
              onClick={(e) => {
                e.preventDefault();
                navigate('/search');
              }}
            >
              Buscar →
            </a>
          </div>
          <ProductGrid
            products={products.data}
            loading={products.loading}
            error={products.error}
            onRetry={() => {
              products.reload();
              categories.reload();
            }}
            emptyMessage="Todavía no hay productos publicados."
          />
        </div>
      </section>
    </>
  );
};

export default HomePage;
