import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

// Flag format validation patterns
const FLAG_PATTERNS = {
  // Common CTF flag formats
  standard: /^[A-Za-z0-9_]+\{[A-Za-z0-9_\-!@#$%^&*()+={}[\]|\\:";'<>?,./~`\s]+\}$/,
  // More flexible pattern for various flag formats
  flexible: /^[A-Za-z0-9_]+\{.+\}$/,
  // Simple validation - just check for basic structure
  basic: /\{.+\}/
}

// Client-side flag format validation
export const validateFlagFormat = (flag) => {
  if (!flag || typeof flag !== 'string') {
    return { isValid: false, error: 'Flag cannot be empty' }
  }

  const trimmedFlag = flag.trim()
  
  if (trimmedFlag.length === 0) {
    return { isValid: false, error: 'Flag cannot be empty' }
  }

  if (trimmedFlag.length > 500) {
    return { isValid: false, error: 'Flag is too long (max 500 characters)' }
  }

  // Check for basic flag structure
  if (!FLAG_PATTERNS.basic.test(trimmedFlag)) {
    return { isValid: false, error: 'Flag must contain curly braces {}' }
  }

  // Check for more standard format (optional warning)
  if (!FLAG_PATTERNS.flexible.test(trimmedFlag)) {
    return { 
      isValid: true, 
      warning: 'Flag format may be incorrect. Expected format: prefix{content}' 
    }
  }

  return { isValid: true }
}

// Enhanced submission hook with validation and duplicate handling
export const useSubmitFlag = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  const [lastSubmission, setLastSubmission] = useState(null)

  const submitFlag = useCallback(async (problemId, flag) => {
    try {
      setLoading(true)
      setError(null)
      setSuccess(false)

      // Client-side validation
      const validation = validateFlagFormat(flag)
      if (!validation.isValid) {
        throw new Error(validation.error)
      }

      // Get the current user
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError || !user) {
        throw new Error('User not authenticated')
      }

      // Check for existing correct submission (prevent duplicate correct submissions)
      const { data: existingCorrect, error: checkError } = await supabase
        .from('submissions')
        .select('id, is_correct')
        .eq('user_id', user.id)
        .eq('problem_id', problemId)
        .eq('is_correct', true)
        .limit(1)

      if (checkError) {
        throw checkError
      }

      if (existingCorrect && existingCorrect.length > 0) {
        throw new Error('You have already solved this problem')
      }

      // Check for recent duplicate submissions (within last 30 seconds)
      const thirtySecondsAgo = new Date(Date.now() - 30000).toISOString()
      const { data: recentSubmissions, error: recentError } = await supabase
        .from('submissions')
        .select('submitted_flag, submitted_at')
        .eq('user_id', user.id)
        .eq('problem_id', problemId)
        .gte('submitted_at', thirtySecondsAgo)
        .order('submitted_at', { ascending: false })
        .limit(5)

      if (recentError) {
        throw recentError
      }

      // Check for exact duplicate in recent submissions
      const trimmedFlag = flag.trim()
      const isDuplicate = recentSubmissions?.some(
        sub => sub.submitted_flag.trim() === trimmedFlag
      )

      if (isDuplicate) {
        throw new Error('You recently submitted this exact flag. Please wait before trying again.')
      }

      // Get the problem to check the correct flag
      const { data: problem, error: problemError } = await supabase
        .from('problems')
        .select('flag, points, title')
        .eq('id', problemId)
        .single()

      if (problemError) {
        throw problemError
      }

      const isCorrect = trimmedFlag === problem.flag.trim()

      // Insert the submission
      const { data: submissionData, error: submissionError } = await supabase
        .from('submissions')
        .insert({
          user_id: user.id,
          problem_id: problemId,
          submitted_flag: trimmedFlag,
          is_correct: isCorrect,
        })
        .select()
        .single()

      if (submissionError) {
        throw submissionError
      }

      setLastSubmission(submissionData)
      setSuccess(isCorrect)

      if (!isCorrect) {
        setError('Incorrect flag. Please try again.')
      }

      return { 
        success: isCorrect, 
        points: isCorrect ? problem.points : 0,
        submission: submissionData,
        problemTitle: problem.title
      }
    } catch (err) {
      console.error('Error submitting flag:', err)
      setError(err.message || 'Failed to submit flag')
      return { success: false, points: 0, error: err.message }
    } finally {
      setLoading(false)
    }
  }, [])

  const resetSubmission = useCallback(() => {
    setError(null)
    setSuccess(false)
    setLastSubmission(null)
  }, [])

  return {
    submitFlag,
    loading,
    error,
    success,
    lastSubmission,
    resetSubmission,
  }
}

