import { useNavigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import './UnauthorizedAccess.css'

const UnauthorizedAccess = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const errorMessage = location.state?.error

  // Show error message if passed from AdminRoute
  useEffect(() => {
    if (errorMessage) {
      console.warn('Unauthorized access attempt:', errorMessage)
    }
  }, [errorMessage])

  const handleGoBack = () => {
    navigate('/problems', { replace: true })
  }

  const handleGoHome = () => {
    navigate('/', { replace: true })
  }

  return (
    <div className="unauthorized-container">
      <div className="unauthorized-content">
        <div className="unauthorized-icon">🚫</div>
        <h1>Access Denied</h1>
        <p>
          {errorMessage || 'You do not have permission to access this page.'}
        </p>
        <p className="unauthorized-description">
          This area is restricted to administrators only. If you believe you should have access, 
          please contact your system administrator.
        </p>
        <div className="unauthorized-actions">
          <button onClick={handleGoBack} className="btn btn-primary">
            Go to Problems
          </button>
          <button onClick={handleGoHome} className="btn btn-secondary">
            Go Home
          </button>
        </div>
      </div>
    </div>
  )
}

export default UnauthorizedAccess