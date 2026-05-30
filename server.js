const express = require('express');
const dotenv = require('dotenv');
const profileRouter = require('./routes/profile');
const db = require('./db');

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use('/api', profileRouter);

app.get('/', (req, res) => {
  res.json({
    message: 'GitHub Profile Analyzer API',
    endpoints: [
      'GET /api/analyze/:username',
      'GET /api/profiles',
      'GET /api/profiles/:username'
    ]
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

async function startServer() {
  await db.init();
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Startup failed:', error);
  process.exit(1);
});
