const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 2,
  expect: { timeout: 15000 },
  use: { baseURL: 'http://localhost:3000', channel: 'chrome', headless: true },
  webServer: { command: 'npm start', url: 'http://localhost:3000', reuseExistingServer: true },
  reporter: 'list',
});
