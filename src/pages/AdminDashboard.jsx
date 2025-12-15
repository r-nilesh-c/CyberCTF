import { useAuth } from '../hooks/useAuth'
import { useLeaderboard } from '../hooks/useLeaderboard'
import { useErrorHandler } from '../hooks/useErrorHandler'
import { useToast } from '../contexts/ToastContext'
import { Leaderboard } from '../components/Leaderboard/Leaderboard'
import LoadingSpinner from '../components/Loading/LoadingSpinner'
import './AdminDashboard.css'

const AdminDashboard = () => {
  const { profile } = useAuth()
  const { leaderboard, loading } = useLeaderboard()
  const { handleError } = useErrorHandler()
  const { showSuccess, showError } = useToast()

  const exportLeaderboard = () => {
    try {
      if (!leaderboard || leaderboard.length === 0) {
        showError('No leaderboard data to export')
        return
      }

    // Create CSV content
    const headers = ['Rank', 'Username', 'Total Score', 'Problems Solved', 'Last Submission']
    const csvContent = [
      headers.join(','),
      ...leaderboard.map(entry => [
        entry.rank,
        `"${entry.username}"`, // Quote username in case it contains commas
        entry.total_score,
        entry.problems_solved,
        entry.last_submission ? new Date(entry.last_submission).toISOString() : 'Never'
      ].join(','))
    ].join('\n')

      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `ctf-leaderboard-${new Date().toISOString().split('T')[0]}.csv`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      showSuccess('Leaderboard exported successfully as CSV')
    } catch (error) {
      handleError(error, { action: 'export leaderboard as CSV' })
    }
  }

  const exportJSON = () => {
    try {
      if (!leaderboard || leaderboard.length === 0) {
        showError('No leaderboard data to export')
        return
      }

    const exportData = {
      exportDate: new Date().toISOString(),
      totalParticipants: leaderboard.length,
      leaderboard: leaderboard.map(entry => ({
        rank: entry.rank,
        username: entry.username,
        userId: entry.user_id,
        totalScore: entry.total_score,
        problemsSolved: entry.problems_solved,
        lastSubmission: entry.last_submission
      }))
    }

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `ctf-leaderboard-${new Date().toISOString().split('T')[0]}.json`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      showSuccess('Leaderboard exported successfully as JSON')
    } catch (error) {
      handleError(error, { action: 'export leaderboard as JSON' })
    }
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="admin-welcome">
          Welcome to the admin panel, <span className="admin-name">{profile?.username || 'Administrator'}</span>!
        </p>
      </div>
      
      <div className="admin-content">
        <div className="leaderboard-section">
          <div className="leaderboard-admin-header">
            <h2>Competition Leaderboard</h2>
            <div className="admin-controls">
              <div className="export-controls">
                <button 
                  onClick={exportLeaderboard}
                  disabled={loading || !leaderboard?.length}
                  className="export-btn csv-export"
                  title="Export leaderboard as CSV"
                >
                  📊 Export CSV
                </button>
                <button 
                  onClick={exportJSON}
                  disabled={loading || !leaderboard?.length}
                  className="export-btn json-export"
                  title="Export leaderboard as JSON"
                >
                  📄 Export JSON
                </button>
              </div>
              {leaderboard && (
                <div className="leaderboard-stats">
                  <span className="stat-item">
                    <span className="stat-label">Total Participants:</span>
                    <span className="stat-value">{leaderboard.length}</span>
                  </span>
                  <span className="stat-item">
                    <span className="stat-label">Active Players:</span>
                    <span className="stat-value">
                      {leaderboard.filter(entry => entry.total_score > 0).length}
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>
          <Leaderboard />
        </div>
      </div>
      
      
    </div>
  )
}

export default AdminDashboard