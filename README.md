# Chandni Academy learning portal

A React student portal and an Express API backed by MongoDB. Students can apply for a course, choose an eligible project, submit weekly work, a final report and a viva, see feedback and download issued certificates. Teachers follow assigned students and review work. Administrators manage teacher accounts, enrolments, assignments, certificates and enquiries.

See [PROJECT_PLAN.md](PROJECT_PLAN.md) for delivery scope and [AGENTS.md](AGENTS.md) for contributor guidance.

## Screenshots

These examples use fictional accounts in a local browser session. See the [teacher dashboard](docs/screenshots/teacher.png), [mobile teacher view](docs/screenshots/teacher-mobile.png), [admin dashboard](docs/screenshots/admin.png) and [student activity](docs/screenshots/activity.png). See the [home page](docs/screenshots/homepage.jpg), the project dashboard on [desktop](docs/screenshots/workspace.png) and [mobile](docs/screenshots/workspace-mobile.png), the [mobile submission form](docs/screenshots/submission-mobile.png) and the [calendar](docs/screenshots/calendar.png).

## Run locally

Use Node 22, npm and a local MongoDB server. The commands below use Bash. Start at the repository root.

```bash
npm ci --prefix Backend_ICT
npm ci --prefix Frontend_ICT
```

For a local trial with invented data, start MongoDB on loopback port 27017 and run the following in the API terminal. Set a private password of at least 10 characters for the four local accounts. The seed command requires an empty account collection in a loopback demo database. It accepts chandni_demo and the legacy demo name ictak_demo. Run the seed once.

```bash
cd Backend_ICT
export MONGODB_URL=mongodb://127.0.0.1:27017/chandni_demo
export FRONTEND_URL=http://localhost:5173
export JWT_SECRET="$(openssl rand -hex 32)"
export PORT=5000 NODE_ENV=development SMTP_URL='' CROSS_SITE=false
read -rsp 'Local demo password (10 or more characters) ' DEMO_PASSWORD
export DEMO_PASSWORD
npm run seed
unset DEMO_PASSWORD
npm run dev
```

