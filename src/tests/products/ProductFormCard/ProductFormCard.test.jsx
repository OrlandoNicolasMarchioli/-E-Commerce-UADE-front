import { render, screen, fireEvent } from '@testing-library/react';
import ProductFormCard from '../../../components/products/ProductFormCard/ProductFormCard';

const categories = [{ value: 'electronics', label: 'Electronics' }];

describe('ProductFormCard', () => {
  it('renders name input', () => {
    render(<ProductFormCard categories={categories} />);
    expect(screen.getByPlaceholderText('Ej. Auriculares inalámbricos')).toBeInTheDocument();
  });

  it('renders category select', () => {
    render(<ProductFormCard categories={categories} />);
    expect(screen.getByText('Electronics')).toBeInTheDocument();
  });

  it('populates fields with initialValues', () => {
    render(<ProductFormCard initialValues={{ name: 'Headphones' }} categories={categories} />);
    expect(screen.getByDisplayValue('Headphones')).toBeInTheDocument();
  });

  it('renders save and cancel buttons', () => {
    render(<ProductFormCard categories={categories} onCancel={vi.fn()} />);
    expect(screen.getByText('Guardar producto')).toBeInTheDocument();
    expect(screen.getByText('Cancelar')).toBeInTheDocument();
  });

  it('calls onCancel when cancel button is clicked', () => {
    const onCancel = vi.fn();
    render(<ProductFormCard categories={categories} onCancel={onCancel} />);
    fireEvent.click(screen.getByText('Cancelar'));
    expect(onCancel).toHaveBeenCalled();
  });
});
