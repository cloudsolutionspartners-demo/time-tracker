import { Link, Outlet } from 'react-router-dom'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { RoleBadge } from './RoleBadge'

export function AppShell() {
  const { user, loading, error } = useCurrentUser()

  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="app-title">Time Tracker</span>
        <nav className="app-nav">
          <Link to="/">Home</Link>
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/time">Time</Link>
          <Link to="/projects">Projects</Link>
          <Link to="/timesheets">Timesheets</Link>
          {user?.role === 'admin' && <Link to="/approvals">Approvals</Link>}
          {user?.role === 'admin' && <Link to="/export">Export</Link>}
        </nav>
        <div className="app-user">
          {loading && <span className="user-loading">Loading...</span>}
          {!loading && error && (
            <span className="user-error" title={error}>
              Not connected
            </span>
          )}
          {!loading && !error && user && (
            <RoleBadge role={user.role} fullName={user.fullName} />
          )}
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
