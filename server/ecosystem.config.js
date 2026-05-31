module.exports = {
  apps: [
    {
      name: 'quiz-platform',
      script: 'src/index.js',
      instances: 1,
      exec_mode: 'fork',
      max_memory_restart: '150M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};