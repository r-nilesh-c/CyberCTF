-- Sample problems for testing
INSERT INTO public.problems (
  title, description, flag, points, category, difficulty, 
  website_url, file_attachments, hints, author, tags, max_attempts
) VALUES
(
  'Welcome Challenge',
  'Welcome to the CTF! Find the flag hidden in this message: The flag is right here -> CTF{welcome_to_the_competition}',
  'CTF{welcome_to_the_competition}',
  100,
  'misc',
  'easy',
  NULL,
  NULL,
  '[{"text": "The flag is in plain sight!", "penalty": 10}]'::jsonb,
  'CTF Admin',
  ARRAY['beginner', 'welcome'],
  NULL
),
(
  'Basic Crypto',
  'Decode this Base64 string: Q1RGe2Jhc2U2NF9pc19lYXN5fQ==',
  'CTF{base64_is_easy}',
  200,
  'crypto',
  'easy',
  NULL,
  NULL,
  '[{"text": "Try using an online Base64 decoder", "penalty": 20}]'::jsonb,
  'Crypto Team',
  ARRAY['base64', 'encoding', 'beginner'],
  5
),
(
  'Vulnerable Login',
  'Find a way to bypass the login system on this website. The admin username is ''admin''.',
  'CTF{sql_injection_works}',
  300,
  'web',
  'medium',
  'https://vulnerable-login.ctf.local',
  NULL,
  '[{"text": "Try SQL injection techniques", "penalty": 30}, {"text": "Look for input validation issues", "penalty": 50}]'::jsonb,
  'Web Security Team',
  ARRAY['sql-injection', 'web', 'authentication'],
  10
),
(
  'Binary Analysis',
  'Reverse engineer this binary to find the flag. The program expects a specific password as input.',
  'CTF{reverse_engineering_rocks}',
  500,
  'reverse',
  'hard',
  NULL,
  '[
    {
      "name": "challenge_binary",
      "url": "ctf-challenges/reverse/reverse_me.png",
      "size": 15360,
      "type": "image/png"
    },
    {
      "name": "readme.txt", 
      "url": "ctf-challenges/reverse/reverse_readme.txt",
      "size": 256,
      "type": "text/plain"
    }
  ]'::jsonb,
  '[{"text": "Use a disassembler like Ghidra or IDA", "penalty": 100}, {"text": "Look for string comparisons", "penalty": 150}]'::jsonb,
  'Reverse Engineering Team',
  ARRAY['binary', 'reverse-engineering', 'assembly'],
  3
),
(
  'Network Forensics',
  'Analyze the provided network capture file to find the flag transmitted in plain text.',
  'CTF{wireshark_is_powerful}',
  400,
  'forensics',
  'medium',
  NULL,
  '[
    {
      "name": "network_capture.pcap",
      "url": "ctf-challenges/forensics/network_traffic.png", 
      "size": 2048576,
      "type": "image/png"
    }
  ]'::jsonb,
  '[{"text": "Use Wireshark to analyze the traffic", "penalty": 40}, {"text": "Look for HTTP or FTP traffic", "penalty": 80}]'::jsonb,
  'Forensics Team',
  ARRAY['wireshark', 'pcap', 'network-analysis'],
  NULL
);

-- Note: In a real deployment, you would create admin users through the Supabase dashboard
-- or through a secure admin interface, not through seed data