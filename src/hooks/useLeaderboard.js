import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export function useLeaderboard() {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    let subscription;

    const fetchLeaderboard = async () => {
      try {
        setLoading(true);
        setError(null);

        const { data, error: fetchError } = await supabase
          .from('leaderboard')
          .select('*');

        if (fetchError) {
          throw fetchError;
        }

        setLeaderboard(data || []);
        setLastUpdated(new Date());
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    // Initial fetch
    fetchLeaderboard();

    // Set up real-time subscription for leaderboard updates
    // Since the leaderboard view depends on profiles table, we subscribe to profile changes
    subscription = supabase
      .channel('leaderboard-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles'
        },
        () => {
          // Refetch leaderboard when profiles are updated
          fetchLeaderboard();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'submissions'
        },
        () => {
          // Refetch leaderboard when new submissions are made
          fetchLeaderboard();
        }
      )
      .subscribe();

    return () => {
      if (subscription) {
        supabase.removeChannel(subscription);
      }
    };
  }, []);

  const refreshLeaderboard = async () => {
    try {
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('leaderboard')
        .select('*');

      if (fetchError) {
        throw fetchError;
      }

      setLeaderboard(data || []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error refreshing leaderboard:', err);
      setError(err.message);
    }
  };

  const getUserPosition = (userId) => {
    if (!userId || !leaderboard.length) return null;
    
    const userEntry = leaderboard.find(entry => entry.user_id === userId);
    return userEntry ? userEntry.rank : null;
  };

  const getUserStats = (userId) => {
    if (!userId || !leaderboard.length) return null;
    
    return leaderboard.find(entry => entry.user_id === userId) || null;
  };

  return {
    leaderboard,
    loading,
    error,
    lastUpdated,
    refreshLeaderboard,
    getUserPosition,
    getUserStats
  };
}