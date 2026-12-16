import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../store/auth.store';
import { hubFor } from './navigation';

/** Persistent tab bar for a group of related pages (e.g. all Career tools). Rendered by the dashboard layout. */
export function HubTabs() {
  const { pathname } = useLocation();
  const role = useAuth((s) => s.user?.role);
  const found = role ? hubFor(role, pathname) : null;
  if (!found) return null;
  const { hub, active } = found;
  return (
    <div>
      <p className="hub-title">{hub.title}</p>
      <nav className="hub-tabs" aria-label={`${hub.title} sections`}>
        {hub.tabs.map((t) => (
          <Link key={t.to} to={t.to} className={t === active ? 'active' : ''} aria-current={t === active ? 'page' : undefined}>
            {t.icon && <t.icon size={15} aria-hidden="true" />}
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
