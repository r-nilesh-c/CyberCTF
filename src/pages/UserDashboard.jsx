import { useAuth } from '../hooks/useAuth'
import { useUserScore, useUserProgress } from '../hooks/useScoreSystem'
import { useErrorHandler } from '../hooks/useErrorHandler'
import LoadingSpinner from '../components/Loading/LoadingSpinner'
import LoadingSkeleton from '../components/Loading/LoadingSkeleton'
import './UserDashboard.css'

const UserDashboard = () => {
  const { user, profile } = useAuth()
  const { handleError } = useErrorHandler()
  const { totalScore, problemsSolved, loading: scoreLoading, error: scoreError } = useUserScore()
  const { solvedProblems, attemptedProblems, totalAttempts, successRate, loading: progressLoading } = useUserProgress()

  // Handle errors
  if (scoreError) {
    handleError(new Error(scoreError), { action: 'load user score' })
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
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
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1 className="page-title">User Dashboard</h1>
        <p className="page-subtitle">Track your progress and achievements</p>
      </div>
      
      <div className="dashboard-grid">
        <div className="dashboard-card profile-card">
          <div className="card-header">
            <div className="card-icon">👤</div>
            <h3>Profile Information</h3>
          </div>
          <div className="card-content">
            {scoreLoading ? (
              <div className="loading-content">
                <div className="spinner-small"></div>
                <span>Loading profile...</span>
              </div>
            ) : scoreError ? (
              <div className="error-content">
                <span className="error-icon">⚠️</span>
                <span>Error loading profile data</span>
              </div>
            ) : (
              <>
                <div className="profile-item">
                  <span className="label">Username:</span>
                  <span className="value">{profile?.username || 'Not set'}</span>
                </div>
                <div className="profile-item">
                  <span className="label">Email:</span>
                  <span className="value">{user?.email}</span>
                </div>
                <div className="profile-item">
                  <span className="label">Total Score:</span>
                  <span className="value score">{totalScore}</span>
                </div>
                <div className="profile-item">
                  <span className="label">Problems Solved:</span>
                  <span className="value solved">{problemsSolved}</span>
                </div>

              </>
            )}
          </div>
        </div>
        
        <div className="dashboard-card activity-card">
          <div className="card-header">
            <div className="card-icon">📊</div>
            <h3>Recent Activity</h3>
          </div>
          <div className="card-content">
            {progressLoading ? (
              <div className="loading-content">
                <div className="spinner-small"></div>
                <span>Loading activity...</span>
              </div>
            ) : (
              <>
                {solvedProblems.length > 0 ? (
                  <div className="activity-list">
                    <h4 className="activity-section-title">Recently Solved</h4>
                    {solvedProblems.slice(0, 5).map((problem) => (
                      <div key={problem.id} className="activity-item solved">
                        <div className="activity-icon">✅</div>
                        <div className="activity-details">
                          <div className="activity-title">{problem.title}</div>
                          <div className="activity-meta">
                            <span className="activity-points">+{problem.points} points</span>
                            <span className="activity-time">{formatDate(problem.solvedAt)}</span>
                          </div>
                        </div>
                        <div className="activity-category">
                          <span className="category-icon">{getCategoryIcon(problem.category)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <span className="empty-icon">🎯</span>
                    <p>No problems solved yet. Start solving challenges to see your progress here!</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
        
        <div className="dashboard-card stats-card">
          <div className="card-header">
            <div className="card-icon">📈</div>
            <h3>Statistics</h3>
          </div>
          <div className="card-content">
            {progressLoading ? (
              <div className="loading-content">
                <div className="spinner-small"></div>
                <span>Loading statistics...</span>
              </div>
            ) : (
              <div className="stats-grid">
                <div className="stat-item">
                  <div className="stat-value">{totalAttempts}</div>
                  <div className="stat-label">Total Attempts</div>
                </div>
                <div className="stat-item">
                  <div className="stat-value">{successRate}%</div>
                  <div className="stat-label">Success Rate</div>
                </div>
                <div className="stat-item">
                  <div className="stat-value">{attemptedProblems.length}</div>
                  <div className="stat-label">Problems Attempted</div>
                </div>
                <div className="stat-item">
                  <div className="stat-value">{problemsSolved}</div>
                  <div className="stat-label">Problems Solved</div>
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Problems in Progress */}
        {attemptedProblems.length > 0 && (
          <div className="dashboard-card progress-card">
            <div className="card-header">
              <div className="card-icon">🔄</div>
              <h3>Problems in Progress</h3>
            </div>
            <div className="card-content">
              <div className="progress-list">
                {attemptedProblems.slice(0, 5).map((problem) => (
                  <div key={problem.id} className="progress-item">
                    <div className="progress-details">
                      <div className="progress-title">{problem.title}</div>
                      <div className="progress-meta">
                        <span className="progress-attempts">{problem.attempts} attempts</span>
                        <span className="progress-time">Last: {formatDate(problem.lastAttempt)}</span>
                      </div>
                    </div>
                    <div className="progress-info">
                      <div 
                        className="progress-difficulty"
                        style={{ backgroundColor: getDifficultyColor(problem.difficulty) }}
                      >
                        {problem.difficulty}
                      </div>
                      <div className="progress-points">{problem.points}pts</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default UserDashboard