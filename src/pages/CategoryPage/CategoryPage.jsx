import { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Breadcrumb from '../../components/navigation/Breadcrumb/Breadcrumb';
import CategoryHeroBanner from '../../components/navigation/CategoryHeroBanner/CategoryHeroBanner';
import CategoryStrip from '../../components/navigation/CategoryStrip/CategoryStrip';
import ProductGrid from '../../components/products/ProductGrid/ProductGrid';
import Button from '../../components/primitives/Button/Button';
import { useAsync } from '../../hooks/useAsync';
import { getCategories, getCategoryProductsWithDetails } from '../../services';

const loadCategories = () => getCategories();

/**
 * Productos de una categoría (GET /api/products/category/{id}), en orden
 * alfabético. Arriba se puede cambiar de categoría sin volver al Home.
 */
const CategoryPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const categoryId = Number(id);
  const categories = useAsync(loadCategories);
  const loadProducts = useCallback(() => getCategoryProductsWithDetails(id), [id]);
  const products = useAsync(loadProducts);

  // El nombre sale del listado de categorías (público y ya cacheado por el navegador).
  const category = categories.data?.find((c) => c.id === categoryId);

  if (categories.data && !category) {
    return (
      <div className="app-container app-section app-state">
        <h1>Categoría no encontrada</h1>
        <Button variant="secondary" onClick={() => navigate('/')}>Volver al inicio</Button>
      </div>
    );
  }

  return (
    <div className="app-container app-section">
      <Breadcrumb items={[
        { label: 'Inicio', href: '/' },
        { label: category?.name ?? 'Categoría' },
      ]} onNavigate={navigate} />
      <h1 className="app-section-title">Productos por categoría</h1>
      <div className="app-categories">
        <CategoryStrip categories={categories.data ?? []} activeId={categoryId}
          onSelect={(next) => navigate(next === null ? '/search' : `/category/${next}`)} />
      </div>
      <CategoryHeroBanner icon="🏷️" title={category?.name ?? 'Cargando…'}
        description="Productos y servicios de esta categoría, de la A a la Z"
        productCount={products.data?.length} />
      <ProductGrid
        products={products.data}
        loading={products.loading}
        error={products.error}
        onRetry={products.reload}
        emptyMessage="Todavía no hay productos en esta categoría."
      />
    </div>
  );
};

export default CategoryPage;
