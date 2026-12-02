import '../../ui.css';

const Footer = ({ columns = [], copyright = '© 2026 E-Commerce. Todos los derechos reservados.', onNavigate }) => (
  <>
    <footer className="ui-footer">
      {columns.map((col, i) => (
        <div key={i}>
          <h4>{col.heading}</h4>
          {col.links.map((link, j) => (
            <a
              key={j}
              href={link.href ?? '#'}
              onClick={(e) => {
                // Con router: los links internos (que empiezan con "/") navegan sin recargar la página
                if (onNavigate && link.href?.startsWith('/')) {
                  e.preventDefault();
                  onNavigate(link.href);
                }
              }}
            >
              {link.label}
            </a>
          ))}
        </div>
      ))}
    </footer>
    <div className="ui-footer-bottom">{copyright}</div>
  </>
);

export default Footer;