import { startTransition, useState } from 'react'
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { LockKeyhole, UserRound } from 'lucide-react'
import { api } from '../services/api'
import { useSession, isReviewer, roleName } from '../services/session'
import { Field, FileLink, Form, Heading } from './UI'
import { courses } from './Courses'

const modes = {
  'teacher-request': [
    'Request teacher access',
    'Register with your academy email. An administrator will review your request before you can access student records.',
    'Send request',
  ],
  login: ['Student login', 'Sign in to manage your coursework.', 'Sign in'],
  signup: ['Create your account', 'Register for a course to start your project journey.', 'Create account'],
  'forgot-password': [
    'Forgot your password?',
    'Enter your account email to request a reset link. If your address was used for multiple students, contact the academy to confirm your identity.',
    'Send reset link',
  ],
  'reset-password': ['Choose a new password', 'Use a password you do not use elsewhere.', 'Reset password'],
}
function Personal({ user }) {
  return (
    <>
      <Field
        label="Full name"
        name="name"
        required
        defaultValue={user?.name}
        autoComplete="name"
        maxLength={80}
      />
      <Field
        label="Phone number"
        name="phone"
        type="tel"
        required
        defaultValue={user?.phone}
        autoComplete="tel"
        help="10 digits, optionally prefixed with +91"
        maxLength={20}
      />
    </>
  )
}
export function Auth({ mode }) {
  const { changeUser } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const [token] = useState(() => location.hash.slice(1))
  const teacherLogin = mode === 'login' && params.get('view') === 'teacher'
  const requesting = mode === 'teacher-request'
  const [title, subtitle, button] = teacherLogin
    ? [
        'Teacher & admin login',
        'Use your academy account to review student activity and coursework.',
        'Sign in',
      ]
    : modes[mode]
  const signup = mode === 'signup' || requesting
  const login = mode === 'login'
  const reset = mode === 'reset-password'
  const course = courses.find((c) => c.id === params.get('course'))
  async function submit(data, form) {
    const values = Object.fromEntries(data)
    if (signup) values.accepted = data.has('accepted')
    if (reset) values.token = token
    const response = await api('/auth/' + (mode === 'signup' ? 'register' : mode), 'POST', values)
    if (requesting) {
      form.reset()
      return response.message
    }
    if (reset) {
      changeUser(null)
      navigate('/login', { replace: true, state: { reset: true } })
    } else if (signup || login) {
      // Commit the new identity together with its destination to avoid loading the portal twice.
      startTransition(() => {
        changeUser(response)
        const from = location.state?.from
        const destination = isReviewer(response)
          ? from?.startsWith('/staff')
            ? from
            : '/staff'
          : from || '/StudentDashboard'
        navigate(destination, { replace: true })
      })
    } else return response.message
  }
  return (
    <div className="auth section">
      <div className="panel stack">
        <span className="mark">{signup ? <UserRound /> : <LockKeyhole />}</span>
        <div>
          <h1>{title}</h1>
          <p className="lead">
            {location.state?.reset ? 'Password changed. Sign in with your new password.' : subtitle}
          </p>
        </div>
        <Form submit={submit} label={button}>
          {signup && <Personal />}
          {!reset && (
            <Field
              type="email"
              name="email"
              label="Email address"
              autoComplete="email"
              required
              maxLength={254}
            />
          )}
          {signup && !requesting && (
            <Field type="select" label="Course" name="batch" required defaultValue={course?.name || ''}>
              <option value="" disabled>
                Choose your course
              </option>
              {courses.map((c) => (
                <option key={c.id}>{c.name}</option>
              ))}
            </Field>
          )}
          {(login || signup || reset) && (
            <Field
              type="password"
              name="password"
              label={reset ? 'New password' : 'Password'}
              autoComplete={login ? 'current-password' : 'new-password'}
              minLength={login ? 1 : 10}
              help={!login && 'At least 10 characters'}
              required
            />
          )}
          {login && (
            <Link className="small-link" to="/forgot-password">
              Forgot password?
            </Link>
          )}
          {signup && (
            <label className="checkbox">
              <input type="checkbox" name="accepted" required />
              <span>
                I agree to the{' '}
                <Link to="/terms" target="_blank">
                  portal terms
                </Link>{' '}
                and have read the{' '}
                <Link to="/privacy" target="_blank">
                  privacy notice
                </Link>
                .
              </span>
            </label>
          )}
        </Form>
        <p className="small">
          {login ? (
            <>
              <Link to={teacherLogin ? '/login' : '/login?view=teacher'} state={location.state}>
                {teacherLogin ? 'Student login' : 'Teacher & admin login'}
              </Link>
              <br />
              {teacherLogin ? (
                <Link to="/teacher-request">Request teacher access</Link>
              ) : (
                <>
                  New to Chandni Academy? <Link to="/signup">Create an account</Link>
                </>
              )}
            </>
          ) : (
            <Link to={requesting ? '/login?view=teacher' : '/login'}>Back to sign in</Link>
          )}
        </p>
      </div>
    </div>
  )
}

export function Profile() {
  const { user, setUser, portal } = useSession()
  async function save(data) {
    setUser(await api('/auth/me', 'PATCH', Object.fromEntries(data)))
    portal.reload()
    return 'Profile saved.'
  }
  return (
    <div className="narrow section">
      <Heading title="My profile" label={roleName(user)}>
        {user.email}
      </Heading>
      <div className="stack">
        <Form className="panel" label="Save changes" submit={save}>
          <Personal user={user} />
        </Form>
        <div className="panel stack">
          <Link to="/forgot-password">Request a password reset</Link>
          {user.role === 'student' &&
            (portal.data?.student.certificateDate ? (
              <FileLink path="/students/certificate">Download certificate</FileLink>
            ) : (
              <p>Your certificate will appear here once issued.</p>
            ))}
        </div>
      </div>
    </div>
  )
}
