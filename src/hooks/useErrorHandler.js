import { useCallback } from 'react'
import { useToast } from '../contexts/ToastContext'
import { useNetworkStatus } from './useNetworkStatus'

export const useErrorHandler = () => {
  const { showError, showWarning } = useToast()
  const { isOnline } = useNetworkStatus()

  const handleError = useCallback((error, context = {}) => {
    console.error('Error handled:', error, context)

    // Determine error type and appropriate message
    let message = 'An unexpected error occurred'
    let shouldShowToast = true
    let toastOptions = {}

    if (!isOnline) {
      message = 'You are currently offline. Please check your connection and try again.'
      toastOptions.persistent = true
    } else if (error?.message) {
      // Handle specific error types
      if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        message = 'Network error. Please check your connection and try again.'
      } else if (error.message.includes('401') || error.message.includes('Unauthorized')) {
        message = 'Your session has expired. Please log in again.'
      } else if (error.message.includes('403') || error.message.includes('Forbidden')) {
        message = 'You do not have permission to perform this action.'
      } else if (error.message.includes('404') || error.message.includes('Not Found')) {
        message = 'The requested resource was not found.'
      } else if (error.message.includes('500') || error.message.includes('Internal Server Error')) {
        message = 'Server error. Please try again later.'
      } else if (error.message.includes('timeout')) {
        message = 'Request timed out. Please try again.'
      } else {
        message = error.message
      }
    }

    // Add context information if available
    if (context.action) {
      message = `Failed to ${context.action}: ${message}`
    }

    if (shouldShowToast) {
      showError(message, toastOptions)
    }

    // Log error for debugging
    const errorReport = {
      message: error?.message || 'Unknown error',
      stack: error?.stack,
      context,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href,
      isOnline
    }

    console.group('🚨 Error Report')
    console.error('Message:', errorReport.message)
    console.error('Context:', errorReport.context)
    console.error('Stack:', errorReport.stack)
    console.error('Full Report:', errorReport)
    console.groupEnd()

    return errorReport
  }, [showError, isOnline])

  const handleWarning = useCallback((message, context = {}) => {
    console.warn('Warning:', message, context)
    showWarning(message)
  }, [showWarning])

  const handleAsyncError = useCallback(async (asyncFn, context = {}) => {
    try {
      return await asyncFn()
    } catch (error) {
      handleError(error, context)
      throw error // Re-throw so calling code can handle it if needed
    }
  }, [handleError])

  return {
    handleError,
    handleWarning,
    handleAsyncError
  }
}