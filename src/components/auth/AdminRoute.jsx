import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

const AdminRoute = ({ children }) => {
  const { isAuthenticated, isAdmin, loading, profile } = useAuth()
  const location = useLocation()

  // Show loading spinner while checking authentication and admin status
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        flexDirection: 'column',
        gap: '1rem'
      }}>
        <div className="spinner" style={{
          width: '32px',
          height: '32px',
          border: '3px solid #f3f3f3',
          borderTop: '3px solid #007bff',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
        <div>Checking permissions...</div>
      </div>
    )
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated()) {
    return (
      <Navigate 
        to="/login" 
        state={{ from: location }} 
        replace 
      />
    )
  }

  // Redirect to problems page if authenticated but not admin
  if (!isAdmin()) {
    return (
      <Navigate 
        to="/problems" 
        state={{ 
          from: location,
          error: 'Access denied. Admin privileges required.' 
        }} 
        replace 
      />
    )
  }

  // Render admin content
  return children
}

export default AdminRoute