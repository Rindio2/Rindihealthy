const path = require("node:path");

module.exports = {
  apps: [
    {
      name: "healthy-backend",
      cwd: path.join(__dirname, "backend"),
      script: "dist/index.js",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "500M",
      kill_timeout: 12000,
      listen_timeout: 10000,
      env: {
        NODE_ENV: "production",
        PORT: 5001,
      },
    },
    {
      name: "healthy-frontend",
      cwd: path.join(__dirname, "frontend"),
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3001",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      kill_timeout: 12000,
      listen_timeout: 10000,
      env: {
        NODE_ENV: "production",
        PORT: 3001,
      },
    },
  ],
};
