-- Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  is_admin BOOLEAN DEFAULT FALSE,
  total_score INTEGER DEFAULT 0, -- Cached total score for performance
  problems_solved INTEGER DEFAULT 0, -- Count of problems solved
  last_submission TIMESTAMP WITH TIME ZONE, -- Last submission time for tie-breaking
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create problems table
CREATE TABLE IF NOT EXISTS public.problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  flag TEXT NOT NULL,
  points INTEGER NOT NULL CHECK (points > 0),
  category TEXT,
  difficulty TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')),
  is_active BOOLEAN DEFAULT TRUE,
  
  -- Additional resources for CTF problems
  website_url TEXT, -- URL for web challenges
  file_attachments JSONB, -- Array of file objects with name, url, size, type
  hints JSONB, -- Array of hints with point penalties
  author TEXT, -- Problem author/creator
  tags TEXT[], -- Array of tags for categorization
  
  -- Metadata
  solve_count INTEGER DEFAULT 0, -- Number of successful solves
  max_attempts INTEGER, -- Maximum submission attempts (null = unlimited)
  time_limit_minutes INTEGER, -- Time limit for solving (null = no limit)
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create submissions table
CREATE TABLE IF NOT EXISTS public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  problem_id UUID REFERENCES public.problems(id) ON DELETE CASCADE NOT NULL,
  submitted_flag TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Prevent duplicate correct submissions for the same problem by the same user
  UNIQUE(user_id, problem_id, is_correct) DEFERRABLE INITIALLY DEFERRED
);

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_submissions_user_id ON public.submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_problem_id ON public.submissions(problem_id);
CREATE INDEX IF NOT EXISTS idx_submissions_correct ON public.submissions(is_correct);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_problems_active ON public.problems(is_active);