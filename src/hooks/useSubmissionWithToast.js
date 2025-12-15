import { useCallback } from 'react'
import { useSubmitFlag } from './useSubmissionSystem'
import { useToast } from '../contexts/ToastContext'
import { useScore } from '../contexts/ScoreContext'
import { useErrorHandler } from './useErrorHandler'

export const useSubmissionWithToast = () => {
  const { submitFlag, loading, error, success, lastSubmission, resetSubmission } = useSubmitFlag()
  const { showSuccess, showError, showWarning } = useToast()
  const { addPoints, refreshScore } = useScore()
  const { handleError } = useErrorHandler()

  const submitFlagWithToast = useCallback(async (problemId, flag) => {
    try {
      const result = await submitFlag(problemId, flag)
      
      if (result.success) {
        // Immediately update the score in the UI for instant feedback
        addPoints(result.points)
        
        // Also refresh from database to ensure accuracy
        setTimeout(() => refreshScore(), 1000)
        
        showSuccess(
          `🎉 Correct! You earned ${result.points} points for "${result.problemTitle}"`,
          { duration: 6000 }
        )
      } else if (result.error) {
        // Don't show toast for submission errors as they're already handled by the hook
        // The error state will be displayed in the UI
      }
      
      return result
    } catch (err) {
      handleError(err, { action: 'submit flag' })
      return { success: false, points: 0, error: err.message }
    }
  }, [submitFlag, showSuccess, addPoints, refreshScore, handleError])

  const resetSubmissionWithToast = useCallback(() => {
    resetSubmission()
  }, [resetSubmission])

  return {
    submitFlag: submitFlagWithToast,
    loading,
    error,
    success,
    lastSubmission,
    resetSubmission: resetSubmissionWithToast
  }
}