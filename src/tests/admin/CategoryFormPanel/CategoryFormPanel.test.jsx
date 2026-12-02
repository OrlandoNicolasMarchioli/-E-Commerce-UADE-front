import { render, screen, fireEvent } from '@testing-library/react';
import CategoryFormPanel from '../../../components/admin/CategoryFormPanel/CategoryFormPanel';

describe('CategoryFormPanel', () => {
  it('renders name input', () => {
    render(<CategoryFormPanel />);
    expect(screen.getByPlaceholderText('Ej. Electrónica')).toBeInTheDocument();
  });

  it('populates fields with initialValues', () => {
    render(<CategoryFormPanel initialValues={{ name: 'Electronics', icon: '💻' }} />);
    expect(screen.getByDisplayValue('Electronics')).toBeInTheDocument();
  });

  it('calls onSubmit with form data', () => {
    const onSubmit = vi.fn();
    render(<CategoryFormPanel onSubmit={onSubmit} />);
    fireEvent.change(screen.getByPlaceholderText('Ej. Electrónica'), { target: { value: 'Books' } });
    fireEvent.click(screen.getByText('Guardar categoría'));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Books' }));
  });

  it('calls onCancel when cancel button is clicked', () => {
    const onCancel = vi.fn();
    render(<CategoryFormPanel onCancel={onCancel} />);
    fireEvent.click(screen.getByText('Cancelar'));
    expect(onCancel).toHaveBeenCalled();
  });
});
