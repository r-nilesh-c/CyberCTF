import React from 'react'
import './LoadingSkeleton.css'

const LoadingSkeleton = ({ 
  width = '100%', 
  height = '20px', 
  borderRadius = '4px',
  className = '',
  count = 1,
  spacing = '8px'
}) => {
  const skeletons = Array.from({ length: count }, (_, index) => (
    <div
      key={index}
      className={`loading-skeleton ${className}`}
      style={{
        width,
        height,
        borderRadius,
        marginBottom: index < count - 1 ? spacing : 0
      }}
    />
  ))

  return count === 1 ? skeletons[0] : <div className="loading-skeleton__group">{skeletons}</div>
}

// Predefined skeleton components for common use cases
export const SkeletonText = ({ lines = 3, ...props }) => (
  <LoadingSkeleton count={lines} height="16px" {...props} />
)

export const SkeletonCard = () => (
  <div className="loading-skeleton__card">
    <LoadingSkeleton height="200px" borderRadius="8px" className="loading-skeleton__card-image" />
    <div className="loading-skeleton__card-content">
      <LoadingSkeleton height="24px" width="80%" className="loading-skeleton__card-title" />
      <LoadingSkeleton count={2} height="16px" spacing="4px" className="loading-skeleton__card-text" />
      <LoadingSkeleton height="20px" width="60%" className="loading-skeleton__card-meta" />
    </div>
  </div>
)

export const SkeletonTable = ({ rows = 5, columns = 4 }) => (
  <div className="loading-skeleton__table">
    {/* Header */}
    <div className="loading-skeleton__table-row">
      {Array.from({ length: columns }, (_, i) => (
        <LoadingSkeleton key={i} height="20px" className="loading-skeleton__table-cell" />
      ))}
    </div>
    {/* Rows */}
    {Array.from({ length: rows }, (_, rowIndex) => (
      <div key={rowIndex} className="loading-skeleton__table-row">
        {Array.from({ length: columns }, (_, colIndex) => (
          <LoadingSkeleton key={colIndex} height="16px" className="loading-skeleton__table-cell" />
        ))}
      </div>
    ))}
  </div>
)

export default LoadingSkeleton