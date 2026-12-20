import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFile } from 'node:fs/promises'

// Never send fixture credentials or test writes to a remote deployment.
async function localOnly(context) {
  await context.route('**/*', (route) =>
    new URL(route.request().url()).origin === 'http://127.0.0.1:31901' ? route.continue() : route.abort()
  )
}
test.beforeEach(async ({ context }) => localOnly(context))

async function signIn(page, account) {
  await page.goto('/login')
  await page.getByLabel('Email address').fill(account + '@example.test')
  await page.getByLabel('Password', { exact: true }).fill(process.env.ICTAK_TEST_PASSWORD)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.waitForURL(['staff', 'teacher'].includes(account) ? '**/staff' : '**/StudentDashboard')
  await expect(page.locator('main h1')).toBeVisible()
}

async function verifyLayout(page, widths) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 844 })
    await page.evaluate(() => document.fonts.ready)
    const issues = await page.evaluate(() => {
      const elements = [
        ...document.querySelectorAll('main, h1, form, input, select, textarea, a:not(.skip), button'),
      ]
      return elements
        .filter((el) => {
          if (el.closest('[hidden]') || !el.getClientRects().length) return false
          const rect = el.getBoundingClientRect()
          return rect.width < 1 || rect.left < -1 || rect.right > innerWidth + 1
        })
        .map((el) => el.tagName + '.' + el.className)
    })
    expect(issues, page.url() + ' at ' + width).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
}
async function accessibility(page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual([])
}

