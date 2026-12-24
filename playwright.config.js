import { defineConfig } from '@playwright/test';

// BASE_URL points the same checks at a deployed site; without it they build and serve this checkout.
const deployed = process.env.BASE_URL;

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  use: { baseURL: deployed ?? 'http://127.0.0.1:4321' },
  webServer: deployed
    ? undefined
    : {
        command: 'npm run build && npm run preview -- --host 127.0.0.1 --port 4321',
        url: 'http://127.0.0.1:4321',
        reuseExistingServer: false,
      },
});
