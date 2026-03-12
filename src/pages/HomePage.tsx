import { Link } from 'react-router-dom'
import { useCurrentUser } from '../hooks/useCurrentUser'

export default function HomePage() {
  const { user } = useCurrentUser()

  return (
    <div className="home-page">
      <h1>Time Tracker</h1>
      <p className="home-welcome">
        {user ? `Welcome back, ${user.fullName}` : 'Track time, manage projects, stay productive.'}
      </p>

      <div className="home-cards">
        <Link to="/time" className="home-card">
          <span className="home-card-icon">&#9201;</span>
          <span className="home-card-title">Time</span>
          <span className="home-card-desc">Start a timer or log hours manually</span>
        </Link>
        <Link to="/projects" className="home-card">
          <span className="home-card-icon">&#9776;</span>
          <span className="home-card-title">Projects</span>
          <span className="home-card-desc">Create and manage your projects</span>
        </Link>
      </div>
    </div>
  )
}
