import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import CartItem from '../../components/cart/CartItem/CartItem';
import EmptyState from '../../components/cart/EmptyState/EmptyState';
import OrderSummary from '../../components/cart/OrderSummary/OrderSummary';
import CheckoutModal from '../../components/overlays/Modal/CheckoutModal';
import { useAuth } from '../../context/AuthContext';
import {
  clearCartError,
  emptyCart,
  fetchCart,
  remFromCart,
  selectCartError,
  selectCartItems,
  selectCartStatus,
  updateCartQuantity,
} from '../../features/cart/cartSlice';
import { createOrder } from '../../services/orderService';

const CartPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const items = useSelector(selectCartItems);
  const status = useSelector(selectCartStatus);
  const error = useSelector(selectCartError);
  const [confirm, setConfirm] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  // Siempre traemos el carrito de la base al entrar, por si cambió en otra pestaña.
  useEffect(() => {
    dispatch(fetchCart(user.id));
  }, [dispatch, user.id]);

  const busy = status === 'loading' || processing;
  const reload = () => {
    dispatch(clearCartError());
    setCheckoutError('');
    dispatch(fetchCart(user.id));
  };

  // Los errores de estas acciones quedan en el store (selectCartError)
  // y se muestran en el cartel de arriba; no hace falta capturarlos acá.
  const changeQuantity = (productId, quantity) =>
    dispatch(updateCartQuantity({ userId: user.id, productId, quantity }));
  const removeItem = (productId) =>
    dispatch(remFromCart({ userId: user.id, productId }));
  const empty = () => dispatch(emptyCart(user.id));

  const checkout = async () => {
    if (busy || !items.length) return;
    setProcessing(true);
    setCheckoutError('');
    try {
      // POST /api/orders: el backend crea la orden, descuenta stock y vacía el carrito.
      const order = await createOrder(user.id);
      setConfirm(false);
      dispatch(fetchCart(user.id)); // El carrito ya quedó vacío en la base.
      navigate(`/my-orders/${order.id}`);
    } catch (e) {
      setConfirm(false);
      setCheckoutError(e.message);
      dispatch(fetchCart(user.id)); // Por si el stock cambió mientras tanto.
    } finally {
      setProcessing(false);
    }
  };

  if (status === 'loading' && !items.length) {
    return <p className="app-state" role="status">Cargando carrito…</p>;
  }

  const message = checkoutError || error;

  return (
    <div className="p2-wrap">
      <h1>Carrito</h1>
      {message && <p role="alert" className="ui-auth-error">
        {message} <button onClick={reload}>Reintentar</button>
      </p>}
      {!items.length ? (
        <EmptyState title="Tu carrito está vacío" description="Explorá los productos disponibles"
          action={{ label: 'Ver catálogo', onClick: () => navigate('/') }} />
      ) : (
        <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0 }}>
          <div className="p2-cart">
            <div className="p2-cart-list">
              {items.map((item) => (
                <CartItem key={item.productId} item={item}
                  onRemove={removeItem}
                  onQtyChange={changeQuantity} />
              ))}
              <button className="ui-btn ui-btn--outline ui-btn--md" onClick={empty}>
                Vaciar carrito
              </button>
            </div>
            <OrderSummary items={items} onCheckout={() => setConfirm(true)}
              onContinue={() => navigate('/')} />
          </div>
        </fieldset>
      )}
      {confirm && <fieldset disabled={processing} style={{ border: 0, padding: 0, margin: 0 }}>
        <CheckoutModal items={items} onConfirm={checkout} onCancel={() => setConfirm(false)} />
      </fieldset>}
    </div>
  );
};

export default CartPage;
