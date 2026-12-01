import { useNavigate } from 'react-router-dom';
import ProductCard from '../ProductCard/ProductCard';
import Button from '../../primitives/Button/Button';

/**
 * Grilla de productos con sus estados: cargando, error (con reintentar),
 * vacío y listado. La usan el Home, la búsqueda y la página de categoría.
 * Al hacer click en una card navega al detalle del producto.
 */
const ProductGrid = ({ products, loading, error, onRetry, emptyMessage = 'No hay productos para mostrar.' }) => {
  const navigate = useNavigate();

  if (loading) {
    return <p role="status" className="app-state">Cargando productos…</p>;
  }
  if (error) {
    return (
      <div role="alert" className="app-state">
        <p>No pudimos cargar los productos.</p>
        {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Reintentar</Button>}
      </div>
    );
  }
  if (!products?.length) {
    return <p className="app-state">{emptyMessage}</p>;
  }
  return (
    <div className="app-product-grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} onClick={(id) => navigate(`/products/${id}`)} />
      ))}
    </div>
  );
};

export default ProductGrid;
