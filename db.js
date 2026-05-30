const mysql = require('mysql2/promise');

const config = {
  host: process.env.MYSQL_HOST || 'localhost',
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'github_profile_analyzer',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

const pool = mysql.createPool(config);

async function init() {
  const { host, user, password, database } = config;
  let connection;

  try {
    connection = await mysql.createConnection({ host, user, password });
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`);
    await connection.end();

    await pool.query(`
      CREATE TABLE IF NOT EXISTS profiles (
        id INT PRIMARY KEY AUTO_INCREMENT,
        github_id BIGINT UNIQUE,
        login VARCHAR(255) UNIQUE,
        name VARCHAR(255),
        company VARCHAR(255),
        blog VARCHAR(255),
        location VARCHAR(255),
        email VARCHAR(255),
        bio TEXT,
        public_repos INT,
        public_gists INT,
        followers INT,
        following INT,
        total_stars INT,
        total_forks INT,
        top_language VARCHAR(100),
        repo_count INT,
        followers_to_repos_ratio DECIMAL(10,2),
        profile_url VARCHAR(255),
        avatar_url VARCHAR(255),
        raw_data TEXT,
        analyzed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      throw new Error(
        `Unable to connect to MySQL at ${host}:3306. Ensure MySQL is running and your credentials are correct.`
      );
    }
    throw error;
  } finally {
    if (connection && connection.end) {
      await connection.end().catch(() => {});
    }
  }
}

module.exports = { pool, init };