test('public routes, keyboard menu and tablet header', async ({ page }) => {
  await page.goto('/')
  await verifyLayout(page, [1440, 1081, 1024, 768, 390, 320])
  await expect(page.getByRole('link', { name: 'Student login' })).toBeInViewport()
  expect((await page.locator('h1').boundingBox()).y).toBeGreaterThanOrEqual(
    (await page.locator('header').boundingBox()).height
  )
  await page.getByLabel('Open menu').press('Enter')
  await expect(page.getByRole('link', { name: 'Register' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Open menu')).toBeFocused()
  await accessibility(page)
  for (const route of [
    'about',
    'courses',
    'admissions',
    'placements',
    'terms',
    'privacy',
    'sitemap',
    'programs/fullstack',
    'contact',
    'signup',
    'login',
    'forgot-password',
    'reset-password',
    'teacher-request',
    'unknown-page',
  ]) {
    await page.goto('/' + route)
    await expect(page.locator('main h1')).toBeVisible()
    await verifyLayout(page, [320, 390, 768, 1024, 1440])
    if (['login', 'signup'].includes(route)) await accessibility(page)
  }
})

test('enrolment retains course and pending student can update profile', async ({ page }) => {
  await page.goto('/programs/cloud')
  await page.getByRole('link', { name: 'Register for this course' }).click()
  await expect(page.locator('select')).toHaveValue('Cloud Computing')
  await page.getByLabel('Full name').fill('Browser Student')
  await page.getByLabel('Phone number').fill('123')
  await page.getByLabel('Email address').fill('browser@example.test')
  await page.getByLabel('Password').fill(process.env.ICTAK_TEST_PASSWORD)
  await page.getByRole('checkbox').check()
  const register = page.getByRole('button', { name: 'Create account' })
  await register.click()
  await expect(page.getByLabel('Phone number')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText('Enter 10 digits, optionally prefixed with +91.')).toBeVisible()
  await page.getByLabel('Phone number').fill('1000000001')
  await register.click()
  await expect(page.getByText('Awaiting assessment')).toBeVisible()
  await page.goto('/profile')
  await page.getByLabel('Full name').fill('Updated Name')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Profile saved.')).toBeVisible()
  await page.goto('/StudentDashboard')
  await expect(page.getByRole('heading', { name: 'Welcome, Updated' })).toBeVisible()
})

test('eligible student selects project and gets its real opening dates', async ({ page }) => {
  await signIn(page, 'learner')
  await page.getByText('Explore project').first().click()
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Select project' }).click()
  await expect(page.getByText('View requirements')).toBeVisible()
  await page.getByText('View requirements').click()
  await expect(page.getByText(/Opens /)).toBeVisible()
  await expect(page.locator('form')).toHaveCount(0)
})

test('mobile submission, attachment download, review and course feedback', async ({ page, browser }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page, 'student')
  await page.goto('/StudentDashboard')
  await expect(page.getByText('Welcome, Anu')).toBeVisible()
  await page.getByText('Open submission').click()
  await expect(page.getByLabel('Attachment')).toBeVisible()
  await verifyLayout(page, [1440, 1024, 768, 390, 320])
  await accessibility(page)
  const content = Buffer.from('%PDF-1.4\nSample work\n%%EOF')
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'coursework.pdf', mimeType: 'application/pdf', buffer: content })
  await page.getByRole('button', { name: 'Submit work' }).click()
  await expect(page.getByText('Submission receipt')).toBeVisible()
  await page.reload()
  const download = page.waitForEvent('download')
  await page.getByText(/coursework.pdf/).click()
  expect(await readFile(await (await download).path())).toEqual(content)
  const reviewContext = await browser.newContext({ baseURL: 'http://127.0.0.1:31901' })
  await localOnly(reviewContext)
  const reviewer = await reviewContext.newPage()
  await reviewer.goto('/')
  await reviewer.getByRole('main').getByRole('link', { name: 'Teacher & admin login' }).click()
  await reviewer.getByLabel('Email address').fill('teacher@example.test')
  await reviewer.getByLabel('Password', { exact: true }).fill(process.env.ICTAK_TEST_PASSWORD)
  await reviewer.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(reviewer.getByRole('heading', { name: 'Teacher dashboard' })).toBeVisible()
  await expect(reviewer.getByText('Admin actions')).toHaveCount(0)
  await expect(reviewer.getByText('Asha Nair')).toHaveCount(0)
  await verifyLayout(reviewer, [320, 390, 768, 1024, 1081, 1440])
  await accessibility(reviewer)
  await reviewer.getByRole('link', { name: 'All reviews' }).click()
  await expect(reviewer.getByRole('link', { name: 'Reviews', exact: true })).toHaveAttribute(
    'aria-current',
    'page'
  )
  await reviewer.getByRole('link', { name: /Anu Menon Submitted Week 1/ }).click()
  await expect(reviewer.getByRole('link', { name: /coursework.pdf/ })).toBeVisible()
  await expect(reviewer.getByText('Teacher assignment')).toHaveCount(0)
  await reviewer.getByLabel('Marks out of 100').fill('92')
  await reviewer.getByLabel('Mentor feedback').fill('Clear and concise.')
  await reviewer.getByRole('button', { name: 'Save review' }).click()
  await expect(reviewer.getByText('92 / 100')).toBeVisible()
  await verifyLayout(reviewer, [320, 1024])
  await reviewContext.close()
  await page.goto('/grades')
  await expect(page.getByText('Clear and concise.')).toBeVisible()
  for (const route of [
    'ProjectDashboard',
    'projectOverview/101',
    'calendar',
    'notifications',
    'grades',
    'references',
    'discussion',
    'profile',
    'WeeklySubmission',
    'FinalProjectSubmission',
    'viva',
  ]) {
    await page.goto('/' + route)
    await expect(page.locator('main h1')).toBeVisible()
    await expect(page.locator('.loading')).toHaveCount(0)
    await verifyLayout(page, [320, 390, 768, 1024, 1440])
    if (route === 'calendar') {
      await page.getByLabel('Next month').click()
      await page.getByLabel('Previous month').click()
      await expect(page.locator('.month-view')).toBeVisible()
    }
    if (route === 'ProjectDashboard') {
      await page.setViewportSize({ width: 390, height: 844 })
      await expect(page.getByLabel('Project section')).toBeVisible()
      await page.setViewportSize({ width: 1440, height: 900 })
      await accessibility(page)
      await page.getByLabel('Use dark theme').click()
      await accessibility(page)
    }
  }
})

test('deep link survives authentication and a failed dashboard load can recover', async ({ page }) => {
  await page.goto('/ProjectDashboard')
  await expect(page).toHaveURL(/login$/)
  await page.route('**/api/students/me', (route) =>
    route.fulfill({
      status: 503,
      json: { message: 'Course service unavailable' },
    })
  )
  await page.getByLabel('Email address').fill('student@example.test')
  await page.getByLabel('Password', { exact: true }).fill(process.env.ICTAK_TEST_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(/ProjectDashboard$/)
  await expect(page.getByText('Course service unavailable')).toBeVisible()
  await page.unroute('**/api/students/me')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'Weekly submissions' })).toBeVisible()
})

