-- Create leaderboard view for ranking users by score (using cached values for performance)
CREATE OR REPLACE VIEW public.leaderboard AS
SELECT 
  p.username,
  p.id as user_id,
  p.total_score,
  p.last_submission,
  p.problems_solved,
  ROW_NUMBER() OVER (ORDER BY p.total_score DESC, p.last_submission ASC NULLS LAST) as rank
FROM public.profiles p
WHERE p.is_admin = FALSE  -- Exclude admin users from leaderboard
ORDER BY p.total_score DESC, p.last_submission ASC NULLS LAST;