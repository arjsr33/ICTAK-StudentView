# Working on Chandni Academy

Read PROJECT_PLAN.md and README.md first. Work in Frontend_ICT (React and Vite) and Backend_ICT (Express and Mongoose) with separate npm lockfiles. Use Node 22 and npm ci in each directory. Keep changes focused on the requested phase.

## Where to change things

| Area | Entry points |
| --- | --- |
| Navigation and identity | Frontend_ICT/src/App.jsx, components/Navbar.jsx and services/session.jsx under src |
| Theme and layout | Frontend_ICT/src/index.css for tokens and shared controls, portal.css for the public site and workspace.css for academic screens |
| HTTP and access | Frontend_ICT/src/services/api.js, Backend_ICT/app.js and Backend_ICT/middleware/authenticateToken.js |
| Teacher and admin access | Frontend_ICT/src/components/Staff.jsx, StudentRecord.jsx, TeacherAccess.jsx and StudentActivity.jsx. Backend_ICT/routes/staffRoutes.js and Backend_ICT/lib/classroom.js |
| Course policy and files | Backend_ICT/lib/academics.js, lib/uploads.js, routes/submissionRoutes.js and model/records.js |
| Fixtures and checks | Backend_ICT/scripts/seed.js, Backend_ICT/test, Frontend_ICT/tests and .github/workflows/verify.yml |

Keep browser dates in Asia/Kolkata. Verify schedule changes against both new and historical assignments. Use `/api` by default. Changes to cookie handling, routes or deployment configuration must stay compatible with the frontend proxy and production origin.

## Boundaries

- Never read out, commit or replace local .env values. Use disposable databases and invented records for tests. Do not run seeds, staff grants, migrations or mail delivery against a real service during tests.
- Enforce authentication, enrolment, ownership, assessment and scheduling on the server. Never trust identity, scores, staff status or file paths supplied by the browser.
- Keep the existing staff role for academy administrators. Only administrators may approve teacher requests or assign students. Scope teacher reads, reviews and file downloads by the course record's teacherId. A mentor display name grants no permissions. Pending teacher requests have no access.
- Preserve old submissions. Create new revisions rather than resetting a mentor's review. Keep file bytes private. Never log passwords, tokens, recovery URLs or uploaded contents.
- Keep user-facing demo contact data fictional. Do not fabricate course outcomes, assessment or delivery confirmations.
- Use the API service and shared design tokens. Keep the teal and navy identity, meaningful status labels, native controls, visible focus and reduced motion. Avoid global page overrides and duplicate component styles.
- Keep old URLs working or supply explicit redirects. Handle loading, failed fetches, expired sessions and empty records.

## Verification

Run backend tests, frontend lint, unit tests and production build, then the browser suite described in [README.md](README.md#verify). Use a dedicated loopback MongoDB server for these checks. Run npm audit in both packages after dependency updates. Check phone and tablet widths as well as desktop. Verify screen layout and the actual submission and download behaviour. Update the plan and setup instructions when contracts or prerequisites change. Report unavailable integrations, failing checks and any migration steps. Leave unrelated edits intact.
