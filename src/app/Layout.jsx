import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Navbar from '../components/navigation/Navbar/Navbar';
import Footer from '../components/layout/Footer/Footer';
import { useAuth } from '../context/AuthContext';
import { fetchCart, resetCart, selectCartCount } from '../features/cart/cartSlice';

const FOOTER_COLUMNS = [
  { heading: 'Tienda', links: [
    { label: 'Inicio', href: '/' }, { label: 'Buscar productos', href: '/search' },
    { label: 'Mi carrito', href: '/cart' },
  ] },
  { heading: 'Cuenta', links: [
    { label: 'Iniciar sesión', href: '/login' }, { label: 'Registrarse', href: '/register' },
    { label: 'Mis compras', href: '/my-orders' },
    { label: 'Mis publicaciones', href: '/my-products' },
  ] },
  { heading: 'UADE E-Commerce', links: [{ label: 'Aplicaciones Interactivas · 2C-2026' }] },
];

const Layout = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const dispatch = useDispatch();
  const count = useSelector(selectCartCount);
  const userId = user?.id;

  // Al iniciar sesión (o recargar la página con sesión abierta) traemos el
  // carrito de la base para que el contador de la navbar arranque bien.
  useEffect(() => {
    if (userId) dispatch(fetchCart(userId));
    else dispatch(resetCart());
  }, [dispatch, userId]);

  const signOut = () => {
    logout();
    dispatch(resetCart()); // El próximo usuario no tiene que ver este carrito.
    navigate('/', { replace: true });
  };
  return (
    <div className="app-shell">
      <Navbar user={user} cartCount={count} onNavigate={navigate} onLogout={signOut}
        onSearch={(q) => navigate(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : '/search')}
        onCart={() => navigate('/cart')} onLogin={() => navigate('/login')}
        onRegister={() => navigate('/register')} />
      <main className="app-main"><Outlet /></main>
      <Footer columns={FOOTER_COLUMNS}
        copyright="© 2026 UADE E-Commerce · Aplicaciones Interactivas" onNavigate={navigate} />
    </div>
  );
};

export default Layout;