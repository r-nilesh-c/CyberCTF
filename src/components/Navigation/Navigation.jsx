import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useScore } from '../../contexts/ScoreContext'
import './Navigation.css'

const Navigation = () => {
  const { user, profile, isAuthenticated, isAdmin, logout } = useAuth()
  const { totalScore, problemsSolved, refreshScore } = useScore()
  const location = useLocation()
  const navigate = useNavigate()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/login')
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen)
  }

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false)
  }

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [location.pathname])

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isMobileMenuOpen && !event.target.closest('.navigation')) {
        setIsMobileMenuOpen(false)
      }
    }

    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [isMobileMenuOpen])

  // Don't show navigation on login page
  if (location.pathname === '/login') {
    return null
  }

  // Don't show navigation if not authenticated
  if (!isAuthenticated()) {
    return null
  }

  return (
    <nav className="navigation" role="navigation" aria-label="Main navigation">
      <div className="nav-container">
        <div className="nav-brand">
          <Link to="/problems" className="brand-link" onClick={closeMobileMenu}>
            CTF Platform
          </Link>
        </div>
        
        {/* Mobile menu toggle */}
        <button 
          className="nav-toggle"
          onClick={toggleMobileMenu}
          aria-expanded={isMobileMenuOpen}
          aria-controls="nav-menu"
          aria-label="Toggle navigation menu"
        >
          {isMobileMenuOpen ? '✕' : '☰'}
        </button>
        
        {/* Desktop menu */}
        <div className="nav-menu">
          <div className="nav-links">
            <Link 
              to="/problems" 
              className={`nav-link ${location.pathname === '/problems' ? 'active' : ''}`}
            >
              Problems
            </Link>
            
            <Link 
              to="/dashboard" 
              className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
            >
              Dashboard
            </Link>
            
            {/* Admin-only navigation links */}
            {isAdmin() && (
              <Link 
                to="/admin" 
                className={`nav-link admin-link ${location.pathname === '/admin' ? 'active' : ''}`}
              >
                Admin Panel
              </Link>
            )}
          </div>
          
          <div className="nav-user">
            <div className="user-score" aria-label={`Score: ${totalScore}, Problems solved: ${problemsSolved}`}>
              <span className="score-item">
                <span className="score-icon" aria-hidden="true">⭐</span>
                <span className="score-value">{totalScore}</span>
                <span className="sr-only">points</span>
              </span>
              <span className="score-item">
                <span className="score-icon" aria-hidden="true">🎯</span>
                <span className="score-value">{problemsSolved}</span>
                <span className="sr-only">problems solved</span>
              </span>
              <button 
                onClick={refreshScore}
                className="score-refresh"
                aria-label="Refresh score"
                title="Refresh score"
              >
                🔄
              </button>
            </div>
            <span className="user-info">
              {profile?.username || user?.email}
              {isAdmin() && <span className="admin-badge">Admin</span>}
            </span>
            <button 
              onClick={handleLogout}
              className="logout-btn"
              aria-label="Logout from account"
            >
              Logout
            </button>
          </div>
        </div>
        
        {/* Mobile menu */}
        <div 
          id="nav-menu"
          className={`nav-menu--mobile ${isMobileMenuOpen ? 'nav-menu--open' : ''}`}
          aria-hidden={!isMobileMenuOpen}
        >
          <div className="nav-links">
            <Link 
              to="/problems" 
              className={`nav-link ${location.pathname === '/problems' ? 'active' : ''}`}
              onClick={closeMobileMenu}
            >
              Problems
            </Link>
            
            <Link 
              to="/dashboard" 
              className={`nav-link ${location.pathname === '/dashboard' ? 'active' : ''}`}
              onClick={closeMobileMenu}
            >
              Dashboard
            </Link>
            
            {/* Admin-only navigation links */}
            {isAdmin() && (
              <Link 
                to="/admin" 
                className={`nav-link admin-link ${location.pathname === '/admin' ? 'active' : ''}`}
                onClick={closeMobileMenu}
              >
                Admin Panel
              </Link>
            )}
          </div>
          
          <div className="nav-user">
            <div className="user-score" aria-label={`Score: ${totalScore}, Problems solved: ${problemsSolved}`}>
              <span className="score-item">
                <span className="score-icon" aria-hidden="true">⭐</span>
                <span className="score-value">{totalScore}</span>
                <span className="sr-only">points</span>
              </span>
              <span className="score-item">
                <span className="score-icon" aria-hidden="true">🎯</span>
                <span className="score-value">{problemsSolved}</span>
                <span className="sr-only">problems solved</span>
              </span>
              <button 
                onClick={refreshScore}
                className="score-refresh"
                aria-label="Refresh score"
                title="Refresh score"
              >
                🔄
              </button>
            </div>
            <span className="user-info">
              {profile?.username || user?.email}
              {isAdmin() && <span className="admin-badge">Admin</span>}
            </span>
            <button 
              onClick={handleLogout}
              className="logout-btn"
              aria-label="Logout from account"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  )
}

export default Navigation