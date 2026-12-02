import { useState } from 'react';
import '../../ui.css';

// onLogout es opcional para no romper la demo ni las pruebas de componentes.
const Navbar = ({ user = null, cartCount = 0, isAdmin = false,
  onSearch, onCart, onLogin, onRegister, onLogout, onNavigate }) => {
  const [query, setQuery] = useState('');
  const link = (path) => ({
    href: onNavigate ? path : '#',
    onClick: (e) => {
      if (onNavigate) { e.preventDefault(); onNavigate(path); }
    },
  });

  if (isAdmin) {
    return (
      <nav className="ui-navbar">
        <span className="ui-navbar-logo">UADE <span className="ui-admin-badge">ADMIN</span></span>
        <div className="ui-navbar-actions">
          <a className="ui-navbar-link" {...link('/admin/categories')}>Categorías</a>
          <a className="ui-navbar-link" {...link('/admin/products')}>Productos</a>
          <a className="ui-navbar-link" {...link('/admin/orders')}>Pedidos</a>
          <a className="ui-navbar-link" {...link('/admin/users')}>Usuarios</a>
          {user && <span className="ui-navbar-link" style={{ color: '#fff', fontWeight: 700 }}>
            {user.firstName} ▾
          </span>}
        </div>
      </nav>
    );
  }

  return (
    <nav className="ui-navbar">
      <a className="ui-navbar-logo" {...link('/')}>UADE</a>
      <div className="ui-navbar-search">
        <input type="text" placeholder="Buscar productos..." value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSearch?.(query)} />
        <button className="ui-navbar-search-btn" onClick={() => onSearch?.(query)} aria-label="Buscar">🔍</button>
      </div>
      <div className="ui-navbar-actions">
        {user ? (
          <>
            <a className="ui-navbar-link" {...link('/my-orders')}>Mis compras</a>
            <a className="ui-navbar-link" {...link('/my-products')}>Mis publicaciones</a>
            <span className="ui-navbar-link" style={{ color: '#fff', fontWeight: 700 }}>
              {user.firstName}
            </span>
            {onLogout && <button className="ui-btn ui-btn--ghost ui-btn--sm" onClick={onLogout}>Salir</button>}
          </>
        ) : (
          <>
            <button className="ui-btn ui-btn--ghost ui-btn--sm" onClick={onLogin}>Iniciar sesión</button>
            <button className="ui-btn ui-btn--accent ui-btn--sm" onClick={onRegister}>Registrarse</button>
          </>
        )}
        <button className="ui-navbar-cart" onClick={onCart} aria-label={`Carrito (${cartCount} productos)`}>
          🛒{cartCount > 0 && <span className="ui-cart-badge">{cartCount}</span>}
        </button>
      </div>
    </nav>
  );
};

export default Navbar;