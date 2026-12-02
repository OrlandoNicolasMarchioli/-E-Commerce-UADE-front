import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Button from '../../components/primitives/Button/Button';
import ImageUploadArea from '../../components/products/ImageUploadArea/ImageUploadArea';
import { useAuth } from '../../context/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import {
  createProduct,
  deleteProductImage,
  getCategories,
  getProductById,
  getProductImages,
  updateProduct,
  uploadProductImages,
} from '../../services';

const EMPTY = {
  name: '', description: '', type: 'PHYSICAL', price: '', stock: '',
  minutesDuration: '', attendanceType: 'VIRTUAL', categoryId: '',
};

// Carga lo necesario para el formulario: categorías siempre; en edición,
// además el producto y sus fotos actuales.
const loadForm = async (id) => {
  const categories = await getCategories();
  if (!id) return { categories, product: null, images: [] };
  const [product, images] = await Promise.all([getProductById(id), getProductImages(id)]);
  return { categories, product, images };
};

// Convierte el ProductResponseDTO a los valores del formulario.
const toForm = (product) => ({
  name: product.name ?? '',
  description: product.description ?? '',
  type: product.type ?? 'PHYSICAL',
  price: String(product.price ?? ''),
  stock: product.stock === null || product.stock === undefined ? '' : String(product.stock),
  minutesDuration: product.minutesDuration ? String(product.minutesDuration) : '',
  attendanceType: product.attendanceType ?? 'VIRTUAL',
  categoryId: String(product.category?.id ?? ''),
});

// Validaciones del lado del front (el backend vuelve a validar lo importante).
const validate = (form) => {
  if (!form.name.trim()) return 'El nombre es obligatorio.';
  if (!form.categoryId) return 'Elegí una categoría.';
  if (form.price === '' || Number(form.price) < 0) return 'El precio tiene que ser 0 o más.';
  if (form.type === 'PHYSICAL' && (form.stock === '' || !/^\d+$/.test(form.stock))) {
    return 'El stock tiene que ser un número entero, 0 o más.';
  }
  if (form.type === 'SERVICE' && form.minutesDuration !== '' && !/^\d+$/.test(form.minutesDuration)) {
    return 'La duración tiene que ser un número de minutos.';
  }
  return null;
};

