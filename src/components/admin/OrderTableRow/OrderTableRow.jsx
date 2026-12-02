import OrderStatusBadge from '../../primitives/Badge/OrderStatusBadge';
import '../../ui.css';

/** Admin table row for a single order; the Update button is omitted when no onUpdateStatus handler is provided. */
const OrderTableRow = ({ order, onView, onUpdateStatus }) => (
  <tr>
    <td>#{order.id}</td>
    <td>{order.customer}</td>
    <td>{order.date}</td>
    <td>{order.items} producto{order.items !== 1 ? 's' : ''}</td>
    <td>${Number(order.total).toFixed(2)}</td>
    <td><OrderStatusBadge status={order.status} /></td>
    <td>
      <div className="ui-tr-actions">
        <button className="ui-btn ui-btn--ghost ui-btn--sm" onClick={() => onView?.(order)}>Ver</button>
        {onUpdateStatus && (
          <button className="ui-btn ui-btn--outline ui-btn--sm" onClick={() => onUpdateStatus?.(order)}>Actualizar</button>
        )}
      </div>
    </td>
  </tr>
);

export default OrderTableRow;
