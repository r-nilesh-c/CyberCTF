import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import LoginForm from '../components/auth/LoginForm'

const LoginPage = () => {
  const navigate = useNavigate()
  const { isAuthenticated, loading } = useAuth()

  // Redirect if already authenticated
  useEffect(() => {
    if (!loading && isAuthenticated()) {
      navigate('/problems', { replace: true })
    }
  }, [isAuthenticated, loading, navigate])

  // Handle successful login
  const handleLoginSuccess = (user) => {
    // Login successful - navigation handled by auth state change
    // Navigation will be handled by the auth state change
  }

  // Show loading while checking auth state
  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        <div>Loading...</div>
      </div>
    )
  }

  // Don't render login form if already authenticated
  if (isAuthenticated()) {
    return null
  }

  return <LoginForm onSuccess={handleLoginSuccess} />
}

export default LoginPage