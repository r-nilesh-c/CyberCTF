-- Function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, is_admin)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    COALESCE((NEW.raw_user_meta_data->>'is_admin')::boolean, FALSE)
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create profile on user signup
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to check flag submission without exposing the correct flag
CREATE OR REPLACE FUNCTION public.check_flag_submission(
  problem_uuid UUID,
  submitted_flag_text TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
  correct_flag TEXT;
  is_match BOOLEAN;
BEGIN
  -- Get the correct flag for the problem
  SELECT flag INTO correct_flag
  FROM public.problems
  WHERE id = problem_uuid AND is_active = TRUE;
  
  -- Return false if problem not found or inactive
  IF correct_flag IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Check if submitted flag matches (case-sensitive)
  is_match := (submitted_flag_text = correct_flag);
  
  -- Insert submission record
  INSERT INTO public.submissions (user_id, problem_id, submitted_flag, is_correct)
  VALUES (auth.uid(), problem_uuid, submitted_flag_text, is_match)
  ON CONFLICT (user_id, problem_id, is_correct) 
  DO NOTHING; -- Prevent duplicate correct submissions
  
  RETURN is_match;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.check_flag_submission(UUID, TEXT) TO authenticated;

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at on problems table
CREATE OR REPLACE TRIGGER update_problems_updated_at
  BEFORE UPDATE ON public.problems
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to update solve count and user scores when a submission is made
CREATE OR REPLACE FUNCTION public.update_solve_count_and_scores()
RETURNS TRIGGER AS $$
DECLARE
  problem_points INTEGER;
BEGIN
  -- Update last submission time for the user (for all submissions)
  UPDATE public.profiles 
  SET last_submission = NEW.submitted_at 
  WHERE id = NEW.user_id;
  
  -- Only process correct submissions
  IF NEW.is_correct = TRUE THEN
    -- Get problem points
    SELECT points INTO problem_points
    FROM public.problems 
    WHERE id = NEW.problem_id;
    
    -- Check if this user has already solved this problem
    IF NOT EXISTS (
      SELECT 1 FROM public.submissions 
      WHERE user_id = NEW.user_id 
      AND problem_id = NEW.problem_id 
      AND is_correct = TRUE 
      AND id != NEW.id
    ) THEN
      -- Increment problem solve count
      UPDATE public.problems 
      SET solve_count = solve_count + 1 
      WHERE id = NEW.problem_id;
      
      -- Update user's cached score and problems solved count
      UPDATE public.profiles 
      SET 
        total_score = total_score + problem_points,
        problems_solved = problems_solved + 1
      WHERE id = NEW.user_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update solve count and scores on submissions
CREATE OR REPLACE TRIGGER update_problem_solve_count_and_scores
  AFTER INSERT ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION public.update_solve_count_and_scores();

-- Function to recalculate all user scores (for data consistency)
CREATE OR REPLACE FUNCTION public.recalculate_user_scores()
RETURNS VOID AS $$
BEGIN
  UPDATE public.profiles 
  SET 
    total_score = COALESCE(user_scores.score, 0),
    problems_solved = COALESCE(user_scores.solved_count, 0),
    last_submission = user_scores.last_sub
  FROM (
    SELECT 
      p.id,
      SUM(CASE WHEN s.is_correct THEN pr.points ELSE 0 END) as score,
      COUNT(DISTINCT CASE WHEN s.is_correct THEN s.problem_id END) as solved_count,
      MAX(s.submitted_at) as last_sub
    FROM public.profiles p
    LEFT JOIN public.submissions s ON p.id = s.user_id
    LEFT JOIN public.problems pr ON s.problem_id = pr.id AND s.is_correct = TRUE
    GROUP BY p.id
  ) user_scores
  WHERE profiles.id = user_scores.id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.recalculate_user_scores() TO authenticated;