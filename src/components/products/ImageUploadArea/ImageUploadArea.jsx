import { useRef } from 'react';
import '../../ui.css';

/** Drag-and-drop or click-to-browse image upload area; converts selected files to data URL previews via FileReader. */
const ImageUploadArea = ({ images = [], onAdd, onRemove }) => {
  const inputRef = useRef(null);

  // Reads each file as a data URL so it can be previewed locally before upload
  const handleFiles = (files) => {
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => onAdd?.({ file, url: e.target.result });
      reader.readAsDataURL(file);
    });
  };

  const onDrop = (e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); };
  const onDragOver = (e) => e.preventDefault();

  return (
    <div>
      <div
        className="ui-image-upload"
        onClick={() => inputRef.current?.click()}
        onDrop={onDrop}
        onDragOver={onDragOver}
        role="button"
        tabIndex={0}
        aria-label="Subir fotos"
      >
        <div className="ui-image-upload-icon">📷</div>
        <div className="ui-image-upload-text">Hacé clic o arrastrá las fotos acá</div>
      </div>
      <input
        ref={inputRef}
        type="file"
        // Los mismos formatos que acepta el back (SVG no: puede llevar código).
        accept="image/jpeg,image/png,image/gif,image/webp"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => handleFiles(e.target.files)}
      />
      {images.length > 0 && (
        <div className="ui-image-list">
          {images.map((img, i) => (
            <div key={i} className="ui-image-item">
              <img src={img.url} alt={`Foto nueva ${i + 1}`} />
              <button className="ui-image-item-remove" onClick={() => onRemove?.(i)} aria-label="Quitar foto">×</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageUploadArea;
