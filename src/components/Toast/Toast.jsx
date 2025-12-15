import React, { useState, useEffect } from 'react'
import { useToast } from '../../contexts/ToastContext'
import './Toast.css'

const Toast = ({ toast }) => {
  const { removeToast } = useToast()
  const [isVisible, setIsVisible] = useState(false)
  const [isExiting, setIsExiting] = useState(false)

  useEffect(() => {
    // Trigger entrance animation
    const timer = setTimeout(() => setIsVisible(true), 10)
    return () => clearTimeout(timer)
  }, [])

  const handleClose = () => {
    setIsExiting(true)
    setTimeout(() => {
      removeToast(toast.id)
    }, 300) // Match CSS transition duration
  }

  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return '✅'
      case 'error':
        return '❌'
      case 'warning':
        return '⚠️'
      case 'info':
      default:
        return 'ℹ️'
    }
  }

  const getProgressBarDuration = () => {
    if (toast.persistent) return null
    return `${toast.duration}ms`
  }

  return (
    <div 
      className={`toast toast--${toast.type} ${isVisible ? 'toast--visible' : ''} ${isExiting ? 'toast--exiting' : ''}`}
      role="alert"
      aria-live="polite"
    >
      <div className="toast__content">
        <div className="toast__icon">
          {getIcon()}
        </div>
        <div className="toast__message">
          {toast.message}
        </div>
        <button 
          className="toast__close"
          onClick={handleClose}
          aria-label="Close notification"
        >
          ×
        </button>
      </div>
      
      {!toast.persistent && (
        <div 
          className="toast__progress"
          style={{ 
            animationDuration: getProgressBarDuration(),
            animationPlayState: isExiting ? 'paused' : 'running'
          }}
        />
      )}
    </div>
  )
}

export default Toast