// Hook to get user's submissions for a specific problem with real-time updates
export const useUserSubmissions = (problemId) => {
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!problemId) {
      setLoading(false)
      return
    }

    let subscription

    const fetchSubmissions = async () => {
      try {
        setLoading(true)
        setError(null)

        const { data: { user }, error: userError } = await supabase.auth.getUser()
        if (userError || !user) {
          throw new Error('User not authenticated')
        }

        const { data, error: fetchError } = await supabase
          .from('submissions')
          .select('*')
          .eq('user_id', user.id)
          .eq('problem_id', problemId)
          .order('submitted_at', { ascending: false })

        if (fetchError) {
          throw fetchError
        }

        setSubmissions(data || [])
      } catch (err) {
        console.error('Error fetching submissions:', err)
        setError(err.message || 'Failed to fetch submissions')
      } finally {
        setLoading(false)
      }
    }

    // Initial fetch
    fetchSubmissions()

    // Set up real-time subscription for new submissions
    const setupSubscription = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      subscription = supabase
        .channel(`submissions_${problemId}_${user.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'submissions',
            filter: `user_id=eq.${user.id} AND problem_id=eq.${problemId}`,
          },
          (payload) => {
            console.log('New submission received:', payload)
            setSubmissions(prev => [payload.new, ...prev])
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
  }, [problemId])

  const hasCorrectSubmission = submissions.some(sub => sub.is_correct)
  const attemptCount = submissions.length
  const lastSubmission = submissions[0] || null
  const correctSubmission = submissions.find(sub => sub.is_correct) || null

  return {
    submissions,
    loading,
    error,
    hasCorrectSubmission,
    attemptCount,
    lastSubmission,
    correctSubmission,
    refetch: () => {
      // Trigger a refetch by updating the effect dependency
      setLoading(true)
    }
  }
}

// Hook for submission statistics and rate limiting
export const useSubmissionStats = (problemId) => {
  const [stats, setStats] = useState({
    totalAttempts: 0,
    recentAttempts: 0,
    canSubmit: true,
    cooldownRemaining: 0
  })

  const { submissions } = useUserSubmissions(problemId)

  useEffect(() => {
    if (!submissions.length) {
      setStats({
        totalAttempts: 0,
        recentAttempts: 0,
        canSubmit: true,
        cooldownRemaining: 0
      })
      return
    }

    const now = new Date()
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000)
    const thirtySecondsAgo = new Date(now.getTime() - 30 * 1000)

    const recentAttempts = submissions.filter(
      sub => new Date(sub.submitted_at) > fiveMinutesAgo
    ).length

    const veryRecentAttempts = submissions.filter(
      sub => new Date(sub.submitted_at) > thirtySecondsAgo
    ).length

    const lastSubmissionTime = new Date(submissions[0].submitted_at)
    const timeSinceLastSubmission = now.getTime() - lastSubmissionTime.getTime()
    const cooldownTime = 10000 // 10 seconds cooldown

    const canSubmit = timeSinceLastSubmission > cooldownTime && veryRecentAttempts === 0
    const cooldownRemaining = Math.max(0, cooldownTime - timeSinceLastSubmission)

    setStats({
      totalAttempts: submissions.length,
      recentAttempts,
      canSubmit,
      cooldownRemaining: Math.ceil(cooldownRemaining / 1000)
    })
  }, [submissions])

  return stats
}