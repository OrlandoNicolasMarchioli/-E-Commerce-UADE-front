import { render, screen, fireEvent } from '@testing-library/react';
import BuyPanel from '../../../components/products/BuyPanel/BuyPanel';

const product = { id: 1, price: 99.99, stock: 5, type: 'PHYSICAL' };

describe('BuyPanel', () => {
  it('renders add to cart button', () => {
    render(<BuyPanel product={product} />);
    expect(screen.getByText('Agregar al carrito')).toBeInTheDocument();
  });

  it('renders buy now button', () => {
    render(<BuyPanel product={product} />);
    expect(screen.getByText('Comprar ahora')).toBeInTheDocument();
  });

  it('calls onAddToCart when button clicked', () => {
    const onAddToCart = vi.fn();
    render(<BuyPanel product={product} onAddToCart={onAddToCart} />);
    fireEvent.click(screen.getByText('Agregar al carrito'));
    expect(onAddToCart).toHaveBeenCalledWith(1);
  });

  it('shows out of stock text when stock is 0', () => {
    render(<BuyPanel product={{ ...product, stock: 0 }} />);
    expect(screen.getByText(/Sin stock/)).toBeInTheDocument();
  });

  it('disables buttons when out of stock', () => {
    render(<BuyPanel product={{ ...product, stock: 0 }} />);
    const buttons = screen.getAllByRole('button');
    buttons.forEach((btn) => expect(btn).toBeDisabled());
  });

  it('un servicio no muestra cantidad de stock', () => {
    render(<BuyPanel product={{ id: 2, price: 100, stock: null, type: 'SERVICE' }} />);
    expect(screen.getByText('✓ Disponible')).toBeInTheDocument();
    expect(screen.queryByText(/null/)).not.toBeInTheDocument();
  });
});
