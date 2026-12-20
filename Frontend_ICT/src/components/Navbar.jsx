import { startTransition, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Bell, LogOut, Menu, Moon, Sun, X } from 'lucide-react'
import { useSession, isReviewer, roleName } from '../services/session'
import { api } from '../services/api'
import { Notice } from './UI'

const publicLinks = [
  ['/', 'Home'],
  ['/courses', 'Courses'],
  ['/about', 'About'],
  ['/placements', 'Placements'],
  ['/contact', 'Contact'],
]
const studentLinks = [
  ['/StudentDashboard', 'Dashboard'],
  ['/ProjectDashboard', 'My project'],
  ['/calendar', 'Calendar'],
  ['/grades', 'Grades'],
]
export function Brand() {
  const { user } = useSession()
  return (
    <Link className="brand" to="/">
      <img src="/favicon.svg" alt="" width="42" height="42" />
      <span>
        Chandni Academy<small>{roleName(user) || 'Learning'} portal</small>
      </span>
    </Link>
  )
}

export function Navbar() {
  const { user, changeUser, unread } = useSession()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [open, setOpen] = useState(false)
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark')
  const [error, setError] = useState('')
  const menu = useRef()
  const staff = isReviewer(user)
  const links = !user
    ? publicLinks
    : staff
      ? [
          ['/staff', roleName(user) + ' dashboard'],
          ['/courses', 'Courses'],
        ]
      : studentLinks
  useEffect(() => {
    setOpen(false)
    window.scrollTo(0, 0)
    const section = pathname.split('/')[1].toLowerCase()
    const titles = {
      studentdashboard: 'Dashboard',
      projectdashboard: 'My project',
      grades: 'Grades',
      submit: 'Submit work',
      calendar: 'Calendar',
      profile: 'Profile',
      staff: (roleName(user) || 'Staff') + ' dashboard',
      projectoverview: 'Project overview',
      discussion: 'Course discussion',
      notifications: 'Notifications',
      references: 'Resources',
      viva: 'Viva voce',
      weeklysubmission: 'Weekly submissions',
      finalprojectsubmission: 'Final report',
      projectdetails: 'Project details',
    }
    document.title =
      (titles[section] || document.querySelector('h1')?.textContent || 'Learning portal') +
      ' · Chandni Academy'
  }, [pathname, search, user])
  function theme() {
    document.documentElement.dataset.theme = dark ? 'light' : 'dark'
    localStorage.setItem('theme', document.documentElement.dataset.theme)
    setDark(!dark)
  }
  async function logout() {
    try {
      await api('/auth/logout', 'POST')
      startTransition(() => {
        changeUser(null)
        setOpen(false)
        navigate('/', { replace: true })
      })
    } catch (e) {
      setError(e.message)
    }
  }
  return (
    <header
      className="site-header"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          setOpen(false)
          menu.current.focus()
        }
      }}
    >
      <div className="wrap bar">
        <Brand />
        <div className="tools">
          <button
            className="icon-btn"
            aria-label={dark ? 'Use light theme' : 'Use dark theme'}
            onClick={theme}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          {user && !staff && (
            <Link
              className="icon-btn"
              to="/notifications"
              aria-label={'Notifications, ' + unread + ' unread'}
            >
              <Bell />
              {unread > 0 && <span className="dot" />}
            </Link>
          )}
          <button
            ref={menu}
            className="icon-btn menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="site-nav"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <nav
          id="site-nav"
          aria-label="Main"
          className={open ? 'is-open' : ''}
          onClick={(event) => {
            if (event.target.closest('a')) setOpen(false)
          }}
        >
          {links.map(([path, label]) => (
            <NavLink key={path} to={path}>
              {label}
            </NavLink>
          ))}
          {user ? (
            <>
              <NavLink to="/profile" className="avatar-link">
                <span className="avatar">{user.name?.slice(0, 1).toUpperCase()}</span>Profile
              </NavLink>
              <button className="logout" onClick={logout}>
                <LogOut /> Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Sign in</NavLink>
              <Link className="btn" to="/signup">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
      <Notice error>{error}</Notice>
    </header>
  )
}

export function Footer() {
  const { user } = useSession()
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="between">
          <Brand />
          <nav aria-label="Useful links">
            {[
              ['/courses', 'Courses'],
              ['/admissions', 'Admissions'],
              ['/placements', 'Placements'],
              ['/about', 'About'],
              ['/contact', 'Contact'],
            ].map(([to, label]) => (
              <Link key={to} to={to}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="between legal">
          <span>© {new Date().getFullYear()} Chandni Academy</span>
          <nav aria-label="Policies">
            {!user && <Link to="/login?view=teacher">Teacher &amp; admin login</Link>}
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/sitemap">Sitemap</Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}
