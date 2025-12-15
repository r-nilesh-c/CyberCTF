import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../contexts/ToastContext'
import { useErrorHandler } from '../../hooks/useErrorHandler'
import LoadingSpinner from '../Loading/LoadingSpinner'
import './LoginForm.css'

const LoginForm = ({ onSuccess }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [formErrors, setFormErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const { login, error: authError, setError } = useAuth()
  const { showSuccess, showError } = useToast()
  const { handleError } = useErrorHandler()

  // Form validation
  const validateForm = () => {
    const errors = {}
    
    if (!formData.email.trim()) {
      errors.email = 'Email is required'
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Please enter a valid email address'
    }
    
    if (!formData.password.trim()) {
      errors.password = 'Password is required'
    } else if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters'
    }
    
    return errors
  }

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    
    // Clear field error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
    
    // Clear auth error when user starts typing
    if (authError) {
      setError(null)
    }
  }

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validate form
    const errors = validateForm()
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }
    
    setIsSubmitting(true)
    setFormErrors({})
    
    try {
      const { data, error } = await login(formData.email, formData.password)
      
      if (error) {
        // Handle specific auth errors
        if (error.includes('Invalid login credentials')) {
          const message = 'Invalid email or password. Please try again.'
          setFormErrors({ general: message })
          showError(message)
        } else if (error.includes('Email not confirmed')) {
          const message = 'Please check your email and confirm your account.'
          setFormErrors({ general: message })
          showError(message)
        } else {
          setFormErrors({ general: error })
          showError(error)
        }
      } else if (data?.user) {
        // Success - show success message and call callback
        showSuccess('Successfully logged in! Welcome back.')
        if (onSuccess) {
          onSuccess(data.user)
        }
      }
    } catch (error) {
      handleError(error, { action: 'log in' })
      setFormErrors({ 
        general: 'An unexpected error occurred. Please try again.' 
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="login-form-container">
      <form onSubmit={handleSubmit} className="login-form">
        <h2>Login to CTF Platform</h2>
        
        {/* General error message */}
        {(formErrors.general || authError) && (
          <div className="error-message general-error">
            {formErrors.general || authError}
          </div>
        )}
        
        {/* Email field */}
        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className={formErrors.email ? 'error' : ''}
            placeholder="Enter your email"
            disabled={isSubmitting}
            autoComplete="email"
          />
          {formErrors.email && (
            <div className="error-message field-error">
              {formErrors.email}
            </div>
          )}
        </div>
        
        {/* Password field */}
        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            type="password"
            id="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            className={formErrors.password ? 'error' : ''}
            placeholder="Enter your password"
            disabled={isSubmitting}
            autoComplete="current-password"
          />
          {formErrors.password && (
            <div className="error-message field-error">
              {formErrors.password}
            </div>
          )}
        </div>
        
        {/* Submit button */}
        <button 
          type="submit" 
          className="login-button"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <LoadingSpinner size="small" color="white" text="Logging in..." />
          ) : (
            'Login'
          )}
        </button>
      </form>
    </div>
  )
}

export default LoginForm