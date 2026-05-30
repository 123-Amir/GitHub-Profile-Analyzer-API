# GitHub Profile Analyzer API

A Node.js + Express backend service that analyzes GitHub user profiles and stores insights in a MySQL database.

## Features

- Fetch public profile data from GitHub by username
- Analyze and store useful profile insights
- Store results in MySQL
- API to fetch all stored profile analyses
- API to fetch a single analyzed profile
- Optional GitHub token support for higher rate limits

## Setup

1. Copy `.env.example` to `.env` and configure MySQL connection and optional GitHub token.
2. Create the MySQL database specified in `MYSQL_DATABASE`.
3. Install dependencies:

```bash
npm install
```

4. Start the service:

```bash
npm start
```

Or during development:

```bash
npm run dev
```

## API Endpoints

- `GET /api/analyze/:username` - Analyze and store a GitHub user profile
- `GET /api/profiles` - List all stored analyzed profiles
- `GET /api/profiles/:username` - Retrieve a single stored profile

## Environment Variables

- `MYSQL_HOST`
- `MYSQL_USER`
- `MYSQL_PASSWORD`
- `MYSQL_DATABASE`
- `PORT`
- `GITHUB_TOKEN` (optional)

## Notes

The database table is created automatically when the server starts.

For users with many repositories, the analyzer fetches up to the first 500 public repos to calculate stars, forks, and top language insights.