/** El formulario en sí. Se monta cuando ya están cargados los datos. */
const ProductForm = ({ productId, categories, product, initialImages }) => {
  const navigate = useNavigate();
  const [form, setForm] = useState(product ? toForm(product) : EMPTY);
  const [currentImages, setCurrentImages] = useState(initialImages); // ya guardadas en el back
  const [removedImageIds, setRemovedImageIds] = useState([]);
  const [newImages, setNewImages] = useState([]); // { file, url } elegidas ahora
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  // Si el alta salió bien pero falló la subida de fotos, el producto ya existe:
  // el próximo "Publicar" lo edita en vez de crear otro repetido.
  const [createdId, setCreatedId] = useState(null);
  const editingId = productId ?? createdId;

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  const isService = form.type === 'SERVICE';

  const removeCurrentImage = (image) => {
    setCurrentImages((list) => list.filter((i) => i.id !== image.id));
    setRemovedImageIds((ids) => [...ids, image.id]);
  };

  const submit = async (e) => {
    e.preventDefault();
    const problem = validate(form);
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setSaving(true);
    try {
      // 1. Datos del producto (alta o edición).
      const saved = editingId ? await updateProduct(editingId, form) : await createProduct(form);
      if (!editingId) setCreatedId(saved.id);
      // 2. Fotos: borrar las que sacó y subir las nuevas.
      await Promise.all(removedImageIds.map((imageId) => deleteProductImage(saved.id, imageId)));
      setRemovedImageIds([]);
      if (newImages.length) await uploadProductImages(saved.id, newImages.map((img) => img.file));
      navigate('/my-products', { state: { saved: saved.name } });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form className="p2-product-form" onSubmit={submit} noValidate>
      {error && <p role="alert" className="ui-auth-error">{error}</p>}

      <div className="ui-form-group">
        <label className="ui-label" htmlFor="pf-name">Nombre</label>
        <input id="pf-name" className="ui-input" value={form.name} onChange={set('name')}
          placeholder="Ej. Calculadora científica" maxLength={255} />
      </div>

      <div className="ui-form-group">
        <label className="ui-label" htmlFor="pf-description">Descripción</label>
        <textarea id="pf-description" className="ui-textarea" rows={4} value={form.description}
          onChange={set('description')} placeholder="Contá qué vendés, estado, detalles…" maxLength={255} />
      </div>

      <div className="p2-row">
        <div className="ui-form-group">
          <label className="ui-label" htmlFor="pf-type">Tipo</label>
          <select id="pf-type" className="ui-select" value={form.type} onChange={set('type')}>
            <option value="PHYSICAL">Producto físico</option>
            <option value="SERVICE">Servicio</option>
          </select>
        </div>
        <div className="ui-form-group">
          <label className="ui-label" htmlFor="pf-category">Categoría</label>
          <select id="pf-category" className="ui-select" value={form.categoryId} onChange={set('categoryId')}>
            <option value="">Elegí una categoría</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <div className="p2-row">
        <div className="ui-form-group">
          <label className="ui-label" htmlFor="pf-price">Precio ($)</label>
          <input id="pf-price" className="ui-input" type="number" min="0" step="0.01"
            value={form.price} onChange={set('price')} />
        </div>
        {isService ? (
          <>
            <div className="ui-form-group">
              <label className="ui-label" htmlFor="pf-duration">Duración (minutos)</label>
              <input id="pf-duration" className="ui-input" type="number" min="1"
                value={form.minutesDuration} onChange={set('minutesDuration')} />
            </div>
            <div className="ui-form-group">
              <label className="ui-label" htmlFor="pf-attendance">Modalidad</label>
              <select id="pf-attendance" className="ui-select" value={form.attendanceType}
                onChange={set('attendanceType')}>
                <option value="VIRTUAL">Virtual</option>
                <option value="PRESENCIAL">Presencial</option>
              </select>
            </div>
          </>
        ) : (
          <div className="ui-form-group">
            <label className="ui-label" htmlFor="pf-stock">Stock</label>
            <input id="pf-stock" className="ui-input" type="number" min="0" step="1"
              value={form.stock} onChange={set('stock')} />
          </div>
        )}
      </div>

      <div className="ui-form-group">
        <span className="ui-label">Fotos</span>
        {currentImages.length > 0 && (
          <div className="p2-image-grid">
            {currentImages.map((image) => (
              <figure key={image.id}>
                <img src={image.url} alt={`Foto ${image.imageOrder} de ${form.name}`} />
                <button type="button" className="ui-btn ui-btn--danger ui-btn--sm"
                  aria-label={`Quitar foto ${image.imageOrder}`} onClick={() => removeCurrentImage(image)}>×</button>
              </figure>
            ))}
          </div>
        )}
        <ImageUploadArea
          images={newImages}
          onAdd={(img) => setNewImages((list) => [...list, img])}
          onRemove={(index) => setNewImages((list) => list.filter((_, i) => i !== index))}
        />
        <small>Podés subir una o más fotos (JPG, PNG, GIF o WebP, hasta 5 MB cada una).</small>
      </div>

      <div className="p2-actions">
        <Button type="submit" loading={saving}>{editingId ? 'Guardar cambios' : 'Publicar producto'}</Button>
        <Button variant="ghost" onClick={() => navigate('/my-products')}>Cancelar</Button>
      </div>
    </form>
  );
};

/**
 * Alta y edición de productos (/my-products/new y /my-products/:id/edit).
 * Solo quien publicó el producto (o un ADMIN) puede editarlo.
 */
const ProductFormPage = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const load = useCallback(() => loadForm(id), [id]);
  const { data, loading, error, reload } = useAsync(load);

  const title = id ? 'Editar producto' : 'Publicar producto';

  let content;
  if (loading) {
    content = <p role="status" className="app-state">Cargando…</p>;
  } else if (error) {
    content = (
      <div role="alert" className="app-state">
        <p>{error.status === 404 ? 'El producto no existe.' : 'No pudimos cargar el formulario.'}</p>
        {error.status !== 404 && <Button variant="secondary" size="sm" onClick={reload}>Reintentar</Button>}
      </div>
    );
  } else if (data.product && data.product.publisherId !== user?.id && user?.role !== 'ADMIN') {
    content = (
      <div role="alert" className="app-state">
        <p>Solo quien publicó este producto puede editarlo.</p>
        <Button variant="secondary" size="sm" onClick={() => navigate('/my-products')}>Ir a mis publicaciones</Button>
      </div>
    );
  } else {
    content = (
      <ProductForm key={id ?? 'new'} productId={id ? Number(id) : null}
        categories={data.categories} product={data.product} initialImages={data.images} />
    );
  }

  return (
    <div className="app-container app-section">
      <h1 className="app-section-title">{title}</h1>
      {content}
    </div>
  );
};

export default ProductFormPage;
