import { useState, useEffect } from 'react'

export const useNetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [connectionType, setConnectionType] = useState(null)
  const [effectiveType, setEffectiveType] = useState(null)

  useEffect(() => {
    const updateOnlineStatus = () => {
      setIsOnline(navigator.onLine)
    }

    const updateConnectionInfo = () => {
      if ('connection' in navigator) {
        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection
        if (connection) {
          setConnectionType(connection.type)
          setEffectiveType(connection.effectiveType)
        }
      }
    }

    // Initial setup
    updateConnectionInfo()

    // Event listeners
    window.addEventListener('online', updateOnlineStatus)
    window.addEventListener('offline', updateOnlineStatus)

    // Connection change listener (if supported)
    if ('connection' in navigator) {
      const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection
      if (connection) {
        connection.addEventListener('change', updateConnectionInfo)
      }
    }

    return () => {
      window.removeEventListener('online', updateOnlineStatus)
      window.removeEventListener('offline', updateOnlineStatus)
      
      if ('connection' in navigator) {
        const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection
        if (connection) {
          connection.removeEventListener('change', updateConnectionInfo)
        }
      }
    }
  }, [])

  return {
    isOnline,
    isOffline: !isOnline,
    connectionType,
    effectiveType,
    isSlowConnection: effectiveType === 'slow-2g' || effectiveType === '2g'
  }
}

export const useNetworkError = () => {
  const [networkError, setNetworkError] = useState(null)
  const { isOnline } = useNetworkStatus()

  useEffect(() => {
    if (!isOnline) {
      setNetworkError('You are currently offline. Some features may not work properly.')
    } else {
      setNetworkError(null)
    }
  }, [isOnline])

  const clearNetworkError = () => {
    setNetworkError(null)
  }

  return {
    networkError,
    clearNetworkError,
    hasNetworkError: !!networkError
  }
}