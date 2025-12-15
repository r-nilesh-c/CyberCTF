import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext({})

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Initialize auth state
  useEffect(() => {
    // Safety timeout to prevent infinite loading
    const safetyTimeout = setTimeout(() => {
      console.warn('Auth loading timeout reached, forcing loading to false')
      setLoading(false)
    }, 10000) // 10 second timeout

    // Get initial session
    const getInitialSession = async () => {
      try {
        console.log('Getting initial session...')
        
        const { data: { session }, error } = await supabase.auth.getSession()
        if (error) throw error
        
        console.log('Initial session:', session?.user?.id || 'No user')
        
        if (session?.user) {
          setUser(session.user)
          // Fetch profile in background - don't block initial load
          fetchUserProfile(session.user.id).catch(err => {
            console.warn('Initial profile fetch failed:', err)
          })
        }
      } catch (error) {
        console.error('Error getting initial session:', error)
        setError(error.message)
      } finally {
        console.log('Setting initial loading to false')
        clearTimeout(safetyTimeout)
        setLoading(false)
      }
    }

    getInitialSession()

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state change:', event, session?.user?.id)
        
        if (session?.user) {
          setUser(session.user)
          setLoading(false) // Set loading false immediately when user is found
          
          // Fetch profile in background - don't block auth flow
          fetchUserProfile(session.user.id).catch(err => {
            console.warn('Profile fetch failed in background:', err)
          })
        } else {
          setUser(null)
          setProfile(null)
          setLoading(false)
        }
      }
    )

    return () => {
      subscription.unsubscribe()
      clearTimeout(safetyTimeout)
    }
  }, [])

  // Fetch user profile from profiles table
  const fetchUserProfile = async (userId) => {
    try {
      console.log('Fetching profile for user:', userId)
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) {
        console.warn('Profile fetch error:', error)
        
        // If profile doesn't exist, try to create a basic one
        if (error.code === 'PGRST116') {
          console.log('Profile not found, attempting to create basic profile...')
          
          try {
            const { data: newProfile, error: createError } = await supabase
              .from('profiles')
              .insert({
                id: userId,
                username: null,
                total_score: 0,
                problems_solved: 0,
                is_admin: false
              })
              .select()
              .single()
            
            if (createError) {
              console.warn('Profile creation failed:', createError)
              throw createError
            } else {
              console.log('Profile created successfully:', newProfile)
              setProfile(newProfile)
              return
            }
          } catch (createErr) {
            console.warn('Failed to create profile, using fallback')
          }
        }
        
        // Fallback: set a basic profile so the app can continue
        console.log('Using fallback profile for user:', userId)
        setProfile({
          id: userId,
          username: null,
          total_score: 0,
          problems_solved: 0,
          is_admin: false
        })
      } else {
        console.log('Profile fetched successfully:', data)
        setProfile(data)
      }
    } catch (error) {
      console.error('Unexpected error in fetchUserProfile:', error)
      // Always set a fallback profile to prevent auth hanging
      setProfile({
        id: userId,
        username: null,
        total_score: 0,
        problems_solved: 0,
        is_admin: false
      })
    }
  }

  // Login function
  const login = async (email, password) => {
    try {
      setLoading(true)
      setError(null)
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) throw error
      
      // Don't set loading to false here - let onAuthStateChange handle it
      return { data, error: null }
    } catch (error) {
      console.error('Login error:', error)
      setError(error.message)
      setLoading(false) // Only set loading false on error
      return { data: null, error: error.message }
    }
  }

  // Logout function
  const logout = async () => {
    try {
      setError(null)
      
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      
      // Don't manually set user/profile - let onAuthStateChange handle it
    } catch (error) {
      console.error('Logout error:', error)
      setError(error.message)
      // Force clear auth state on logout error
      setUser(null)
      setProfile(null)
      setLoading(false)
    }
  }

  // Check if user is admin
  const isAdmin = () => {
    return profile?.is_admin || false
  }

  // Check if user is authenticated
  const isAuthenticated = () => {
    return !!user
  }

  const value = {
    user,
    profile,
    loading,
    error,
    login,
    logout,
    isAdmin,
    isAuthenticated,
    setError
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}