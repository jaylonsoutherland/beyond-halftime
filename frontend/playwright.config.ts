import { randomBytes } from 'node:crypto'
import { defineConfig, devices } from '@playwright/test'
import { fileURLToPath } from 'node:url'

// Use a disposable password for the separate members-only test server.
process.env.BH_TEST_MEMBER_PASSWORD ||= randomBytes(24).toString('base64url')
const cwd = fileURLToPath(new URL('../',import.meta.url))

export default defineConfig({
  testDir:'./e2e',
  workers:1,
  use:{...devices['Desktop Edge'],channel:'msedge',viewport:{width:1366,height:768},
    baseURL:'http://127.0.0.1:5174',acceptDownloads:true,screenshot:'only-on-failure'},
  webServer:[
    {command:'.venv\\Scripts\\python.exe -m tests.browser_server',cwd,
      url:'http://127.0.0.1:5174/api/health',timeout:30000},
    {command:'.venv\\Scripts\\python.exe -m tests.browser_server --members',cwd,
      url:'http://127.0.0.1:5175/api/health',timeout:30000},
  ],
})
