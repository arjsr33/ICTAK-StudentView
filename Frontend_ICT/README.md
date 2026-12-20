# Chandni Academy web client

Start with the [repository setup](../README.md) and [delivery plan](../PROJECT_PLAN.md). The portal uses React, React Router, Vite, Inter and Lucide. Use Node 22 or newer.

Run `npm ci` and `npm run dev` from this directory. The local server proxies `/api` to the backend. The production build reads `VITE_API_URL` at build time. Never put secrets in a Vite variable.

- `src/App.jsx` defines routes, session guards and aliases for existing bookmarks.
- `src/services` owns JSON and multipart requests, session state, dates, progress and notification rules.
- `src/components/Staff.jsx` shows teacher and admin dashboards. StudentActivity.jsx, StudentRecord.jsx and TeacherAccess.jsx handle activity, grade entry and account approval. See [roles and permissions](../README.md#teacher-and-admin-access).
- `src/components/UI.jsx` supplies labelled inputs, form states and shared controls.
- `src/index.css` defines the shared palette, typography and responsive shell. Public page styles live in `portal.css` and academic views use `workspace.css`.
- `tests` contains unit tests and a Playwright suite. Build before running browser tests. The suite starts a dedicated preview and API against disposable loopback MongoDB data.

Use `npm run lint`, `npm test`, `npm run build` and `npm run test:e2e` before release.
