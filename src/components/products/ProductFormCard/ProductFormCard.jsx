import { useState } from 'react';
import ImageUploadArea from '../ImageUploadArea/ImageUploadArea';
import '../../ui.css';

// Default blank form values; merged with initialValues to support both create and edit flows
const INITIAL = { name: '', category: '', price: '', stock: '', description: '' };

/** Form card for creating or editing a product; pre-fills fields from initialValues when editing. */
const ProductFormCard = ({ initialValues, categories = [], onSubmit, onCancel }) => {
  const [form, setForm] = useState({ ...INITIAL, ...initialValues });
  const [images, setImages] = useState([]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit?.({ ...form, images });
  };

  return (
    <form className="ui-card" onSubmit={handleSubmit} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="ui-form-group">
        <label className="ui-label">Nombre del producto</label>
        <input className="ui-input" type="text" placeholder="Ej. Auriculares inalámbricos" value={form.name} onChange={set('name')} required />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="ui-form-group">
          <label className="ui-label">Categoría</label>
          <select className="ui-select" value={form.category} onChange={set('category')} required>
            <option value="">Elegí una categoría</option>
            {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </div>
        <div className="ui-form-group">
          <label className="ui-label">Price ($)</label>
          <input className="ui-input" type="number" min="0" step="0.01" placeholder="0.00" value={form.price} onChange={set('price')} required />
        </div>
      </div>

      <div className="ui-form-group">
        <label className="ui-label">Stock</label>
        <input className="ui-input" type="number" min="0" placeholder="0" value={form.stock} onChange={set('stock')} required />
      </div>

      <div className="ui-form-group">
        <label className="ui-label">Descripción</label>
        <textarea className="ui-textarea" rows={3} placeholder="Describí el producto…" value={form.description} onChange={set('description')} />
      </div>

      <div className="ui-form-group">
        <label className="ui-label">Fotos</label>
        <ImageUploadArea
          images={images}
          onAdd={(img) => setImages((prev) => [...prev, img])}
          onRemove={(i) => setImages((prev) => prev.filter((_, idx) => idx !== i))}
        />
      </div>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
        {onCancel && <button type="button" className="ui-btn ui-btn--outline ui-btn--md" onClick={onCancel}>Cancelar</button>}
        <button type="submit" className="ui-btn ui-btn--primary ui-btn--md">Guardar producto</button>
      </div>
    </form>
  );
};

export default ProductFormCard;
