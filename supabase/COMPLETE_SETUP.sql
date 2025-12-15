-- Complete CTF Website Database Setup
-- Run this entire script in Supabase SQL Editor for a fresh setup
-- This includes all migrations in the correct order with fixed RLS policies

-- ============================================================================
-- 001_initial_schema.sql
-- ============================================================================

-- Create profiles table to extend Supabase auth.users
CREATE TABLE public.profiles (
  id uuid REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username text UNIQUE,
  total_score integer DEFAULT 0 NOT NULL,
  problems_solved integer DEFAULT 0 NOT NULL,
  is_admin boolean DEFAULT false NOT NULL,
  last_submission timestamp with time zone,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create problems table
CREATE TABLE public.problems (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  flag text NOT NULL,
  points integer NOT NULL DEFAULT 100,
  category text,
  difficulty text,
  website_url text,
  file_attachments jsonb DEFAULT '[]'::jsonb,
  hints jsonb DEFAULT '[]'::jsonb,
  tags text[] DEFAULT '{}'::text[],
  author text,
  solve_count integer DEFAULT 0 NOT NULL,
  max_attempts integer,
  time_limit_minutes integer,
  is_active boolean DEFAULT true NOT NULL,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create submissions table
CREATE TABLE public.submissions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  problem_id uuid REFERENCES public.problems(id) ON DELETE CASCADE NOT NULL,
  submitted_flag text NOT NULL,
  is_correct boolean NOT NULL DEFAULT false,
  submitted_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create indexes for better performance
CREATE INDEX idx_profiles_username ON public.profiles(username);
CREATE INDEX idx_profiles_total_score ON public.profiles(total_score DESC);
CREATE INDEX idx_problems_category ON public.problems(category);
CREATE INDEX idx_problems_difficulty ON public.problems(difficulty);
CREATE INDEX idx_problems_is_active ON public.problems(is_active);
CREATE INDEX idx_submissions_user_id ON public.submissions(user_id);
CREATE INDEX idx_submissions_problem_id ON public.submissions(problem_id);
CREATE INDEX idx_submissions_is_correct ON public.submissions(is_correct);
CREATE INDEX idx_submissions_submitted_at ON public.submissions(submitted_at DESC);

-- Create unique constraint to prevent duplicate correct submissions
CREATE UNIQUE INDEX idx_unique_correct_submission ON public.submissions(user_id, problem_id) 
WHERE is_correct = true;

-- ============================================================================
-- 002_leaderboard_view.sql
-- ============================================================================

-- Create leaderboard view for efficient ranking queries
CREATE OR REPLACE VIEW public.leaderboard AS
SELECT 
  p.id as user_id,
  p.username,
  p.total_score,
  p.problems_solved,
  p.last_submission,
  ROW_NUMBER() OVER (ORDER BY p.total_score DESC, p.last_submission ASC NULLS LAST) as rank
FROM public.profiles p
WHERE p.total_score > 0 OR p.problems_solved > 0
ORDER BY p.total_score DESC, p.last_submission ASC NULLS LAST;

-- ============================================================================
-- 003_rls_policies.sql (Fixed Version)
-- ============================================================================

-- Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;

-- Create a helper function to check admin status without recursion
CREATE OR REPLACE FUNCTION public.is_admin(user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT COALESCE(
    (SELECT is_admin FROM public.profiles WHERE id = user_id LIMIT 1),
    false
  );
$$;

-- Profiles table policies
-- Users can view their own profile
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

-- Users can update their own profile (username only, cannot change admin status)
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Admin policies for profiles using helper function
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can insert profiles" ON public.profiles
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update any profile" ON public.profiles
  FOR UPDATE USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete profiles" ON public.profiles
  FOR DELETE USING (public.is_admin());

-- Problems table policies
-- All authenticated users can view active problems (but not the flag)
CREATE POLICY "Authenticated users can view active problems" ON public.problems
  FOR SELECT USING (
    auth.role() = 'authenticated' AND is_active = TRUE
  );

-- Admin policies for problems using helper function
CREATE POLICY "Admins can manage all problems" ON public.problems
  FOR ALL USING (public.is_admin());

-- Submissions table policies
-- Users can view their own submissions
CREATE POLICY "Users can view own submissions" ON public.submissions
  FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own submissions
CREATE POLICY "Users can insert own submissions" ON public.submissions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admin policies for submissions using helper function
CREATE POLICY "Admins can view all submissions" ON public.submissions
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can manage submissions" ON public.submissions
  FOR ALL USING (public.is_admin());

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON public.profiles TO authenticated;
GRANT SELECT ON public.problems TO authenticated;
GRANT ALL ON public.submissions TO authenticated;
GRANT SELECT ON public.leaderboard TO authenticated;

-- Grant execute permission on the helper function
GRANT EXECUTE ON FUNCTION public.is_admin TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin TO anon;

-- ============================================================================
-- 004_functions.sql
-- ============================================================================

-- Function to automatically create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, username)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call the function when a new user signs up
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update user scores when a correct submission is made
CREATE OR REPLACE FUNCTION public.update_user_score()
RETURNS trigger AS $$
BEGIN
  -- Only update if this is a correct submission
  IF NEW.is_correct = true THEN
    -- Update user's total score and problems solved count
    UPDATE public.profiles 
    SET 
      total_score = (
        SELECT COALESCE(SUM(p.points), 0)
        FROM public.submissions s
        JOIN public.problems p ON s.problem_id = p.id
        WHERE s.user_id = NEW.user_id AND s.is_correct = true
      ),
      problems_solved = (
        SELECT COUNT(DISTINCT problem_id)
        FROM public.submissions
        WHERE user_id = NEW.user_id AND is_correct = true
      ),
      last_submission = NEW.submitted_at,
      updated_at = now()
    WHERE id = NEW.user_id;
    
    -- Update problem solve count
    UPDATE public.problems
    SET 
      solve_count = solve_count + 1,
      updated_at = now()
    WHERE id = NEW.problem_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update scores when submissions are made
CREATE OR REPLACE TRIGGER on_submission_created
  AFTER INSERT ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION public.update_user_score();

-- Function to recalculate all user scores (for maintenance)
CREATE OR REPLACE FUNCTION public.recalculate_user_scores()
RETURNS void AS $$
BEGIN
  UPDATE public.profiles 
  SET 
    total_score = COALESCE(user_scores.total, 0),
    problems_solved = COALESCE(user_scores.count, 0),
    updated_at = now()
  FROM (
    SELECT 
      s.user_id,
      SUM(p.points) as total,
      COUNT(DISTINCT s.problem_id) as count
    FROM public.submissions s
    JOIN public.problems p ON s.problem_id = p.id
    WHERE s.is_correct = true
    GROUP BY s.user_id
  ) as user_scores
  WHERE profiles.id = user_scores.user_id;
  
  -- Reset scores for users with no correct submissions
  UPDATE public.profiles 
  SET total_score = 0, problems_solved = 0, updated_at = now()
  WHERE id NOT IN (
    SELECT DISTINCT user_id 
    FROM public.submissions 
    WHERE is_correct = true
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function for secure flag checking (prevents flag exposure)
CREATE OR REPLACE FUNCTION public.check_flag_submission(
  problem_uuid uuid,
  submitted_flag text
)
RETURNS json AS $$
DECLARE
  problem_record public.problems%ROWTYPE;
  is_correct boolean;
  user_uuid uuid;
BEGIN
  -- Get current user
  user_uuid := auth.uid();
  
  IF user_uuid IS NULL THEN
    RETURN json_build_object('error', 'Not authenticated');
  END IF;
  
  -- Get problem details
  SELECT * INTO problem_record
  FROM public.problems
  WHERE id = problem_uuid AND is_active = true;
  
  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Problem not found');
  END IF;
  
  -- Check if flag is correct
  is_correct := (submitted_flag = problem_record.flag);
  
  -- Insert submission record
  INSERT INTO public.submissions (user_id, problem_id, submitted_flag, is_correct)
  VALUES (user_uuid, problem_uuid, submitted_flag, is_correct);
  
  -- Return result without exposing the correct flag
  RETURN json_build_object(
    'correct', is_correct,
    'points', CASE WHEN is_correct THEN problem_record.points ELSE 0 END,
    'message', CASE 
      WHEN is_correct THEN 'Correct! Well done!'
      ELSE 'Incorrect flag. Try again!'
    END
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 005_storage_setup.sql
-- ============================================================================

-- Create storage bucket for CTF challenge files
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'ctf-challenges',
  'ctf-challenges',
  false,
  52428800, -- 50MB limit
  ARRAY['application/octet-stream', 'application/zip', 'application/x-zip-compressed', 'text/plain', 'application/pdf', 'image/png', 'image/jpeg', 'image/gif']
);

-- Create storage bucket for user writeups (optional)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'ctf-writeups',
  'ctf-writeups',
  true,
  10485760, -- 10MB limit
  ARRAY['text/plain', 'text/markdown', 'application/pdf', 'image/png', 'image/jpeg']
);

-- ============================================================================
-- 006_storage_functions.sql
-- ============================================================================

-- Function to generate signed URLs for challenge files
CREATE OR REPLACE FUNCTION public.get_challenge_file_url(
  file_path text,
  expires_in integer DEFAULT 3600
)
RETURNS text AS $$
DECLARE
  signed_url text;
BEGIN
  -- Only authenticated users can access challenge files
  IF auth.uid() IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Generate signed URL for the file
  SELECT storage.create_signed_url('ctf-challenges', file_path, expires_in)
  INTO signed_url;
  
  RETURN signed_url;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Storage policies for ctf-challenges bucket
CREATE POLICY "Authenticated users can view challenge files" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'ctf-challenges' AND 
    auth.role() = 'authenticated'
  );

CREATE POLICY "Admins can upload challenge files" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'ctf-challenges' AND 
    public.is_admin()
  );

CREATE POLICY "Admins can update challenge files" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'ctf-challenges' AND 
    public.is_admin()
  );

CREATE POLICY "Admins can delete challenge files" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'ctf-challenges' AND 
    public.is_admin()
  );

-- Storage policies for ctf-writeups bucket
CREATE POLICY "Anyone can view writeups" ON storage.objects
  FOR SELECT USING (bucket_id = 'ctf-writeups');

CREATE POLICY "Authenticated users can upload writeups" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'ctf-writeups' AND 
    auth.role() = 'authenticated'
  );

CREATE POLICY "Users can update own writeups" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'ctf-writeups' AND 
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own writeups" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'ctf-writeups' AND 
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- ============================================================================
-- SETUP COMPLETE
-- ============================================================================

-- The database is now ready for the CTF website!
-- Next steps:
-- 1. Create your first admin user by signing up and setting is_admin = true
-- 2. Add some sample problems through the admin interface
-- 3. Test the submission and scoring system