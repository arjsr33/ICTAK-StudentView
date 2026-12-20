import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { SessionProvider, useSession, isReviewer } from './services/session'
import { Navbar, Footer } from './components/Navbar'
import { Loading, Retry, Resource, Heading, Action } from './components/UI'
import Home from './components/Home/Home'
import { Auth, Profile } from './components/Account'
import { Courses, Programme, NotFound } from './components/Courses'
import { Contact, Info, Sitemap } from './components/PublicPages'
import StudentDashboard, { ProjectDetails, Calendar, Notifications } from './components/StudentDashboard'
import ProjectDashboard from './components/ProjectDashboard'
import { Staff } from './components/Staff'
import { Review } from './components/StudentRecord'

function Protected({ children, staff = false }) {
  const { user, failure, retry } = useSession()
  const location = useLocation()
  if (user === undefined) return <Loading />
  if (failure) return <Retry error={failure} retry={retry} />
  if (!user)
    return (
      <Navigate
        to={staff ? '/login?view=teacher' : '/login'}
        state={{ from: location.pathname + location.search }}
        replace
      />
    )
  if (staff && !isReviewer(user)) return <Navigate to="/StudentDashboard" replace />
  return children
}
function Student({ page, tab }) {
  const { user, portal } = useSession()
  if (isReviewer(user)) return <Navigate to="/staff" replace />
  return (
    <Resource state={portal}>
      {(data) => {
        if (page === 'dashboard') return <StudentDashboard data={data} />
        if (page === 'details') return <ProjectDetails />
        if (page === 'notifications') return <Notifications />
        if (!data.assignment)
          return (
            <section className="narrow section">
              <Heading label="My project" title="Choose a project first">
                Your project workspace will be available after selection.
              </Heading>
              <Action to="/StudentDashboard">View available projects</Action>
            </section>
          )
        if (page === 'calendar') return <Calendar data={data} />
        return <ProjectDashboard data={data} tab={tab} />
      }}
    </Resource>
  )
}
const projectRoutes = {
  '/ProjectDashboard': 'submissions',
  '/projectOverview/:id': 'overview',
  '/references': 'resources',
  '/WeeklySubmission': 'submissions',
  '/submit/:taskId': 'submissions',
  '/FinalProjectSubmission': 'submissions',
  '/grades': 'grades',
  '/viva': 'submissions',
  '/discussion/:batch?': 'discussion',
}
export default function App() {
  return (
    <SessionProvider>
      <a className="skip btn" href="#content">
        Skip to content
      </a>
      <Navbar />
      <main id="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/programs/:slug" element={<Programme />} />
          <Route path="/sitemap" element={<Sitemap />} />
          <Route path="/contact" element={<Contact />} />
          {['about', 'admissions', 'placements', 'terms', 'privacy'].map((page) => (
            <Route key={page} path={'/' + page} element={<Info page={page} />} />
          ))}
          {['login', 'signup', 'teacher-request', 'forgot-password', 'reset-password'].map((mode) => (
            <Route key={mode} path={'/' + mode} element={<Auth key={mode} mode={mode} />} />
          ))}
          <Route
            path="/profile"
            element={
              <Protected>
                <Profile />
              </Protected>
            }
          />
          <Route
            path="/staff"
            element={
              <Protected staff>
                <Staff />
              </Protected>
            }
          />
          <Route
            path="/staff/:id"
            element={
              <Protected staff>
                <Review />
              </Protected>
            }
          />
          {Object.entries({
            '/StudentDashboard': 'dashboard',
            '/projectDetails/:id': 'details',
            '/calendar': 'calendar',
            '/notifications': 'notifications',
          }).map(([path, page]) => (
            <Route
              key={path}
              path={path}
              element={
                <Protected>
                  <Student page={page} />
                </Protected>
              }
            />
          ))}
          {Object.entries(projectRoutes).map(([path, tab]) => (
            <Route
              key={path}
              path={path}
              element={
                <Protected>
                  <Student tab={tab} />
                </Protected>
              }
            />
          ))}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </SessionProvider>
  )
}
