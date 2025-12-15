import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useProblem } from '../hooks/useProblems'
import { useSubmissionStats, validateFlagFormat } from '../hooks/useSubmissionSystem'
import { useSubmissionWithToast } from '../hooks/useSubmissionWithToast'
import { useUserSubmissions } from '../hooks/useSubmissionSystem'
import { useAuth } from '../hooks/useAuth'
import { useErrorHandler } from '../hooks/useErrorHandler'
import { useFileDownload } from '../hooks/useFileDownload'
import LoadingSpinner from '../components/Loading/LoadingSpinner'
import LoadingSkeleton from '../components/Loading/LoadingSkeleton'
import './ProblemDetail.css'

const ProblemDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { handleError } = useErrorHandler()
  const { problem, loading, error } = useProblem(id)
  const { submitFlag, loading: submitting, error: submitError, success, resetSubmission } = useSubmissionWithToast()
  const { hasCorrectSubmission, attemptCount, submissions } = useUserSubmissions(id)
  const submissionStats = useSubmissionStats(id)
  const { downloadFile, loading: downloadLoading, error: downloadError } = useFileDownload()
  
  const [flag, setFlag] = useState('')
  const [showSubmissions, setShowSubmissions] = useState(false)
  const [validationError, setValidationError] = useState('')
  const [validationWarning, setValidationWarning] = useState('')

  useEffect(() => {
    // Reset submission state when component mounts or problem changes
    resetSubmission()
  }, [id, resetSubmission])

  // Handle flag input changes with real-time validation
  const handleFlagChange = (e) => {
    const newFlag = e.target.value
    setFlag(newFlag)
    
    // Clear previous validation messages
    setValidationError('')
    setValidationWarning('')
    
    // Perform real-time validation
    if (newFlag.trim()) {
      const validation = validateFlagFormat(newFlag)
      if (!validation.isValid) {
        setValidationError(validation.error)
      } else if (validation.warning) {
        setValidationWarning(validation.warning)
      }
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Clear validation messages
    setValidationError('')
    setValidationWarning('')
    
    if (!flag.trim()) {
      setValidationError('Flag cannot be empty')
      return
    }

    // Check submission cooldown
    if (!submissionStats.canSubmit) {
      setValidationError(`Please wait ${submissionStats.cooldownRemaining} seconds before submitting again`)
      return
    }

    // Final validation before submission
    const validation = validateFlagFormat(flag)
    if (!validation.isValid) {
      setValidationError(validation.error)
      return
    }

    const result = await submitFlag(id, flag)
    if (result.success) {
      setFlag('')
      // Show success message with points earned
      // Success handled by toast notification
    }
  }

  const handleBackClick = () => {
    try {
      navigate('/problems')
    } catch (error) {
      handleError(error, { action: 'navigate back to problems' })
    }
  }

  // Handle errors
  if (error) {
    handleError(new Error(error), { action: 'load problem details' })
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

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString()
  }

  if (loading) {
    return (
      <div className="problem-detail">
        <div className="problem-detail-header">
          <LoadingSkeleton width="150px" height="40px" borderRadius="6px" />
          <div className="problem-meta">
            <LoadingSkeleton width="100px" height="30px" borderRadius="15px" />
            <LoadingSkeleton width="80px" height="30px" borderRadius="15px" />
          </div>
        </div>
        
        <div className="problem-content">
          <div className="problem-header-info">
            <LoadingSkeleton width="60%" height="40px" />
            <LoadingSkeleton width="120px" height="30px" />
          </div>
          
          <div className="problem-description">
            <LoadingSkeleton width="100px" height="24px" />
            <LoadingSkeleton count={4} height="20px" spacing="8px" />
          </div>
          
          <div className="submission-section">
            <LoadingSkeleton width="120px" height="24px" />
            <LoadingSkeleton width="100%" height="50px" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !problem) {
    return (
      <div className="error-container">
        <div className="error-icon">⚠️</div>
        <h3>Problem Not Found</h3>
        <p>{error || 'The requested problem could not be found.'}</p>
        <button onClick={handleBackClick} className="back-button">
          Back to Problems
        </button>
      </div>
    )
  }

  return (
    <div className="problem-detail">
      <div className="problem-detail-header">
        <button onClick={handleBackClick} className="back-button">
          ← Back to Problems
        </button>
        
        <div className="problem-meta">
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
      </div>

      <div className="problem-content">
        <div className="problem-header-info">
          <h1 className="problem-title">{problem.title}</h1>
          <div className="problem-points">
            <span className="points-icon">⭐</span>
            <span className="points-text">{problem.points} points</span>
          </div>
        </div>

        {hasCorrectSubmission && (
          <div className="solved-banner">
            <span className="solved-icon">✅</span>
            <span className="solved-text">Problem Solved!</span>
            <span className="solved-points">+{problem.points} points</span>
          </div>
        )}

        <div className="problem-description">
          <h3>Description</h3>
          <div className="description-content">
            {problem.description.split('\n').map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </div>

        {problem.website_url && (
          <div className="problem-resources">
            <h3>Resources</h3>
            <div className="resource-item">
              <span className="resource-icon">🌐</span>
              <a 
                href={problem.website_url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="resource-link"
              >
                Challenge Website
              </a>
            </div>
          </div>
        )}

        {problem.file_attachments && problem.file_attachments.length > 0 && (
          <div className="problem-attachments">
            <h3>Attachments</h3>
            <div className="attachments-list">
              {problem.file_attachments.map((file, index) => (
                <div key={index} className="attachment-item">
                  <span className="attachment-icon">📎</span>
                  <button 
                    onClick={() => downloadFile(file.url, file.name)}
                    className="attachment-link"
                    disabled={downloadLoading}
                    title={`Download ${file.name}`}
                  >
                    {file.name}
                  </button>
                  <span className="attachment-size">({file.size} bytes)</span>
                </div>
              ))}
            </div>
            {downloadError && (
              <div className="error-message">
                Error downloading file: {downloadError}
              </div>
            )}
          </div>
        )}

        {problem.tags && problem.tags.length > 0 && (
          <div className="problem-tags">
            <h3>Tags</h3>
            <div className="tags-list">
              {problem.tags.map((tag, index) => (
                <span key={index} className="problem-tag">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="submission-section">
          <h3>Submit Flag</h3>
          
          {!hasCorrectSubmission ? (
            <form onSubmit={handleSubmit} className="submission-form">
              <div className="flag-input-group">
                <input
                  type="text"
                  value={flag}
                  onChange={handleFlagChange}
                  placeholder="Enter your flag here (e.g., CTF{example_flag})..."
                  className={`flag-input ${validationError ? 'error' : ''} ${validationWarning ? 'warning' : ''}`}
                  disabled={submitting || hasCorrectSubmission}
                />
                <button 
                  type="submit" 
                  className="submit-button"
                  disabled={
                    submitting || 
                    !flag.trim() || 
                    hasCorrectSubmission || 
                    !submissionStats.canSubmit ||
                    !!validationError
                  }
                >
                  {submitting ? (
                    <LoadingSpinner size="small" color="white" text="Submitting..." />
                  ) : !submissionStats.canSubmit ? (
                    `Wait ${submissionStats.cooldownRemaining}s`
                  ) : (
                    'Submit Flag'
                  )}
                </button>
              </div>
              
              {/* Validation messages */}
              {validationError && (
                <div className="validation-error">
                  <span className="error-icon">⚠️</span>
                  {validationError}
                </div>
              )}
              
              {validationWarning && (
                <div className="validation-warning">
                  <span className="warning-icon">💡</span>
                  {validationWarning}
                </div>
              )}
              
              {/* Submission feedback */}
              {submitError && (
                <div className="error-message">
                  <span className="error-icon">❌</span>
                  {submitError}
                </div>
              )}
              
              {success && (
                <div className="success-message">
                  <span className="success-icon">✅</span>
                  Correct! You've earned {problem.points} points!
                </div>
              )}

              {/* Submission rate limiting info */}
              {submissionStats.recentAttempts > 0 && (
                <div className="submission-info">
                  <span className="info-icon">ℹ️</span>
                  Recent attempts: {submissionStats.recentAttempts} (last 5 minutes)
                </div>
              )}
            </form>
          ) : (
            <div className="already-solved">
              <span className="solved-icon">✅</span>
              <span>You have already solved this problem!</span>
            </div>
          )}

          {attemptCount > 0 && (
            <div className="submission-stats">
              <div className="stats-header">
                <span>Attempts: {attemptCount}</span>
                <button 
                  onClick={() => setShowSubmissions(!showSubmissions)}
                  className="toggle-submissions"
                >
                  {showSubmissions ? 'Hide' : 'Show'} Submission History
                </button>
              </div>
              
              {showSubmissions && (
                <div className="submissions-history">
                  {submissions.map((submission, index) => (
                    <div 
                      key={submission.id} 
                      className={`submission-item ${submission.is_correct ? 'correct' : 'incorrect'}`}
                    >
                      <span className="submission-status">
                        {submission.is_correct ? '✅' : '❌'}
                      </span>
                      <span className="submission-flag">{submission.submitted_flag}</span>
                      <span className="submission-time">
                        {formatDate(submission.submitted_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ProblemDetail