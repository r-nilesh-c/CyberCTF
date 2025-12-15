# CTF Website Database Schema

This directory contains the database schema and migrations for the CTF website.

## Files

- `migrations/001_initial_schema.sql` - Creates the main tables (profiles, problems, submissions)
- `migrations/002_leaderboard_view.sql` - Creates the leaderboard view for rankings
- `migrations/003_rls_policies.sql` - Implements Row Level Security policies
- `migrations/004_functions.sql` - Database functions for user management and flag checking
- `seed.sql` - Sample data for testing

## Setup Instructions

### Option 1: Using Supabase CLI (Recommended for Development)

1. **Install Docker Desktop** (required for local Supabase):
   - Download from: https://www.docker.com/products/docker-desktop/
   - Install and start Docker Desktop

2. **Initialize Supabase project** (if not already done):
   ```bash
   npx supabase init
   ```

3. **Start local Supabase** (for development):
   ```bash
   npx supabase start
   ```

4. **Apply migrations**:
   ```bash
   npx supabase db reset
   ```

### Option 2: Using Supabase Dashboard (Production/Cloud)

1. **Create a new Supabase project** at https://supabase.com/dashboard

2. **Run migrations in order** using the SQL Editor:
   - Copy and paste each migration file content in order:
   - `001_initial_schema.sql`
   - `002_leaderboard_view.sql` 
   - `003_rls_policies.sql` (includes fixed non-recursive policies)
   - `004_functions.sql`
   - `005_storage_setup.sql`
   - `006_storage_functions.sql`

3. **Verify setup** by checking that all tables, policies, and functions are created

### Option 3: Quick Setup (All-in-One SQL)

If you want to set up everything at once, run the `COMPLETE_SETUP.sql` file in your Supabase SQL Editor.

### After Setup

1. **Set up storage buckets** (if using file attachments):
   ```bash
   # The storage buckets will be created automatically via migration 005
   # Upload challenge files using Supabase CLI or dashboard
   ```

2. **Create your first admin user**:
   - Sign up through your application
   - Manually set `is_admin = true` in the profiles table for your user

3. **Add sample problems** using the seed data or admin interface

## Database Schema

### Tables

#### `profiles`
- Links to Supabase auth.users
- Stores username, admin status, and cached scoring data
- Cached fields: total_score, problems_solved, last_submission
- Automatic score updates via triggers for optimal performance
- Protected by RLS policies

#### `problems`
- Stores CTF challenges with comprehensive metadata
- Core fields: title, description, flag, points, category, difficulty
- Resource fields: website_url, file_attachments (JSON), hints (JSON)
- Metadata: author, tags, solve_count, max_attempts, time_limit_minutes
- Flags and sensitive data hidden from non-admin users via RLS
- Automatic solve count tracking and timestamp updates

#### `submissions`
- Tracks user flag submissions
- Links users to problems with correctness status
- Prevents duplicate correct submissions

### Views

#### `leaderboard`
- Calculates user rankings by total score
- Excludes admin users
- Orders by score (desc) then submission time (asc)

### Security

- Row Level Security (RLS) enabled on all tables
- Users can only see their own data
- Admins have elevated permissions
- Flag checking function prevents flag exposure

## Storage Setup

### Buckets

#### `ctf-challenges` (Private)
- Stores challenge files (binaries, pcap files, images, etc.)
- 50MB file size limit
- Access controlled via RLS policies
- Files accessed through signed URLs

#### `ctf-writeups` (Public)
- Optional bucket for user writeups/solutions
- 10MB file size limit
- Public read access for authenticated users

### File Management

1. **Upload challenge files** to `ctf-challenges` bucket using Supabase dashboard or CLI
2. **Organize files** in folders by category (e.g., `reverse/`, `forensics/`, `web/`)
3. **Reference files** in problems table using `file_attachments` JSON field
4. **Generate signed URLs** using `get_challenge_file_url()` function

### Example File Structure
```
ctf-challenges/
├── reverse/
│   ├── reverse_me.exe
│   └── reverse_readme.txt
├── forensics/
│   ├── network_traffic.pcap
│   └── disk_image.dd
├── web/
│   └── source_code.zip
└── crypto/
    ├── encrypted_file.txt
    └── public_key.pem
```

## Key Features

- **Automatic profile creation**: New users get profiles automatically
- **Secure flag checking**: `check_flag_submission()` function validates flags without exposing correct answers
- **File storage**: Supabase Storage integration with secure access controls
- **Signed URLs**: Temporary file access for authenticated users
- **Leaderboard ranking**: High-performance rankings using cached scores with tie-breaking by submission time
- **Score caching**: Automatic score updates via database triggers for optimal query performance
- **Data consistency**: `recalculate_user_scores()` function for score recalculation if needed
- **Admin controls**: Separate permissions for admin users