In a second terminal run `npm run dev --prefix Frontend_ICT` and open [localhost:5173](http://localhost:5173). Use that exact origin for browser writes. The client proxies requests to port 5000. The API also supports `npm start` without file watching.

| Local account | What to try |
| --- | --- |
| student@example.test | Existing assignment with two sample submissions and a third week open |
| learner@example.test | Eligible learner ready to select a project |
| teacher@example.test | Teacher dashboard, the assigned student’s activity, submissions and review queue |
| staff@example.test | Admin dashboard, enrolment, teacher assignments, grading, certificates and support inbox |

For a clean installation, skip seeding. Configure Backend_ICT/.env using the [backend example](Backend_ICT/.env.example). Keep the signing secret stable across restarts. Never overwrite a working environment file.

## Teacher and admin access

The homepage offers **Student login** and **Teacher & admin login**. Both check the saved account role on the server. The existing `/staff` link opens the appropriate dashboard after sign-in. No student can gain access by choosing a different login link.

1. **First administrator** — use a dedicated account. Submit a teacher request at `/teacher-request`, verify the account holder and email independently and run `npm run grant-staff -- reviewer@example.org` from Backend_ICT with the actual email. Existing `staff` accounts already have administrator access. Grant this role only to staff authorised to see all academic records and support messages.
2. **New teacher** — choose **Teacher & admin login → Request teacher access** and register a dedicated academy email. This creates a pending request without a student enrolment. The teacher cannot sign in until an administrator approves it. There is no automatic approval email.
3. **Administrator** — open **Teachers**, verify the requester and email outside the portal, select the request, confirm the identity and choose **Grant teacher access**. Go to **Students**, open the record, choose **Assigned teacher** and select **Save assignment**. Each student can have one assigned teacher. The existing mentor name is a separate student-facing label and grants no access.
4. **Teacher** — sign in and open **Activity** to filter by student, project, course or action. **Reviews** opens the specific revision to download or grade. Review feedback appears in the student's grades. The dashboard loads current records at sign-in, on return from a record and on **Refresh**.
5. **Remove access** — unassign or reassign the teacher's students first. Under **Teachers**, select **Remove teacher access** and confirm. This ends the teacher's sessions and returns the account to pending approval. A change in student assignment restricts subsequent requests immediately.

The feed uses dated registrations, project selections, submissions, revisions and identifiable discussion questions and replies. It reflects currently stored records. Earlier submissions with no timestamp still count towards weekly progress. Older replies without author IDs are not attributed by name. The dashboard counts ungraded revisions individually and counts each student once for overdue work.

### Upgrading an existing installation

Keep the existing database and credentials. The new optional `teacherId` on course records starts unassigned. Run the index step under [Production handover](#production-handover) before opening access. No automatic matching against legacy mentor names or conversion of student accounts takes place. The session cookie, request header, existing staff route and database identifiers stay compatible. For an existing demo database, use the registration and approval flow above instead of rerunning the seed.

### Configure the services

| Setting | Purpose |
| --- | --- |
| MONGODB_URL | Private MongoDB database URI for the API |
| JWT_SECRET | Required server-side signing secret of at least 32 characters |
| FRONTEND_URL | Public browser origin, including scheme and non-default port. Used for CORS, writes and recovery links |
| HOST and PORT | Local API listener, default 127.0.0.1 and 5000. Set HOST explicitly for a container |
| MAIL_FROM and either SMTP_URL or GMAIL_APP_PASSWORD | Use an approved sender and a private SMTP connection URL. Alternatively use the Gmail address as the sender and a dedicated Gmail app password as a sensitive backend secret. SMTP_URL takes priority. Redeploy after changes. |
| UPLOAD_MB | Maximum file size in MiB, integer from 1 to 10, default 10. Choose a limit supported by the host including multipart overhead |
| CROSS_SITE | Default false. Set true only for a cross-site HTTPS deployment with credentialed requests |
| VITE_API_URL | Optional public frontend build variable including /api, no secrets. Default /api on the same origin |
| API_PROXY | Optional local Vite proxy target, default http://127.0.0.1:5000 |

### Content and assessment

- The six public programme descriptions live in Frontend_ICT/src/components/Courses.jsx. Align the verified course name with the `course` field of available projects. Load real project records through the institution's trusted data import. The sample data in Backend_ICT/scripts/seed.js illustrates the project, course and assignment schemas.
- New student registrations have no academic score. Administrators enter the course, mentor, start date and verified exit score. Above 50 allows one project selection. Existing assignments remain accessible. Weekly progress counts distinct submitted weeks and does not use marks.
- Week 1 to 4 open 7, 14, 21 and 28 days from assignment. Each has a seven-day target window. The final report opens at day 28 and targets day 35. The viva requires a submitted final report and targets day 42. Late work is accepted. Confirm these default targets with the course team before release. Rules live in Backend_ICT/lib/academics.js and dates display in IST.
- A submission needs a web link or attachment. New submissions store each revision in a separate document including the optional private file. Historical records without bytes are labelled as such. Reviewers can record marks and feedback per revision. Administrators issue certificates by uploading an approved PDF.
- Notifications are in-app events derived from enrolment, receipt, review and certificate dates. Contact enquiries go to the admin inbox. No email is sent on a student's behalf.

## Verify

Run a dedicated local MongoDB server. The test runners accept only a loopback server without a database name, create uniquely named test databases and remove them at teardown. Password reset tests use an in-process mail substitute.

```bash
export TEST_MONGO=mongodb://127.0.0.1:27017
npm test --prefix Backend_ICT
cd Frontend_ICT
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser suite starts a temporary preview on 31901 and API on 31902. Run it against a build using the default /api path. Use `npm audit` in each package directory for dependency checks. The [verification workflow](.github/workflows/verify.yml) performs the same checks on pushes and pull requests.

## Vercel production configuration

Both Git-backed projects deploy from `main`. The public site is [Chandni Academy](https://chandniacademy.vercel.app). The old frontend addresses `ictportal.vercel.app` and `ictakportal.vercel.app` redirect to it and preserve the requested path and query string.

| Project | Root directory | Production configuration |
| --- | --- | --- |
| `chandniacademy-backend` | `Backend_ICT` | Keep the existing MongoDB connection and a stable signing secret. Set `FRONTEND_URL=https://chandniacademy.vercel.app` and `CROSS_SITE=false`. Check that `https://chandniacademy-backend.vercel.app/api/health` returns `{"ready":true}`. |
| `chandniacademy` | `Frontend_ICT` | Vite builds `dist`. Leave `VITE_API_URL` unset or set it to `/api`. The first rule in [vercel.json](Frontend_ICT/vercel.json) proxies API traffic before the SPA fallback, including cookies and downloads. |

The [backend configuration](Backend_ICT/vercel.json) sets a 4 MiB upload limit to leave room for multipart data under [Vercel's default request limits](https://vercel.com/docs/functions/limitations). Local installations can use the larger limit described above. Keep private API responses out of the CDN cache. If either domain changes, update the rewrite destination and the approved frontend origin together.

Check `/api/health` and `/api/auth/session` through the frontend. Anonymous sessions should return JSON `null`. Check that protected student and staff endpoints return HTTP 401 without a session. Verify direct navigation to `/login` and `/teacher-request`. Run account creation, grading and file tests on disposable data only.

The [direct health check](https://chandniacademy-backend.vercel.app/api/health) and [proxied health check](https://chandniacademy.vercel.app/api/health) ping MongoDB. HTTP 503 with `{"ready":false}` indicates that the API cannot serve database requests or its signing configuration is incomplete. Check the existing cluster's state in Atlas, its DNS records and the production settings in Vercel. Anonymous session checks, logout and public pages can still work during a database outage. Verify both health endpoints again after recovery.

## Legacy identity review

The one-time reconciliation uses the [legacy planner](Backend_ICT/scripts/legacy.js) only on the original unverified data. It groups trimmed, lower-case addresses, reserves duplicate addresses, and keeps original registrations and enrolments in `legacyregistrations` and `legacyenrolments`. These collections contain no passwords or recovery credentials. Keep a separate encrypted backup before making changes. The planner refuses accounts with roles and verified or assigned enrolments. Do not rerun it on the live portal.

Admins can open **Students** and expand **Original records**. An identity hold prevents login, recovery, teacher access, assignment and grading. Independently verify names, contact details, projects and submission ownership before splitting or releasing records. Never give the owner of a shared mailbox access to another person's work. Use a separate verified address per person, retain source IDs, reconcile assessments with staff and invalidate sessions on any ownership change. Historical scores stay unverified. Credentials from repeated registrations or unsupported formats require a password reset.

## Production handover

1. Back up the database, check duplicate identifiers and reconcile historical accounts with staff. Unique keys cover signup email, student course ID, project assignment student ID and forum batch. Run `npm run indexes` from Backend_ICT using the target environment before allowing writes. It adds declared indexes without dropping existing ones. Resolve any conflicts manually on a restored copy first.
2. Deploy Backend_ICT with NODE_ENV=production and HTTPS. Keep the API private behind a reverse proxy where practical. Sessions use a 12-hour HttpOnly cookie. Browser mutations require the configured origin and the portal request header. Disable caching of /api and forward cookies. Review trusted proxy and rate limiting configuration for the host before exposing it to public traffic.
3. Build Frontend_ICT with `npm run build` and serve dist. Route /api to the backend before the SPA fallback or set VITE_API_URL for a separate API deployment. Prefer the same site to avoid third-party cookie restrictions. Redeploy both services together because the previous bearer-token API has been replaced.
4. Confirm real SMTP delivery, upload size and download integrity through the deployed host. Review retention and restore procedures for MongoDB including attachments. For larger cohorts review storage quotas, scanning uploaded documents, pagination and distributed rate limits. Confirm the contact process, course details, policy copy and academic rules before accepting real students.
5. No live deployment, account grant, external email or migration is performed by local setup or testing. Use the release checklist in PROJECT_PLAN.md.
