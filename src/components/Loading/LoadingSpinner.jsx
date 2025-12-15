import React from 'react'
import './LoadingSpinner.css'

const LoadingSpinner = ({ 
  size = 'medium', 
  color = 'primary', 
  text = null,
  overlay = false,
  className = '',
  ariaLabel = 'Loading'
}) => {
  const spinnerClass = `loading-spinner loading-spinner--${size} loading-spinner--${color} ${className}`
  
  const spinner = (
    <div 
      className={spinnerClass}
      role="status"
      aria-label={ariaLabel}
      aria-live="polite"
    >
      <div className="loading-spinner__circle" aria-hidden="true">
        <div className="loading-spinner__path"></div>
      </div>
      {text && (
        <div className="loading-spinner__text" aria-hidden="true">
          {text}
        </div>
      )}
      <span className="sr-only">{text || ariaLabel}</span>
    </div>
  )

  if (overlay) {
    return (
      <div 
        className="loading-spinner__overlay"
        role="dialog"
        aria-modal="true"
        aria-label="Loading content"
      >
        {spinner}
      </div>
    )
  }

  return spinner
}

export default LoadingSpinner