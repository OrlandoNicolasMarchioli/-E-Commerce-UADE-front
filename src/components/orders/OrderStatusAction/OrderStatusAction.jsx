import '../../ui.css';

// Maps each non-terminal status to the next state and the button label for the transition
const TRANSITIONS = {
  PENDING: { next: 'PAID',      label: 'Marcar como pagado',    from: 'PENDIENTE', to: 'PAGADO' },
  PAID:    { next: 'SHIPPED',   label: 'Marcar como enviado',   from: 'PAGADO',    to: 'ENVIADO' },
  SHIPPED: { next: 'DELIVERED', label: 'Marcar como entregado', from: 'ENVIADO',   to: 'ENTREGADO' },
};

/** Action control for advancing an order to the next status; shows a disabled "Final state" button for terminal statuses. */
const OrderStatusAction = ({ orderId, currentStatus, onAdvance }) => {
  const transition = TRANSITIONS[currentStatus];

  // No transition entry means the order is in a terminal state (DELIVERED or CANCELLED)
  if (!transition) {
    return (
      <div className="ui-order-action">
        <button className="ui-btn ui-btn--ghost ui-btn--sm ui-btn--disabled" disabled>
          Estado final
        </button>
      </div>
    );
  }

  return (
    <div className="ui-order-action">
      <div className="ui-oa-info">
        <span className="ui-oa-from">{transition.from}</span>
        <span className="ui-oa-to">→ {transition.to}</span>
      </div>
      <button
        className="ui-btn ui-btn--primary ui-btn--sm"
        onClick={() => onAdvance?.(orderId, transition.next)}
      >
        {transition.label}
      </button>
    </div>
  );
};

export default OrderStatusAction;
