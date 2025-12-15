# CTF Platform

A modern Capture The Flag (CTF) competition platform built with React and Supabase.

## Features

- **User Authentication**: Secure login/logout with Supabase Auth
- **Problem Management**: Browse and solve CTF challenges by category and difficulty
- **Real-time Scoring**: Live score updates without page refreshes
- **Leaderboard**: Track rankings and competition progress
- **Admin Dashboard**: Manage problems, users, and view analytics
- **Responsive Design**: Works on desktop and mobile devices
- **Real-time Updates**: Live notifications and score updates

## Tech Stack

- **Frontend**: React 19, Vite, React Router
- **Backend**: Supabase (PostgreSQL, Auth, Real-time)
- **Styling**: Custom CSS with modern design patterns
- **State Management**: React Context API
- **Real-time**: Supabase Realtime subscriptions

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd ctf-platform
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables
```bash
cp .env.example .env
```
Add your Supabase credentials to `.env`:
```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

4. Set up the database
```bash
# Run the SQL migrations in supabase/migrations/ in order
# Or use the COMPLETE_SETUP.sql for a full setup
```

5. Start the development server
```bash
npm run dev
```

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── auth/           # Authentication components
│   ├── Problems/       # Problem-related components
│   ├── Navigation/     # Navigation components
│   └── ...
├── contexts/           # React Context providers
├── hooks/              # Custom React hooks
├── pages/              # Page components
├── styles/             # Global styles
└── lib/                # Utility libraries
```

## Key Features

### Real-time Score Updates
The platform features real-time score updates that immediately reflect when users solve problems, eliminating the need for page refreshes in this Single Page Application.

### Comprehensive Testing
Includes unit tests for components and integration tests for complete user workflows.

### Security
- Row Level Security (RLS) policies in Supabase
- Secure authentication flow
- Input validation and sanitization

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.
