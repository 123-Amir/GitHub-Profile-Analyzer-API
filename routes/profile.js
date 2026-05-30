const express = require('express');
const router = express.Router();
const { pool } = require('../db');

const GITHUB_API_BASE = 'https://api.github.com';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

function buildGithubHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json'
  };
  if (GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${GITHUB_TOKEN}`;
  }
  return headers;
}

async function fetchGithubJson(url) {
  const response = await fetch(url, { headers: buildGithubHeaders() });
  const json = await response.json();
  if (!response.ok) {
    const error = new Error(json.message || 'GitHub API error');
    error.status = response.status;
    throw error;
  }
  return json;
}

function computeRepoInsights(repos) {
  const repoCount = repos.length;
  const totals = repos.reduce(
    (acc, repo) => {
      acc.totalStars += repo.stargazers_count || 0;
      acc.totalForks += repo.forks_count || 0;
      const language = repo.language;
      if (language) {
        acc.languages[language] = (acc.languages[language] || 0) + 1;
      }
      return acc;
    },
    { totalStars: 0, totalForks: 0, languages: {} }
  );

  const topLanguage = Object.entries(totals.languages).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  return {
    repoCount,
    totalStars: totals.totalStars,
    totalForks: totals.totalForks,
    topLanguage
  };
}

async function getAllPublicRepos(login) {
  const repos = [];
  let page = 1;
  let shouldContinue = true;

  while (shouldContinue && page <= 5) {
    const pageRepos = await fetchGithubJson(
      `${GITHUB_API_BASE}/users/${encodeURIComponent(login)}/repos?per_page=100&page=${page}&type=public&sort=updated`
    );
    repos.push(...pageRepos);
    if (pageRepos.length < 100) {
      shouldContinue = false;
    } else {
      page += 1;
    }
  }
  return repos;
}

router.get('/analyze/:username', async (req, res, next) => {
  try {
    const username = req.params.username;
    const profile = await fetchGithubJson(`${GITHUB_API_BASE}/users/${encodeURIComponent(username)}`);
    const repos = await getAllPublicRepos(profile.login);
    const insights = computeRepoInsights(repos);
    const followersToReposRatio = insights.repoCount > 0 ? Number((profile.followers / insights.repoCount).toFixed(2)) : 0;

    const insertQuery = `
      INSERT INTO profiles (
        github_id, login, name, company, blog, location, email, bio,
        public_repos, public_gists, followers, following,
        total_stars, total_forks, top_language, repo_count, followers_to_repos_ratio,
        profile_url, avatar_url, raw_data
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        company = VALUES(company),
        blog = VALUES(blog),
        location = VALUES(location),
        email = VALUES(email),
        bio = VALUES(bio),
        public_repos = VALUES(public_repos),
        public_gists = VALUES(public_gists),
        followers = VALUES(followers),
        following = VALUES(following),
        total_stars = VALUES(total_stars),
        total_forks = VALUES(total_forks),
        top_language = VALUES(top_language),
        repo_count = VALUES(repo_count),
        followers_to_repos_ratio = VALUES(followers_to_repos_ratio),
        profile_url = VALUES(profile_url),
        avatar_url = VALUES(avatar_url),
        raw_data = VALUES(raw_data)
    `;

    const values = [
      profile.id,
      profile.login,
      profile.name,
      profile.company,
      profile.blog,
      profile.location,
      profile.email,
      profile.bio,
      profile.public_repos,
      profile.public_gists,
      profile.followers,
      profile.following,
      insights.totalStars,
      insights.totalForks,
      insights.topLanguage,
      insights.repoCount,
      followersToReposRatio,
      profile.html_url,
      profile.avatar_url,
      JSON.stringify(profile)
    ];

    await pool.execute(insertQuery, values);
    const [rows] = await pool.execute('SELECT * FROM profiles WHERE login = ?', [profile.login]);
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

router.get('/profiles', async (req, res, next) => {
  try {
    const [rows] = await pool.execute('SELECT * FROM profiles ORDER BY analyzed_at DESC');
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.get('/profiles/:username', async (req, res, next) => {
  try {
    const username = req.params.username;
    const [rows] = await pool.execute('SELECT * FROM profiles WHERE login = ?', [username]);
    if (rows.length === 0) {
      const error = new Error('Profile not found');
      error.status = 404;
      throw error;
    }
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
