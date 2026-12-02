import { useState } from 'react';
import '../../ui.css';

/** Card that toggles between Sign In and Create Account tabs, with client-side validation before calling callbacks. */
const AuthCard = ({ onLogin, onRegister }) => {
  const [tab, setTab] = useState('login');
  const [form, setForm] = useState({ email: '', password: '', name: '', confirmPassword: '' });
  const [error, setError] = useState('');

  // Returns a generic change handler that updates a single field in the form state
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (tab === 'login') {
      if (!form.email || !form.password) { setError('Completá todos los campos.'); return; }
      onLogin?.(form);
    } else {
      if (!form.name || !form.email || !form.password || !form.confirmPassword) { setError('Completá todos los campos.'); return; }
      if (form.password !== form.confirmPassword) { setError('Las contraseñas no coinciden.'); return; }
      onRegister?.(form);
    }
  };

  return (
    <div className="ui-auth-card">
      <div className="ui-auth-tabs">
        <button className={`ui-auth-tab${tab === 'login' ? ' ui-auth-tab--active' : ''}`} onClick={() => setTab('login')}>Iniciar sesión</button>
        <button className={`ui-auth-tab${tab === 'register' ? ' ui-auth-tab--active' : ''}`} onClick={() => setTab('register')}>Crear cuenta</button>
      </div>

      {error && <div className="ui-auth-error">{error}</div>}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {tab === 'register' && (
          <div className="ui-form-group">
            <label className="ui-label">Nombre completo</label>
            <input className="ui-input" type="text" placeholder="Juan Pérez" value={form.name} onChange={set('name')} />
          </div>
        )}
        <div className="ui-form-group">
          <label className="ui-label">Email</label>
          <input className="ui-input" type="email" placeholder="vos@ejemplo.com" value={form.email} onChange={set('email')} />
        </div>
        <div className="ui-form-group">
          <label className="ui-label">Contraseña</label>
          <input className="ui-input" type="password" placeholder="••••••••" value={form.password} onChange={set('password')} />
        </div>
        {tab === 'register' && (
          <div className="ui-form-group">
            <label className="ui-label">Confirmar contraseña</label>
            <input className="ui-input" type="password" placeholder="••••••••" value={form.confirmPassword} onChange={set('confirmPassword')} />
          </div>
        )}
        <button type="submit" className="ui-btn ui-btn--primary ui-btn--md ui-btn--full" style={{ marginTop: 4 }}>
          {tab === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
        </button>
      </form>
    </div>
  );
};

export default AuthCard;
