import React, { createContext, useContext, useState, useCallback } from 'react'

const ToastContext = createContext()

export const useToast = () => {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((message, type = 'info', options = {}) => {
    const id = Date.now().toString(36) + Math.random().toString(36).substr(2)
    const duration = options.duration || (type === 'error' ? 6000 : 4000)
    const persistent = options.persistent || false

    const toast = {
      id,
      message,
      type, // 'success', 'error', 'warning', 'info'
      duration,
      persistent,
      timestamp: Date.now()
    }

    setToasts(prev => [...prev, toast])

    // Auto-remove toast after duration (unless persistent)
    if (!persistent) {
      setTimeout(() => {
        removeToast(id)
      }, duration)
    }

    return id
  }, [])

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id))
  }, [])

  const clearAllToasts = useCallback(() => {
    setToasts([])
  }, [])

  // Convenience methods
  const showSuccess = useCallback((message, options) => {
    return addToast(message, 'success', options)
  }, [addToast])

  const showError = useCallback((message, options) => {
    return addToast(message, 'error', options)
  }, [addToast])

  const showWarning = useCallback((message, options) => {
    return addToast(message, 'warning', options)
  }, [addToast])

  const showInfo = useCallback((message, options) => {
    return addToast(message, 'info', options)
  }, [addToast])

  const value = {
    toasts,
    addToast,
    removeToast,
    clearAllToasts,
    showSuccess,
    showError,
    showWarning,
    showInfo
  }

  return (
    <ToastContext.Provider value={value}>
      {children}
    </ToastContext.Provider>
  )
}