import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

// Hook for fetching and tracking user scores with real-time updates
export const useUserScore = (userId = null) => {
  const [score, setScore] = useState({
    totalScore: 0,
    problemsSolved: 0,
    lastSubmission: null,
    loading: true,
    error: null
  })

  useEffect(() => {
    let subscription

    const fetchUserScore = async () => {
      try {
        setScore(prev => ({ ...prev, loading: true, error: null }))

        // Get current user if userId not provided
        let targetUserId = userId
        if (!targetUserId) {
          const { data: { user }, error: userError } = await supabase.auth.getUser()
          if (userError || !user) {
            throw new Error('User not authenticated')
          }
          targetUserId = user.id
        }

        // Calculate score directly from submissions to avoid RLS issues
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

      } catch (err) {
        console.error('Error fetching user score:', err)
        setScore(prev => ({
          ...prev,
          loading: false,
          error: err.message || 'Failed to fetch score'
        }))
      }
    }

    // Initial fetch
    fetchUserScore()

    // Set up real-time subscription for score updates
    const setupSubscription = async () => {
      let targetUserId = userId
      if (!targetUserId) {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return
        targetUserId = user.id
      }

      subscription = supabase
        .channel(`user_score_${targetUserId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'submissions',
            filter: `user_id=eq.${targetUserId}`,
          },
          (payload) => {
            console.log('New submission detected, updating score:', payload)
            // Refetch score when new submission is made
            fetchUserScore()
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
  }, [userId])

  const refetchScore = useCallback(() => {
    setScore(prev => ({ ...prev, loading: true }))
    // The useEffect will handle the refetch
  }, [])

  return {
    ...score,
    refetchScore
  }
}

// Hook for tracking user progress on problems
export const useUserProgress = () => {
  const [progress, setProgress] = useState({
    solvedProblems: [],
    attemptedProblems: [],
    totalAttempts: 0,
    successRate: 0,
    loading: true,
    error: null
  })

  useEffect(() => {
    let subscription

    const fetchProgress = async () => {
      try {
        setProgress(prev => ({ ...prev, loading: true, error: null }))

        const { data: { user }, error: userError } = await supabase.auth.getUser()
        if (userError || !user) {
          throw new Error('User not authenticated')
        }

        // Get all user submissions with problem details
        const { data: submissions, error: submissionsError } = await supabase
          .from('submissions')
          .select(`
            *,
            problems(
              id,
              title,
              points,
              category,
              difficulty
            )
          `)
          .eq('user_id', user.id)
          .order('submitted_at', { ascending: false })

        if (submissionsError) {
          throw submissionsError
        }

        // Process submissions to get progress data
        const solvedProblemIds = new Set()
        const attemptedProblemIds = new Set()
        const solvedProblems = []
        const attemptedProblems = []

        submissions?.forEach(submission => {
          if (!submission.problems) return // Skip if problem data is missing
          
          attemptedProblemIds.add(submission.problem_id)
          
          if (submission.is_correct && !solvedProblemIds.has(submission.problem_id)) {
            solvedProblemIds.add(submission.problem_id)
            solvedProblems.push({
              ...submission.problems,
              solvedAt: submission.submitted_at,
              attempts: submissions.filter(s => s.problem_id === submission.problem_id).length
            })
          }
        })

        // Get attempted but not solved problems
        attemptedProblemIds.forEach(problemId => {
          if (!solvedProblemIds.has(problemId)) {
            const problemSubmissions = submissions.filter(s => s.problem_id === problemId)
            const problem = problemSubmissions[0]?.problems
            if (problem) {
              attemptedProblems.push({
                ...problem,
                attempts: problemSubmissions.length,
                lastAttempt: problemSubmissions[0].submitted_at
              })
            }
          }
        })

        const totalAttempts = submissions?.length || 0
        const correctSubmissions = submissions?.filter(s => s.is_correct).length || 0
        const successRate = totalAttempts > 0 ? (correctSubmissions / totalAttempts) * 100 : 0

        setProgress({
          solvedProblems: solvedProblems.sort((a, b) => new Date(b.solvedAt) - new Date(a.solvedAt)),
          attemptedProblems: attemptedProblems.sort((a, b) => new Date(b.lastAttempt) - new Date(a.lastAttempt)),
          totalAttempts,
          successRate: Math.round(successRate * 100) / 100,
          loading: false,
          error: null
        })

      } catch (err) {
        console.error('Error fetching user progress:', err)
        setProgress(prev => ({
          ...prev,
          loading: false,
          error: err.message || 'Failed to fetch progress'
        }))
      }
    }

    // Initial fetch
    fetchProgress()

    // Set up real-time subscription for progress updates
    const setupSubscription = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      subscription = supabase
        .channel(`user_progress_${user.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'submissions',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            console.log('New submission detected, updating progress:', payload)
            fetchProgress()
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
  }, [])

  return progress
}