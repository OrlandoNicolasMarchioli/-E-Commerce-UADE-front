import { render, screen, fireEvent } from '@testing-library/react';
import AuthCard from '../../../components/auth/AuthCard/AuthCard';

describe('AuthCard', () => {
  it('renders Sign In tab by default', () => {
    render(<AuthCard />);
    expect(screen.getAllByText('Iniciar sesión').length).toBeGreaterThan(0);
    expect(screen.getByPlaceholderText('vos@ejemplo.com')).toBeInTheDocument();
  });

  it('switches to Register tab', () => {
    render(<AuthCard />);
    fireEvent.click(screen.getByText('Crear cuenta'));
    expect(screen.getByPlaceholderText('Juan Pérez')).toBeInTheDocument();
  });

  it('shows error when submitting empty login form', () => {
    render(<AuthCard />);
    fireEvent.click(screen.getAllByText('Iniciar sesión')[1]);
    expect(screen.getByText('Completá todos los campos.')).toBeInTheDocument();
  });

  it('calls onLogin with form data on valid submission', () => {
    const onLogin = vi.fn();
    render(<AuthCard onLogin={onLogin} />);
    fireEvent.change(screen.getByPlaceholderText('vos@ejemplo.com'), { target: { value: 'test@test.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'password123' } });
    fireEvent.click(screen.getAllByText('Iniciar sesión')[1]);
    expect(onLogin).toHaveBeenCalledWith(expect.objectContaining({ email: 'test@test.com' }));
  });
});
