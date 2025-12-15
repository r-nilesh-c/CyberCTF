import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

const ScoreContext = createContext({})

export const useScore = () => {
  const context = useContext(ScoreContext)
  if (!context) {
    throw new Error('useScore must be used within a ScoreProvider')
  }
  return context
}

export const ScoreProvider = ({ children }) => {
  const { user } = useAuth()
  const [score, setScore] = useState({
    totalScore: 0,
    problemsSolved: 0,
    lastSubmission: null,
    loading: true,
    error: null
  })

  // Function to fetch the latest score from database
  const fetchScore = useCallback(async (userId = null) => {
    try {
      setScore(prev => ({ ...prev, loading: true, error: null }))

      // Get current user if userId not provided
      let targetUserId = userId || user?.id
      if (!targetUserId) {
        throw new Error('User not authenticated')
      }

      // Calculate score directly from submissions
      const { data: submissions, error: submissionsError } = await supabase
        .from('submissions')
        .select(`
          is_correct,
          submitted_at,
          problems!inner(points)
        `)
        .eq('user_id', targetUserId)
        .eq('is_correct', true)

      if (submissionsError) {
        throw submissionsError
      }

      const calculatedScore = submissions?.reduce((total, sub) => total + sub.problems.points, 0) || 0
      const problemsSolved = submissions?.length || 0
      const lastSubmission = submissions?.length > 0 
        ? submissions.sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at))[0].submitted_at
        : null

      setScore({
        totalScore: calculatedScore,
        problemsSolved,
        lastSubmission,
        loading: false,
        error: null
      })

      return {
        totalScore: calculatedScore,
        problemsSolved,
        lastSubmission
      }

    } catch (err) {
      console.error('Error fetching score:', err)
      setScore(prev => ({
        ...prev,
        loading: false,
        error: err.message || 'Failed to fetch score'
      }))
      throw err
    }
  }, [user?.id])

  // Function to manually update score (for immediate updates)
  const updateScore = useCallback((newScore) => {
    setScore(prev => ({
      ...prev,
      ...newScore,
      loading: false,
      error: null
    }))
  }, [])

  // Function to add points (for immediate feedback)
  const addPoints = useCallback((points) => {
    setScore(prev => ({
      ...prev,
      totalScore: prev.totalScore + points,
      problemsSolved: prev.problemsSolved + 1,
      lastSubmission: new Date().toISOString()
    }))
  }, [])

  // Function to refresh score from database
  const refreshScore = useCallback(() => {
    if (user?.id) {
      fetchScore(user.id)
    }
  }, [fetchScore, user?.id])

  // Initial fetch and real-time subscription setup
  useEffect(() => {
    if (!user?.id) {
      setScore({
        totalScore: 0,
        problemsSolved: 0,
        lastSubmission: null,
        loading: false,
        error: null
      })
      return
    }

    let subscription

    // Initial fetch
    fetchScore(user.id)

    // Set up real-time subscription for score updates
    const setupSubscription = () => {
      subscription = supabase
        .channel(`user_score_${user.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'submissions',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            // Refresh score when new submission is made
            setTimeout(() => fetchScore(user.id), 500) // Small delay to ensure DB is updated
          }
        )
        .subscribe()
    }

    setupSubscription()

    return () => {
      if (subscription) {
        supabase.removeChannel(subscription)
      }
    }
  }, [user?.id, fetchScore])

  const value = {
    ...score,
    fetchScore,
    updateScore,
    addPoints,
    refreshScore
  }

  return (
    <ScoreContext.Provider value={value}>
      {children}
    </ScoreContext.Provider>
  )
}