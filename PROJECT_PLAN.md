# Chandni Academy portal delivery plan

Baseline `f062cb7` · 20 December 2026 · React, Express and MongoDB

**Status** · All six phases are implemented and verified locally. Production rollout pending the checks below.

## Outcome

A student can sign in, understand eligibility, choose a project, submit work from a phone, retrieve the exact file later and see genuine feedback. Teachers can see their assigned students’ activity and grade work. Administrators approve teachers, assign students, verify enrolments and issue certificates. The public site has one visual identity and working routes.

## Delivery sequence

| Phase | Scope and deliverables | Exit criteria |
| --- | --- | --- |
| 1. Trust and storage | Update dependencies. Centralise identity, validate input and scope access. Replace generated scores with verified enrolments. Store private attachments and versioned receipts. Support password recovery. | No self-assigned marks. Login, recovery, authorisation, repeated uploads and exact downloads work with isolated records. |
| 2. Design foundation | Introduce shared tokens, Inter, accessible controls, navigation, dark theme and responsive layouts. | No global gradient overrides or off-screen keyboard targets. Primary actions meet normal-text contrast requirements. |
| 3. Public site and student journey | Rebuild home, catalogue, course detail, placements, admissions, contact, policy pages, account, dashboard and project selection. | Direct URLs work. Login is visible on mobile. Enrolment carries the chosen course. Empty and failed requests have recovery paths. |
| 4. Academic workflows | Implement weekly, final and viva submissions, history, resources, forum, grades, feedback, calendar, notifications, profile and certificate delivery. Add staff tools. | A complete student and reviewer journey persists across sessions. No invented activity or success alerts. |
| 5. Verification and handover | API and browser tests, continuous integration, lint, production build, dependency review and deployment instructions. | Test disposable fixtures, verify phone, tablet and desktop layouts, document external setup and remaining release checks. |
| 6. Chandni Academy and teacher access | Rebrand the portal and add dedicated teacher requests, administrator approval, assignments, a student activity feed and a review queue. | Approved teachers can see only their own roster, open individual revisions and leave feedback. An administrator can update assignments and revoke access. |

Use the identity and storage rules from phase 1 for every new workflow. Share design tokens and navigation from phase 2 across public, student and staff pages. Only publish contact details, testimonials and placement figures approved by the institution.

## Interface standards

| Role | Light theme | Behaviour |
| --- | --- | --- |
| Headings and navigation | Navy `#102A43` | Inter with a 16 px body size and clear heading order |
| Actions and links | Teal `#006B83` | White on solid teal has a 6.12 to 1 contrast ratio. Keep focus indicators visible |
| Text and page | Slate `#475569` on `#FFFFFF` or `#F4F7FA` | Keep secondary content legible. Use `#D8E2EA` for dividers |
| Status | Green, amber and red with text labels | Distinguish grades, dates and errors without relying on colour |

