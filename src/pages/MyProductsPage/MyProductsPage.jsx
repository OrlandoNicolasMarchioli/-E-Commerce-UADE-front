import { useCallback, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Button from '../../components/primitives/Button/Button';
import EmptyState from '../../components/cart/EmptyState/EmptyState';
import Modal from '../../components/overlays/Modal/Modal';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { deleteProduct, getMyProducts, updateProductStock } from '../../services';

const money = (value) => Number(value).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });

/**
 * Stock editable en la misma fila: el vendedor cambia el número y guarda.
 * Los servicios no tienen stock, así que muestran "Servicio".
 */
const StockCell = ({ product, onSave }) => {
  const [value, setValue] = useState(String(product.stock ?? 0));
  const [saving, setSaving] = useState(false);

  if (product.type === 'SERVICE') return <span>Servicio</span>;

  const changed = value !== String(product.stock ?? 0);
  const valid = /^\d+$/.test(value);

  const save = async () => {
    setSaving(true);
    try {
      await onSave(product, Number(value));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      <input className="ui-input" type="number" min="0" value={value} style={{ width: 80 }}
        aria-label={`Stock de ${product.name}`} onChange={(e) => setValue(e.target.value)} />
      {changed && (
        <Button size="sm" variant="secondary" disabled={!valid || saving} onClick={save}>
          {saving ? 'Guardando…' : 'Guardar'}
        </Button>
      )}
    </div>
  );
};

/**
 * "Mis publicaciones": los productos que publicó el usuario logueado.
 * Desde acá puede publicar uno nuevo, editarlo, cambiarle el stock o borrarlo.
 */
const MyProductsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const load = useCallback(() => getMyProducts(user.id), [user.id]);
  const { data: products, loading, error, reload } = useAsync(load);
  const [toDelete, setToDelete] = useState(null);
  const { state } = useLocation();
  // Al volver del formulario, avisamos que se guardó.
  const [message, setMessage] = useState(
    state?.saved ? { type: 'ok', text: `“${state.saved}” se guardó correctamente.` } : null,
  ); // { type: 'ok' | 'error', text }

  const saveStock = async (product, stock) => {
    try {
      await updateProductStock(product, stock);
      setMessage({ type: 'ok', text: `Stock de “${product.name}” actualizado a ${stock}.` });
      reload();
    } catch (e) {
      setMessage({ type: 'error', text: e.message });
    }
  };

  const confirmDelete = async () => {
    const product = toDelete;
    setToDelete(null);
    try {
      await deleteProduct(product.id);
      setMessage({ type: 'ok', text: `“${product.name}” se eliminó.` });
      reload();
    } catch (e) {
      // Ej. 409: el producto ya tiene compras y no se puede borrar.
      setMessage({ type: 'error', text: e.message });
    }
  };

  return (
    <div className="app-container app-section">
      <div className="app-section-header">
        <h1 className="app-section-title">Mis publicaciones</h1>
        <Button onClick={() => navigate('/my-products/new')}>+ Publicar producto</Button>
      </div>

      {message && (
        <p role={message.type === 'error' ? 'alert' : 'status'}
          className={message.type === 'error' ? 'ui-auth-error' : 'p2-ok-note'}>
          {message.text}
        </p>
      )}

      {loading && <p role="status" className="app-state">Cargando tus productos…</p>}
      {error && (
        <div role="alert" className="app-state">
          <p>No pudimos cargar tus productos.</p>
          <Button variant="secondary" size="sm" onClick={reload}>Reintentar</Button>
        </div>
      )}

      {!loading && !error && !products?.length && (
        <EmptyState title="Todavía no publicaste productos"
          description="Publicá tu primer producto o servicio para venderlo en la comunidad UADE"
          action={{ label: 'Publicar producto', onClick: () => navigate('/my-products/new') }} />
      )}

      {!loading && !error && products?.length > 0 && (
        <div className="ui-table-wrap">
        <table className="ui-table">
          <thead>
            <tr>
              <th aria-label="Foto" />
              <th>Producto</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Stock</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>
                  <div className="ui-tr-thumb">
                    {product.images[0]
                      ? <img src={product.images[0].url} alt={product.name} />
                      : <span aria-hidden="true">📦</span>}
                  </div>
                </td>
                <td>
                  <a href={`/products/${product.id}`} onClick={(e) => {
                    e.preventDefault();
                    navigate(`/products/${product.id}`);
                  }}>{product.name}</a>
                </td>
                <td>{product.category?.name}</td>
                <td>{money(product.price)}</td>
                <td><StockCell key={product.stock} product={product} onSave={saveStock} /></td>
                <td>
                  <div className="ui-tr-actions">
                    <button type="button" className="ui-btn ui-btn--ghost ui-btn--sm"
                      aria-label={`Editar ${product.name}`}
                      onClick={() => navigate(`/my-products/${product.id}/edit`)}>Editar</button>
                    <button type="button" className="ui-btn ui-btn--danger ui-btn--sm"
                      aria-label={`Eliminar ${product.name}`}
                      onClick={() => setToDelete(product)}>Eliminar</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}

      {toDelete && (
        <Modal title="¿Eliminar producto?" variant="danger" confirmLabel="Eliminar"
          onConfirm={confirmDelete} onCancel={() => setToDelete(null)}>
          <p>Vas a eliminar <strong>“{toDelete.name}”</strong> junto con sus fotos y reseñas. No se puede deshacer.</p>
        </Modal>
      )}
    </div>
  );
};

export default MyProductsPage;
