import Modal from './Modal';

/** Danger confirmation modal for deleting a product by name; wraps the base Modal with a preset danger variant. */
const ConfirmDeleteModal = ({ productName, onConfirm, onCancel }) => (
  <Modal
    title="¿Eliminar producto?"
    variant="danger"
    confirmLabel="Eliminar"
    onConfirm={onConfirm}
    onCancel={onCancel}
  >
    <p>
      Vas a eliminar <strong>"{productName}"</strong>. Esta acción no se puede deshacer.
    </p>
  </Modal>
);

export default ConfirmDeleteModal;
