import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Icon from './Icon'
import { roleInfo } from '../lib/roles'

const NAV = [
  ['/', 'Dashboard', 'dashboard'],
  ['/tenants', 'Tenants', 'tenants'],
  ['/units', 'Units', 'units'],
  ['/rent', 'Rent Collection', 'rent'],
  ['/maintenance', 'Maintenance', 'maintenance'],
  ['/reports', 'Reports', 'reports'],
  ['/settings', 'Settings', 'settings'],
]

export default function Layout({ title, subtitle, actions, children }) {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const displayName = profile?.full_name || 'Guest'
  const [menuOpen, setMenuOpen] = useState(false)   // slide-in menu on phones and tablets

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen)
    return () => document.body.classList.remove('menu-open')
  }, [menuOpen])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  async function handleLogout() {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      {menuOpen && <div className="sidebar-overlay" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar${menuOpen ? ' open' : ''}`}>
        <button type="button" className="sidebar-close" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
          <Icon name="close" size={20} />
        </button>
        <div className="brand">
          <div className="brand-mark">
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 11.5L12 4l9 7.5" /><path d="M5 10v10h14V10" />
            </svg>
          </div>
          <div className="brand-name">casa<span>.care</span></div>
        </div>

        <div className="nav-group-label">Main</div>
        <ul>
          {NAV.map(([to, label, icon]) => (
            <li key={to}>
              <NavLink to={to} end={to === '/'} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')} onClick={() => setMenuOpen(false)}>
                <Icon name={icon} />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="sidebar-footer">
          <div className="avatar">{displayName.charAt(0).toUpperCase()}</div>
          <div>
            <div className="who">{displayName}</div>
            <div className="role">{roleInfo(profile?.role).label}</div>
          </div>
          <button className="logout-btn" title="Log out" onClick={handleLogout}>
            <Icon name="logout" size={18} />
          </button>
        </div>
      </aside>

      <main className="main">
        <div className="mobile-bar">
          <button type="button" className="menu-btn" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <Icon name="menu" size={22} />
          </button>
          <div className="brand-name">casa<span>.care</span></div>
        </div>

        <div className="topbar">
          <div>
            <h1>{title}</h1>
            {subtitle && <div className="subtitle">{subtitle}</div>}
          </div>
          {actions}
        </div>

        {children}

        <footer className="page-footer">&copy; {new Date().getFullYear()} casa.care Rental Management</footer>
      </main>
    </div>
  )
}
