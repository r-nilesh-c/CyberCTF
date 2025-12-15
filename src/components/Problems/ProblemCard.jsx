import { useNavigate } from 'react-router-dom'
import { useUserSubmissions } from '../../hooks/useProblems'
import { useErrorHandler } from '../../hooks/useErrorHandler'
import LoadingSpinner from '../Loading/LoadingSpinner'
import './ProblemCard.css'

const ProblemCard = ({ problem }) => {
  const navigate = useNavigate()
  const { hasCorrectSubmission, attemptCount, loading, error } = useUserSubmissions(problem.id)
  const { handleError } = useErrorHandler()

  const handleCardClick = () => {
    try {
      navigate(`/problems/${problem.id}`)
    } catch (error) {
      handleError(error, { action: 'navigate to problem' })
    }
  }

  // Handle submission loading error
  if (error) {
    handleError(new Error(error), { action: 'load problem submissions' })
  }

  const getDifficultyColor = (difficulty) => {
    switch (difficulty?.toLowerCase()) {
      case 'easy':
        return '#4CAF50'
      case 'medium':
        return '#FF9800'
      case 'hard':
        return '#F44336'
      default:
        return '#757575'
    }
  }

  const getCategoryIcon = (category) => {
    switch (category?.toLowerCase()) {
      case 'web':
        return '🌐'
      case 'crypto':
        return '🔐'
      case 'forensics':
        return '🔍'
      case 'pwn':
        return '💥'
      case 'reverse':
        return '🔄'
      case 'misc':
        return '🎲'
      default:
        return '🎯'
    }
  }

  return (
    <div 
      className={`problem-card ${hasCorrectSubmission ? 'solved' : ''}`}
      onClick={handleCardClick}
    >
      <div className="problem-card-header">
        <div className="problem-category">
          <span className="category-icon">{getCategoryIcon(problem.category)}</span>
          <span className="category-text">{problem.category || 'General'}</span>
        </div>
        <div 
          className="problem-difficulty"
          style={{ backgroundColor: getDifficultyColor(problem.difficulty) }}
        >
          {problem.difficulty || 'Unknown'}
        </div>
      </div>

      <div className="problem-card-content">
        <h3 className="problem-title">{problem.title}</h3>
        <p className="problem-description">
          {problem.description.length > 150 
            ? `${problem.description.substring(0, 150)}...` 
            : problem.description
          }
        </p>
      </div>

      <div className="problem-card-footer">
        <div className="problem-points">
          <span className="points-icon">⭐</span>
          <span className="points-text">{problem.points} points</span>
        </div>
        
        <div className="problem-status">
          {loading ? (
            <LoadingSpinner size="small" />
          ) : hasCorrectSubmission ? (
            <span className="status-solved">✅ Solved</span>
          ) : attemptCount > 0 ? (
            <span className="status-attempted">🔄 {attemptCount} attempts</span>
          ) : (
            <span className="status-unsolved">🎯 New</span>
          )}
        </div>
      </div>

      {problem.tags && problem.tags.length > 0 && (
        <div className="problem-tags">
          {problem.tags.slice(0, 3).map((tag, index) => (
            <span key={index} className="problem-tag">
              {tag}
            </span>
          ))}
          {problem.tags.length > 3 && (
            <span className="problem-tag more-tags">
              +{problem.tags.length - 3} more
            </span>
          )}
        </div>
      )}

      {hasCorrectSubmission && (
        <div className="solved-overlay">
          <div className="solved-checkmark">✓</div>
        </div>
      )}
    </div>
  )
}

export default ProblemCard