Use the [theme variables](Frontend_ICT/src/index.css) for light and dark variants. The header occupies space in the page flow and switches to a menu at tablet widths. On small phones, the project section selector sits above a single column of content. Keep the next task and deadline visible together. See the [screenshots](README.md#screenshots).

## Data and rollout

- Keep existing collection names, student email keys and project IDs. Treat unverified legacy scores as pending. Preserve existing assignments and historical submission metadata. A stored filename cannot restore missing bytes.
- Back up MongoDB, review duplicate emails and project assignments before applying unique indexes, reconcile historical grades with staff and rehearse on a restored copy. Never seed production.
- Release the API and frontend together. Configure the approved frontend origin, strong signing secret, mail provider and reviewer account. Confirm upload capacity on the chosen host.
- Before public launch, approve policy text, check data retention and backups, confirm password delivery and run a real-device keyboard and assistive technology review.
- On regression stop new writes, roll back both builds together and retain new submission records. Restore a backup only after reconciling work received since that backup.

## Acceptance matrix

Test anonymous, pending, eligible, assigned, teacher applicant, approved teacher and administrator sessions. Check 320, 390, 768, 1024 and 1440 CSS pixels, light and dark mode, keyboard focus, deep links, slow responses, empty records and errors. Include cross-account rejection, upload limits, download integrity, revised work, mentor feedback and reset expiry. Use the [local verification steps](README.md#verify) to reproduce the automated checks.

### Local evidence on 20 December 2026

| Phase | Verified outcome |
| --- | --- |
| 1 | Tested account isolation, score verification, unique selection, ownership, upload limits, revisions, password reset and logout. A separate restart check retrieved byte-identical data through a new API process using the original session. |
| 2 | Checked public and student layouts in Chromium from 320 to 1440 px, including 1081 px at the menu boundary. Tested keyboard menu dismissal and focus return. Selected axe checks passed on home, login, registration and the light and dark project dashboard. |
| 3 | Checked the catalogue to registration journey, phone validation, pending and eligible accounts, navigation, direct sign-in return, simulated service failure and successful retry. |
| 4 | Tested upload and download, staff marking and student feedback, forum replies, calendar navigation, final report, viva, certificates and contact enquiries. Checked historical feedback and missing attachments with synthetic records. |
| 5 | Passed 6 API tests, 4 frontend unit tests and 6 Chromium journeys. Frontend lint and production build passed. Both npm audits reported zero known vulnerabilities on this run. The [CI workflow](.github/workflows/verify.yml) is configured for pushes and pull requests. Hosted CI has not run here. |
| 6 | Passed all 20 checks after the rebrand, including 8 API tests, 4 unit tests and 8 Chromium journeys. Verified teacher approval, scope, reassignment, revocation, download, grading, activity filters and access denial. Tested teacher and admin screens from 320 to 1440 CSS pixels with selected axe checks. Frontend lint and the production build passed. Both npm audits reported zero known vulnerabilities. Checked demo seeding, indexes and first-admin setup on an isolated database. |

### Phase 6 implementation

- **Identity** — Chandni Academy name and moon-and-book mark across the public site, role-specific navigation, manifest, browser icons and account recovery. The existing deployment paths and session identifiers remain compatible.
- **Administration** — existing staff accounts manage teacher requests, student assignments, enrolment verification, reviews, certificates and support. Teacher applicants have no student enrolment and cannot sign in until approved.
- **Teaching** — one teacher per student, linked by account ID. Check each record, grade change and download against the current assignment. Display registration, selected projects, submissions, revisions and identifiable discussion contributions in IST. Overdue work follows the original academic schedule.
- **Review** — open a specific revision, download it and enter marks and feedback. The review queue includes every ungraded revision. A zero mark counts as graded.
- **Rollout** — review [teacher access and upgrade steps](README.md#teacher-and-admin-access). Create the new course assignment index. Verify existing staff access before approving teachers. Assign students explicitly. No new access is inferred from historical names.

### Release checklist

On 21 December 2026 the encrypted source backup was restored on an isolated server and checked against all nine collections. Rehearsal preserved 750 original registrations and 769 enrolments, with credentials excluded from the portal archive. Fifteen addresses require identity review. Follow [legacy identity review](README.md#legacy-identity-review) before releasing access. Check first-admin sign-in and password recovery delivery separately.

The [Vercel production configuration](README.md#vercel-production-configuration) covers both project roots, domain routing, the upload limit and smoke checks. Keep the old production deployment available until the new backend and frontend have passed their checks.

The two production projects track `main`. Both legacy frontend domains redirect to [Chandni Academy](https://chandniacademy.vercel.app). Confirm that the direct and proxied health endpoints both return HTTP 200 and `{"ready":true}` before opening registration. The API suite covers database readiness and anonymous access during an outage. CI uses Ubuntu 24.04 for compatibility with the locked Chromium installer.

- [ ] Course team approves catalogue, projects, eligibility above 50, deadline targets, late work and who may review each record. Defaults are in [Content and assessment](README.md#content-and-assessment).
- [ ] Operations rehearses backup, restore, duplicate reconciliation and index creation on an isolated copy. Staff verify legacy scores and agree a recovery process for files whose original bytes are missing.
- [ ] Administrators verify each teacher’s identity independently, assign students and confirm that removing an assignment blocks access to both records and files.
- [ ] Administrators approve contact and privacy copy, configure HTTPS, cookies, trusted origins and SMTP, and grant reviewer access. Verify recovery email delivery and file limits through the actual host.
- [ ] QA verifies real iOS and Android devices, Safari and Firefox, keyboard and screen reader flows, slow connections and the staff workflow with representative data. The Chromium checks cover selected journeys and do not constitute accessibility certification.
- [ ] Release lead confirms hosted CI, deploys both services together and smoke-tests sign-in, submission, download and review. Monitor errors, storage and recovery delivery. Follow the rollback steps above on any data integrity regression.
