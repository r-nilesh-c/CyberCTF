import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

// Custom hook to fetch all active problems
export const useProblems = () => {
  const [problems, setProblems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let subscription

    const fetchProblems = async () => {
      try {
        setLoading(true)
        setError(null)

        const { data, error: fetchError } = await supabase
          .from('problems')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: true })

        if (fetchError) {
          throw fetchError
        }

        setProblems(data || [])
      } catch (err) {
        console.error('Error fetching problems:', err)
        setError(err.message || 'Failed to fetch problems')
      } finally {
        setLoading(false)
      }
    }

    // Initial fetch
    fetchProblems()

    // Set up real-time subscription for problem updates
    subscription = supabase
      .channel('problems_channel')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'problems',
          filter: 'is_active=eq.true'
        },
        (payload) => {
          console.log('Problem update received:', payload)
          
          if (payload.eventType === 'INSERT') {
            setProblems(prev => [...prev, payload.new])
          } else if (payload.eventType === 'UPDATE') {
            setProblems(prev => 
              prev.map(problem => 
                problem.id === payload.new.id ? payload.new : problem
              )
            )
          } else if (payload.eventType === 'DELETE') {
            setProblems(prev => 
              prev.filter(problem => problem.id !== payload.old.id)
            )
          }
        }
      )
      .subscribe()

    // Cleanup subscription on unmount
    return () => {
      if (subscription) {
        supabase.removeChannel(subscription)
      }
    }
  }, [])

  return { problems, loading, error, refetch: () => fetchProblems() }
}

// Custom hook to fetch a single problem by ID
export const useProblem = (problemId) => {
  const [problem, setProblem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!problemId) {
      setLoading(false)
      return
    }

    let subscription

    const fetchProblem = async () => {
      try {
        setLoading(true)
        setError(null)

        const { data, error: fetchError } = await supabase
          .from('problems')
          .select('*')
          .eq('id', problemId)
          .eq('is_active', true)
          .single()

        if (fetchError) {
          throw fetchError
        }

        setProblem(data)
      } catch (err) {
        console.error('Error fetching problem:', err)
        setError(err.message || 'Failed to fetch problem')
      } finally {
        setLoading(false)
      }
    }

    // Initial fetch
    fetchProblem()

    // Set up real-time subscription for this specific problem
    subscription = supabase
      .channel(`problem_${problemId}_channel`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'problems',
          filter: `id=eq.${problemId}`
        },
        (payload) => {
          console.log('Problem update received:', payload)
          setProblem(payload.new)
        }
      )
      .subscribe()

    return () => {
      if (subscription) {
        supabase.removeChannel(subscription)
      }
    }
  }, [problemId])

  return { problem, loading, error }
}

// Custom hook for filtering problems by category and difficulty
export const useFilteredProblems = () => {
  const { problems, loading, error } = useProblems()
  const [filteredProblems, setFilteredProblems] = useState([])
  const [filters, setFilters] = useState({
    category: '',
    difficulty: ''
  })

  useEffect(() => {
    let filtered = problems

    if (filters.category) {
      filtered = filtered.filter(problem => 
        problem.category?.toLowerCase() === filters.category.toLowerCase()
      )
    }

    if (filters.difficulty) {
      filtered = filtered.filter(problem => 
        problem.difficulty?.toLowerCase() === filters.difficulty.toLowerCase()
      )
    }

    setFilteredProblems(filtered)
  }, [problems, filters])

  const updateFilters = (newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
  }

  const clearFilters = () => {
    setFilters({ category: '', difficulty: '' })
  }

  // Get unique categories and difficulties for filter options
  const categories = [...new Set(problems.map(p => p.category).filter(Boolean))]
  const difficulties = [...new Set(problems.map(p => p.difficulty).filter(Boolean))]

  return {
    problems: filteredProblems,
    loading,
    error,
    filters,
    updateFilters,
    clearFilters,
    categories,
    difficulties
  }
}
// Custom hook for submitting flags
export const useSubmitFlag = () => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  const submitFlag = async (problemId, flag) => {
    try {
      setLoading(true)
      setError(null)
      setSuccess(false)

      // Get the current user
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError || !user) {
        throw new Error('User not authenticated')
      }

      // First, get the problem to check the correct flag
      const { data: problem, error: problemError } = await supabase
        .from('problems')
        .select('flag, points')
        .eq('id', problemId)
        .single()

      if (problemError) {
        throw problemError
      }

      const isCorrect = flag.trim() === problem.flag.trim()

      // Insert the submission
      const { error: submissionError } = await supabase
        .from('submissions')
        .insert({
          user_id: user.id,
          problem_id: problemId,
          submitted_flag: flag,
          is_correct: isCorrect
        })

      if (submissionError) {
        throw submissionError
      }

      setSuccess(isCorrect)
      
      if (!isCorrect) {
        setError('Incorrect flag. Please try again.')
      }

      return { success: isCorrect, points: isCorrect ? problem.points : 0 }
    } catch (err) {
      console.error('Error submitting flag:', err)
      setError(err.message || 'Failed to submit flag')
      return { success: false, points: 0 }
    } finally {
      setLoading(false)
    }
  }

  const resetSubmission = () => {
    setError(null)
    setSuccess(false)
  }

  return {
    submitFlag,
    loading,
    error,
    success,
    resetSubmission
  }
}

// Custom hook to get user's submissions for a specific problem
export const useUserSubmissions = (problemId) => {
  const [submissions, setSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!problemId) {
      setLoading(false)
      return
    }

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

    fetchSubmissions()
  }, [problemId])

  const hasCorrectSubmission = submissions.some(sub => sub.is_correct)
  const attemptCount = submissions.length

  return {
    submissions,
    loading,
    error,
    hasCorrectSubmission,
    attemptCount
  }
}