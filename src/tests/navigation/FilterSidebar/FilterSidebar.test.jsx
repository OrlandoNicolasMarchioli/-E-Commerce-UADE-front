import { render, screen, fireEvent } from '@testing-library/react';
import FilterSidebar from '../../../components/navigation/FilterSidebar/FilterSidebar';

describe('FilterSidebar', () => {
  it('renders filter section headings', () => {
    render(<FilterSidebar />);
    expect(screen.getByText('Tipo')).toBeInTheDocument();
    expect(screen.getByText('Stock')).toBeInTheDocument();
    expect(screen.getByText('Precio')).toBeInTheDocument();
  });

  it('renders type checkboxes', () => {
    render(<FilterSidebar />);
    expect(screen.getByLabelText('Físico')).toBeInTheDocument();
    expect(screen.getByLabelText('Servicio')).toBeInTheDocument();
  });

  it('calls onChange when a checkbox is toggled', () => {
    const onChange = vi.fn();
    render(<FilterSidebar onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Físico'));
    expect(onChange).toHaveBeenCalled();
  });

  it('renders Apply button', () => {
    render(<FilterSidebar />);
    expect(screen.getByText('Aplicar')).toBeInTheDocument();
  });
});
