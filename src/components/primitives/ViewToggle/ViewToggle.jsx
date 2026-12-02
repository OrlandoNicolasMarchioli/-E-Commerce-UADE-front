import '../../ui.css';

// Available view modes; extend here to add new layout options.
const VIEWS = [
  { key: 'grid', icon: '⊞', label: 'Vista en grilla' },
  { key: 'list', icon: '≡', label: 'Vista en lista' },
];

/** Toggle between grid and list product view modes. */
const ViewToggle = ({ value = 'grid', onChange }) => (
  <div className="ui-view-toggle" role="group" aria-label="Modo de vista">
    {VIEWS.map(({ key, icon, label }) => (
      <button
        key={key}
        className={`ui-view-btn${value === key ? ' ui-view-btn--active' : ''}`}
        onClick={() => onChange?.(key)}
        aria-label={label}
        aria-pressed={value === key}
      >
        {icon}
      </button>
    ))}
  </div>
);

export default ViewToggle;
