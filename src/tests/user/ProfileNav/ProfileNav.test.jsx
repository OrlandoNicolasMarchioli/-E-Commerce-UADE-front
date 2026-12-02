import { render, screen, fireEvent } from '@testing-library/react';
import ProfileNav from '../../../components/user/ProfileNav/ProfileNav';

const items = [
  { id: 'orders', label: '📦 Mis compras' },
  { id: 'profile', label: '✏️ Editar perfil' },
  { id: 'logout', label: '🚪 Cerrar sesión', danger: true },
];

describe('ProfileNav', () => {
  it('renders all nav items', () => {
    render(<ProfileNav items={items} />);
    expect(screen.getByText('📦 Mis compras')).toBeInTheDocument();
    expect(screen.getByText('✏️ Editar perfil')).toBeInTheDocument();
  });

  it('calls onChange when a nav item is clicked', () => {
    const onChange = vi.fn();
    render(<ProfileNav items={items} onChange={onChange} />);
    fireEvent.click(screen.getByText('✏️ Editar perfil'));
    expect(onChange).toHaveBeenCalledWith('profile');
  });

  it('marks the active item', () => {
    render(<ProfileNav items={items} activeId="orders" />);
    const active = document.querySelector('.ui-pn-item--active');
    expect(active?.textContent).toContain('Mis compras');
  });
});
