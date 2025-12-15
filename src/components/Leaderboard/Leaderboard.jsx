import React, { useEffect, useRef } from 'react';
import { useLeaderboard } from '../../hooks/useLeaderboard';
import { useAuth } from '../../hooks/useAuth';
import './Leaderboard.css';

export function Leaderboard() {
  const { leaderboard, loading, error, lastUpdated, refreshLeaderboard } = useLeaderboard();
  const { user } = useAuth();
  const currentUserRowRef = useRef(null);

  if (loading) {
    return (
      <div className="leaderboard-container">
        <div className="leaderboard-header">
          <h2>Leaderboard</h2>
        </div>
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="leaderboard-container">
        <div className="leaderboard-header">
          <h2>Leaderboard</h2>
        </div>
        <div className="error-state">
          <p className="error-message">Error loading leaderboard: {error}</p>
          <button onClick={refreshLeaderboard} className="retry-button">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!leaderboard || leaderboard.length === 0) {
    return (
      <div className="leaderboard-container">
        <div className="leaderboard-header">
          <h2>Leaderboard</h2>
        </div>
        <div className="empty-state">
          <p>No participants yet. Be the first to solve a problem!</p>
        </div>
      </div>
    );
  }

  const formatLastSubmission = (timestamp) => {
    if (!timestamp) return 'Never';
    
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      const diffInMinutes = Math.floor((now - date) / (1000 * 60));
      return diffInMinutes < 1 ? 'Just now' : `${diffInMinutes}m ago`;
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays}d ago`;
    }
  };

  const getRankDisplay = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };

  const getCurrentUserRank = () => {
    if (!user || !leaderboard.length) return null;
    const userEntry = leaderboard.find(entry => entry.user_id === user.id);
    return userEntry ? userEntry.rank : null;
  };

  const scrollToCurrentUser = () => {
    if (currentUserRowRef.current) {
      currentUserRowRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }
  };

  return (
    <div className="leaderboard-container">
      <div className="leaderboard-header">
        <div className="header-content">
          <h2>Leaderboard</h2>
          {user && getCurrentUserRank() && (
            <div className="user-position-indicator">
              Your position: <span className="user-rank">{getRankDisplay(getCurrentUserRank())}</span>
              {leaderboard.length > 10 && (
                <button 
                  onClick={scrollToCurrentUser} 
                  className="scroll-to-user-button"
                  aria-label="Scroll to your position"
                >
                  📍 Find Me
                </button>
              )}
            </div>
          )}
        </div>
        <button onClick={refreshLeaderboard} className="refresh-button" aria-label="Refresh leaderboard">
          🔄 Refresh
        </button>
      </div>

      <div className="leaderboard-table-container">
        <table className="leaderboard-table" role="table" aria-label="Competition leaderboard">
          <thead>
            <tr>
              <th className="rank-column" scope="col">Rank</th>
              <th className="username-column" scope="col">Username</th>
              <th className="score-column" scope="col">Score</th>
              <th className="problems-column" scope="col">Problems</th>
              <th className="time-column" scope="col">Last Submission</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((entry) => {
              const isCurrentUser = user && entry.user_id === user.id;
              
              return (
                <tr 
                  key={entry.user_id} 
                  ref={isCurrentUser ? currentUserRowRef : null}
                  className={`leaderboard-row ${isCurrentUser ? 'current-user' : ''}`}
                  aria-label={isCurrentUser ? `Your position: rank ${entry.rank}` : `${entry.username} at rank ${entry.rank}`}
                >
                  <td className="rank-cell">
                    <span className="rank-display">
                      {getRankDisplay(entry.rank)}
                    </span>
                  </td>
                  <td className="username-cell">
                    <span className="username">
                      {entry.username}
                      {isCurrentUser && <span className="you-indicator">(You)</span>}
                    </span>
                  </td>
                  <td className="score-cell">
                    <span className="score">{entry.total_score}</span>
                  </td>
                  <td className="problems-cell">
                    <span className="problems-count">{entry.problems_solved}</span>
                  </td>
                  <td className="time-cell">
                    <span className="last-submission">
                      {formatLastSubmission(entry.last_submission)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="leaderboard-footer">
        <div className="footer-content">
          {leaderboard.length > 10 && (
            <p>Showing top {leaderboard.length} participants</p>
          )}
          {lastUpdated && (
            <p className="last-updated">
              Last updated: {formatLastSubmission(lastUpdated.toISOString())}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}