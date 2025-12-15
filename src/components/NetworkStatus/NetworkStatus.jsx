import React from 'react'
import { useNetworkStatus } from '../../hooks/useNetworkStatus'
import './NetworkStatus.css'

const NetworkStatus = () => {
  const { isOnline, isSlowConnection, effectiveType } = useNetworkStatus()

  if (isOnline && !isSlowConnection) {
    return null // Don't show anything when connection is good
  }

  return (
    <div className={`network-status ${!isOnline ? 'network-status--offline' : 'network-status--slow'}`}>
      <div className="network-status__content">
        <div className="network-status__icon">
          {!isOnline ? '📡' : '🐌'}
        </div>
        <div className="network-status__message">
          {!isOnline ? (
            'You are currently offline'
          ) : (
            `Slow connection detected (${effectiveType})`
          )}
        </div>
        {!isOnline && (
          <div className="network-status__submessage">
            Some features may not work properly until you reconnect
          </div>
        )}
      </div>
    </div>
  )
}

export default NetworkStatus