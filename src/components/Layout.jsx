import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/authContext.js';
import { NAV_SECTIONS } from '../config/nav.js';
import Icon from './Icon.jsx';
import './Layout.css';

function Sidebar() {
  const { can } = useAuth();

  const visible = (item) => item.perm == null
    || can(item.perm)
    || (item.altPerm && can(item.altPerm));

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">H</span>
        <span className="brand-name">HOUSEKER</span>
      </div>
      <nav className="nav">
        {NAV_SECTIONS.map((section) => {
          const items = section.items.filter(visible);
          if (items.length === 0) return null;
          return (
            <div className="nav-section" key={section.title}>
              <div className="nav-section-title">{section.title}</div>
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
                >
                  <Icon name={item.icon} size={18} />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}

function Topbar() {
  const { member, logout } = useAuth();
  const initials = member?.name?.split(' ').map((s) => s[0]).slice(0, 2).join('') || '?';
  return (
    <header className="topbar">
      <div className="topbar-title">Admin Control Center</div>
      <div className="topbar-right">
        <div className="user-chip">
          <span className="avatar">{initials}</span>
          <div className="user-meta">
            <strong>{member?.name}</strong>
            <span>{member?.roleLabel}</span>
          </div>
        </div>
        <button type="button" className="btn btn-ghost" onClick={logout}>
          <Icon name="logout" size={16} />
          Logout
        </button>
      </div>
    </header>
  );
}

export default function Layout() {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-col">
        <Topbar />
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
