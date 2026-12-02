import '../../ui.css';

// Default nav items used when no custom items are passed; covers the common profile actions
const DEFAULT_ITEMS = [
  { id: 'edit',     label: '✏️ Editar perfil' },
  { id: 'password', label: '🔒 Cambiar contraseña' },
  { id: 'orders',   label: '📦 Mis compras' },
  { id: 'products', label: '🏷️ Mis publicaciones' },
  { id: 'logout',   label: '🚪 Cerrar sesión', danger: true },
];

/** Vertical navigation list for the user profile section; items with danger=true render in a destructive color. */
const ProfileNav = ({ items = DEFAULT_ITEMS, activeId, onChange }) => (
  <nav className="ui-profile-nav">
    {items.map((item) => (
      <div
        key={item.id}
        className={[
          'ui-pn-item',
          activeId === item.id ? 'ui-pn-item--active' : '',
          item.danger ? 'ui-pn-item--danger' : '',
        ].filter(Boolean).join(' ')}
        onClick={() => onChange?.(item.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onChange?.(item.id)}
      >
        {item.label}
      </div>
    ))}
  </nav>
);

export default ProfileNav;