test('contact enquiries appear in the staff inbox', async ({ page }) => {
  await page.goto('/contact')
  await page.getByLabel('Full name').fill('Contact Test')
  await page.getByLabel('Email address').fill('enquiry@example.test')
  await page.getByLabel('Subject').fill('Admission dates')
  await page.getByLabel('Message', { exact: true }).fill('When does the next course start?')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByText(/support inbox/)).toBeVisible()
  await signIn(page, 'staff')
  await page.getByRole('link', { name: /^Inbox/ }).click()
  await expect(page.getByText('Admission dates')).toBeVisible()
  await page.getByRole('button', { name: 'Mark handled' }).click()
  await expect(page.getByText('Handled', { exact: true })).toBeVisible()
})

test('administrator assigns a teacher who can then find the student and filter activity', async ({
  page,
}) => {
  await signIn(page, 'staff')
  await expect(page.getByRole('heading', { name: 'Admin dashboard' })).toBeVisible()
  await verifyLayout(page, [320, 390, 768, 1024, 1440])
  await accessibility(page)
  await page.getByRole('link', { name: 'Assign teachers' }).click()
  await page.getByLabel('Find a student').fill('learner@example.test')
  await verifyLayout(page, [320, 390, 768, 1440])
  await page.getByRole('link', { name: /Asha Nair/ }).click()
  await page.getByLabel('Assigned teacher').selectOption({ label: 'Meera Das · teacher@example.test' })
  await page.getByRole('button', { name: 'Save assignment' }).click()
  await expect(page.getByText('Teacher assignment saved.')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Assigned teacher').locator('option:checked')).toContainText('Meera Das')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/$/)
  await signIn(page, 'teacher')
  await page.getByRole('link', { name: 'View my students' }).click()
  await expect(page.getByRole('heading', { name: 'Students', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /Asha Nair.*learner@example\.test/ })).toBeVisible()
  await page.getByRole('link', { name: 'Activity', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Student activity', exact: true })).toBeVisible()
  await page.getByLabel('Find a student').fill('Asha')
  await page.getByLabel('Activity', { exact: true }).selectOption('registration')
  await expect(page.getByText('Registered for a course')).toBeVisible()
  await expect(page.getByText('Anu Menon')).toHaveCount(0)
  await verifyLayout(page, [320, 390, 768, 1440])
})

test('admin approves a dedicated teacher request and students cannot open admin screens', async ({
  page,
}) => {
  await signIn(page, 'student')
  await page.goto('/staff?view=teachers')
  await expect(page).toHaveURL(/StudentDashboard$/)
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/login?view=teacher')
  await page.getByRole('link', { name: 'Request teacher access' }).click()
  await page.getByLabel('Full name').fill('Teacher Candidate')
  await page.getByLabel('Email address').fill('candidate@example.test')
  await page.getByLabel('Phone number').fill('1000000007')
  await expect(page.getByLabel('Course', { exact: true })).toHaveCount(0)
  await page.getByLabel('Password').fill(process.env.ICTAK_TEST_PASSWORD)
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Send request' }).click()
  await expect(page.getByText(/Teacher access requested/)).toBeVisible()
  await signIn(page, 'staff')
  await page.getByRole('link', { name: 'Manage teacher access' }).click()
  await page
    .getByLabel('Pending account')
    .selectOption({ label: 'Teacher Candidate · candidate@example.test' })
  await page.getByRole('checkbox', { name: /verified candidate/ }).check()
  await verifyLayout(page, [320, 390, 768, 1440])
  await page.getByRole('button', { name: 'Grant teacher access' }).click()
  await expect(page.getByRole('heading', { name: 'Teacher Candidate' })).toBeVisible()
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/login?view=teacher')
  await page.getByLabel('Email address').fill('candidate@example.test')
  await page.getByLabel('Password').fill(process.env.ICTAK_TEST_PASSWORD)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByText(/No students assigned yet/)).toBeVisible()
})
