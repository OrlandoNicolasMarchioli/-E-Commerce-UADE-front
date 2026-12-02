
import { useState } from 'react';
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const LoginPage = () => {
  const { login, isAuthenticated, sessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Solo permitir redirecciones a rutas internas.
  const requestedDestination = location.state?.from;
  const destination =
    typeof requestedDestination === 'string' &&
    requestedDestination.startsWith('/') &&
    !requestedDestination.startsWith('//')
      ? requestedDestination
      : '/';

  if (isAuthenticated) {
    return <Navigate to={destination} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError('');

    try {
      await login(email.trim(), password);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p2-auth">
      <div className="ui-auth-card">
        <h1>Iniciar sesión</h1>

        {sessionExpired && (
          <p role="status" className="p2-demo-note">
            Tu sesión venció. Iniciá sesión de nuevo para continuar.
          </p>
        )}

        <form
          onSubmit={handleSubmit}
          style={{ display: 'grid', gap: 14 }}
        >
          <label htmlFor="login-email">Email</label>
          <input
            className="ui-input"
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <label htmlFor="login-password">Contraseña</label>
          <input
            className="ui-input"
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          {error && (
            <p role="alert" className="ui-auth-error">
              {error}
            </p>
          )}

          <button
            className="ui-btn ui-btn--primary ui-btn--md"
            disabled={loading}
            type="submit"
          >
            {loading ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>

        <p>
          ¿No tenés cuenta?{' '}
          <Link
            to="/register"
            state={{ from: destination }}
          >
            Registrate
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
