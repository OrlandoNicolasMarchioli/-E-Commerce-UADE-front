import { render, screen, fireEvent } from '@testing-library/react';
import ViewToggle from '../../../components/primitives/ViewToggle/ViewToggle';

describe('ViewToggle', () => {
  it('renders grid and list buttons', () => {
    render(<ViewToggle />);
    expect(screen.getByLabelText('Vista en grilla')).toBeInTheDocument();
    expect(screen.getByLabelText('Vista en lista')).toBeInTheDocument();
  });

  it('marks grid as active by default', () => {
    render(<ViewToggle value="grid" />);
    const gridBtn = screen.getByLabelText('Vista en grilla');
    expect(gridBtn).toHaveClass('ui-view-btn--active');
  });

  it('calls onChange with view key when button is clicked', () => {
    const onChange = vi.fn();
    render(<ViewToggle value="grid" onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Vista en lista'));
    expect(onChange).toHaveBeenCalledWith('list');
  });
});
