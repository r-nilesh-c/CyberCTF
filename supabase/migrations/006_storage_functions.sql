-- Function to get signed URL for challenge files
CREATE OR REPLACE FUNCTION public.get_challenge_file_url(
  file_path TEXT,
  expires_in_seconds INTEGER DEFAULT 3600 -- 1 hour default
)
RETURNS TEXT AS $$
DECLARE
  signed_url TEXT;
BEGIN
  -- Only allow authenticated users to get file URLs
  IF auth.role() != 'authenticated' THEN
    RETURN NULL;
  END IF;
  
  -- Generate signed URL for the file
  SELECT storage.url INTO signed_url
  FROM storage.objects 
  WHERE bucket_id = 'ctf-challenges' AND name = file_path;
  
  -- Return the signed URL (this would need to be implemented with actual Supabase storage functions)
  -- For now, return a placeholder URL structure
  RETURN CONCAT('/storage/v1/object/sign/ctf-challenges/', file_path);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to list challenge files for a specific problem
CREATE OR REPLACE FUNCTION public.get_problem_files(problem_uuid UUID)
RETURNS TABLE(
  file_name TEXT,
  file_url TEXT,
  file_size BIGINT,
  file_type TEXT
) AS $$
BEGIN
  -- Check if user is authenticated
  IF auth.role() != 'authenticated' THEN
    RETURN;
  END IF;
  
  -- Return file information from the problem's file_attachments JSON
  RETURN QUERY
  SELECT 
    (attachment->>'name')::TEXT as file_name,
    (attachment->>'url')::TEXT as file_url,
    (attachment->>'size')::BIGINT as file_size,
    (attachment->>'type')::TEXT as file_type
  FROM public.problems p,
       jsonb_array_elements(p.file_attachments) as attachment
  WHERE p.id = problem_uuid 
    AND p.is_active = TRUE
    AND p.file_attachments IS NOT NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_challenge_file_url(TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_problem_files(UUID) TO authenticated;