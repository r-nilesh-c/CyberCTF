-- Create storage buckets for CTF files
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  (
    'ctf-challenges',
    'ctf-challenges',
    false, -- Private bucket, files accessed through signed URLs
    52428800, -- 50MB file size limit
    ARRAY[
      'application/octet-stream', -- Binary files
      'application/x-executable', -- Executables
      'application/zip', -- ZIP archives
      'application/x-tar', -- TAR archives
      'application/gzip', -- GZIP files
      'application/vnd.tcpdump.pcap', -- PCAP files
      'text/plain', -- Text files
      'image/png', -- Images
      'image/jpeg',
      'image/gif',
      'application/pdf', -- PDF files
      'application/json' -- JSON files
    ]
  ),
  (
    'ctf-writeups',
    'ctf-writeups', 
    true, -- Public bucket for writeups/solutions (if needed)
    10485760, -- 10MB limit for writeups
    ARRAY[
      'text/plain',
      'text/markdown',
      'application/pdf',
      'image/png',
      'image/jpeg'
    ]
  );

-- Storage policies for ctf-challenges bucket
-- Only authenticated users can view challenge files
CREATE POLICY "Authenticated users can view challenge files" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'ctf-challenges' AND 
    auth.role() = 'authenticated'
  );

-- Only admins can upload/manage challenge files
CREATE POLICY "Admins can upload challenge files" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'ctf-challenges' AND
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND is_admin = TRUE
    )
  );

CREATE POLICY "Admins can update challenge files" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'ctf-challenges' AND
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND is_admin = TRUE
    )
  );

CREATE POLICY "Admins can delete challenge files" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'ctf-challenges' AND
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND is_admin = TRUE
    )
  );

-- Storage policies for ctf-writeups bucket (if used)
-- All authenticated users can view writeups
CREATE POLICY "Authenticated users can view writeups" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'ctf-writeups' AND 
    auth.role() = 'authenticated'
  );

-- Users can upload their own writeups (optional feature)
CREATE POLICY "Users can upload writeups" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'ctf-writeups' AND
    auth.role() = 'authenticated'
  );

-- Users can update their own writeups
CREATE POLICY "Users can update own writeups" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'ctf-writeups' AND
    owner = auth.uid()
  );

-- Users can delete their own writeups
CREATE POLICY "Users can delete own writeups" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'ctf-writeups' AND
    owner = auth.uid()
  );