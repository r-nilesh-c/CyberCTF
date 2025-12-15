import { useAuth as useAuthContext } from '../contexts/AuthContext'

// Re-export the useAuth hook for convenience
export const useAuth = useAuthContext

// Custom hook for checking authentication status
export const useAuthStatus = () => {
  const { user, loading } = useAuthContext()
  
  return {
    isAuthenticated: !!user,
    isLoading: loading,
    user
  }
}

// Custom hook for admin status
export const useAdminStatus = () => {
  const { profile, loading } = useAuthContext()
  
  return {
    isAdmin: profile?.is_admin || false,
    isLoading: loading,
    profile
  }
}

// Custom hook for login functionality
export const useLogin = () => {
  const { login, loading, error } = useAuthContext()
  
  return {
    login,
    isLoading: loading,
    error
  }
}

// Custom hook for logout functionality
export const useLogout = () => {
  const { logout, loading } = useAuthContext()
  
  return {
    logout,
    isLoading: loading
  }
}