import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Users,
  ClipboardCheck,
  Clock3,
  RefreshCw,
  GraduationCap,
  UserRoundCheck,
  ChevronRight,
} from 'lucide-react'
import { useResource, useSession, roleName } from '../services/session'
import { api } from '../services/api'
import { time } from '../services/academic'
import { Field, Form, Heading, Resource, Notice } from './UI'
import { activityFor, StudentActivity } from './StudentActivity'
import TeacherAccess from './TeacherAccess'

function Inbox({ enquiries, reload }) {
  return (
    <section className="panel stack">
      <h2>Support inbox</h2>
      {!enquiries.length && <p>No enquiries yet.</p>}
      {enquiries.map((entry) => (
        <article className="stack receipt" key={entry._id}>
          <h3>{entry.subject}</h3>
          <small>
            {entry.name} · {time(entry.createdAt)}
          </small>
          <p className="preserve">{entry.message}</p>
          <p>
            <a href={'mailto:' + entry.email}>{entry.email}</a> {entry.phone}
          </p>
          {entry.handled ? (
            <small>Handled</small>
          ) : (
            <Form
              label="Mark handled"
              submit={async () => {
                await api('/staff/enquiries/' + entry._id, 'PATCH')
                reload()
              }}
            />
          )}
        </article>
      ))}
    </section>
  )
}

function Roster({ students, teachers, admin }) {
  return (
    <div className="roster">
      {!students.length && <p>No students match this view.</p>}
      {students.map((person) => {
        const teacher = teachers.find((t) => t._id === person.teacherId)
        const pending = person.activity.filter((item) => item.pending).length
        return (
          <Link to={'/staff/' + person.id} key={person.id} className="roster-entry">
            <span>
              <strong>{person.name}</strong>
              <small>{person.email}</small>
            </span>
            <span>
              {person.course}
              <small>{person.project || 'No project selected'}</small>
              {admin && <small>{teacher ? 'Teacher · ' + teacher.name : 'No teacher assigned'}</small>}
            </span>
            <span>
              {person.weeks} of 4 weeks submitted
              <progress aria-label={person.name + ' weekly progress'} value={person.weeks} max="4" />
              {person.overdue.length > 0 && (
                <small className="late">Overdue · {person.overdue.join(', ')}</small>
              )}
            </span>
            <span className={'badge ' + (!person.verifiedAt || pending ? 'warn' : 'good')}>
              {person.identityReview
                ? 'Check identity'
                : !person.verifiedAt ? 'Verify enrolment' : pending ? pending + ' to review' : 'Verified'}
            </span>
            <ChevronRight aria-hidden="true" />
          </Link>
        )
      })}
    </div>
  )
}

function Directory({ view, students, teachers, admin }) {
  const [query, setQuery] = useState('')
  const [course, setCourse] = useState('')
  const [type, setType] = useState('')
  const courses = [...new Set(students.map((s) => s.course).filter(Boolean))].sort()
  const visible = students.filter(
    (s) =>
      (!course || s.course === course) &&
      [s.name, s.email, s.project].join(' ').toLowerCase().includes(query.trim().toLowerCase()) &&
      (view !== 'overdue' || s.overdue.length > 0) &&
      (view !== 'pending' || !s.verifiedAt) &&
      (view !== 'projects' || s.project)
  )
  const feed = view === 'activity' || view === 'reviews'
  const title = {
    students: 'Students',
    activity: 'Student activity',
    reviews: 'Awaiting review',
    pending: 'Pending enrolments',
    overdue: 'Students with overdue work',
    projects: 'Active projects',
  }[view]
  return (
    <section className="panel stack">
      <h2>{title}</h2>
      <div className="roster-filters">
        <Field
          type="search"
          label="Find a student"
          placeholder="Name, email or project"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <Field type="select" label="Course" value={course} onChange={(e) => setCourse(e.target.value)}>
          <option value="">All courses</option>
          {courses.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </Field>
        {view === 'activity' && (
          <Field type="select" label="Activity" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">All activity</option>
            <option value="registration">Registrations</option>
            <option value="project">Project selections</option>
            <option value="submission">Submissions</option>
            <option value="revision">Revisions</option>
            <option value="question">Questions</option>
            <option value="reply">Replies</option>
          </Field>
        )}
      </div>
      {feed ? (
        <StudentActivity
          events={activityFor(visible).filter((a) =>
            view === 'reviews' ? a.pending : !type || a.type === type
          )}
        />
      ) : (
        <Roster students={visible} teachers={teachers} admin={admin} />
      )}
    </section>
  )
}

function Dashboard({ data, reload }) {
  const { user } = useSession()
  const admin = user.role === 'staff'
  const { students, enquiries, requests } = data
  const [params] = useSearchParams()
  const events = activityFor(students)
  const pending = events.filter((a) => a.pending)
  const unverified = students.filter((s) => !s.verifiedAt)
  const overdue = students.filter((s) => s.overdue.length)
  const open = enquiries.filter((e) => !e.handled).length
  const tabs = {
    overview: 'Overview',
    students: 'Students',
    activity: 'Activity',
    reviews: 'Reviews',
    ...(admin && {
      teachers: 'Teachers' + (requests.length ? ' (' + requests.length + ')' : ''),
      inbox: 'Inbox' + (open ? ' (' + open + ')' : ''),
    }),
  }
  const stats = [
    ['students', Users, admin ? 'Students' : 'My students', students.length],
    ['reviews', ClipboardCheck, 'Awaiting review', pending.length],
    ['overdue', Clock3, 'Students overdue', overdue.length],
    admin
      ? ['pending', UserRoundCheck, 'To verify', unverified.length]
      : ['projects', GraduationCap, 'Active projects', students.filter((s) => s.project).length],
  ]
  const selected = params.get('view')
  const view =
    Object.hasOwn(tabs, selected) || stats.some(([key]) => key === selected) ? selected : 'overview'
  const page = (key) => '/staff?view=' + key
  return (
    <div className="wrap section desk">
      <Heading
        label="Chandni Academy"
        title={roleName(user) + ' dashboard'}
        action={
          <button className="btn secondary" onClick={reload}>
            <RefreshCw />
            Refresh
          </button>
        }
      >
        {admin
          ? 'Manage enrolments, teachers and student work.'
          : 'Track your students’ progress and review their latest work.'}
      </Heading>
      <div className="metrics">
        {stats.map(([key, Icon, title, number]) => (
          <Link
            className="metric"
            to={page(key)}
            key={key}
            aria-current={view === key ? 'page' : undefined}
          >
            <span className="event-icon">
              <Icon aria-hidden="true" />
            </span>
            <strong>{number}</strong>
            <span>{title}</span>
          </Link>
        ))}
      </div>
      <nav className="tabs" aria-label="Dashboard views">
        {Object.entries(tabs).map(([key, label]) => (
          <Link
            to={page(key)}
            key={key}
            className={view === key ? 'selected' : ''}
            aria-current={view === key ? 'page' : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      {view === 'overview' ? (
        !students.length && !admin ? (
          <Notice>No students assigned yet. Ask an administrator to assign your students.</Notice>
        ) : (
          <div className="overview-grid">
            <section className="panel stack">
              <div className="between">
                <h2>Recent student activity</h2>
                <Link to={page('activity')}>View all activity</Link>
              </div>
              <StudentActivity events={events.slice(0, 8)} compact />
            </section>
            <aside className="stack">
              <section className="panel stack">
                <div className="between">
                  <h2>Awaiting review</h2>
                  <Link to={page('reviews')}>All reviews</Link>
                </div>
                {pending.length ? (
                  <StudentActivity events={pending.slice(0, 4)} compact />
                ) : (
                  <p>No submissions awaiting review.</p>
                )}
              </section>
              <section className="panel stack">
                <h2>{admin ? 'Admin actions' : 'Student follow-up'}</h2>
                {admin && (
                  <>
                    <Link to={page('pending')}>Verify enrolments ({unverified.length})</Link>
                    <Link to={page('teachers')}>Manage teacher access</Link>
                    <Link to={page('students')}>Assign teachers</Link>
                    <Link to={page('inbox')}>Open enquiries ({open})</Link>
                  </>
                )}
                <Link to={page('overdue')}>View overdue work ({overdue.length})</Link>
                {!admin && <Link to={page('students')}>View my students</Link>}
              </section>
            </aside>
          </div>
        )
      ) : view === 'teachers' ? (
        <TeacherAccess {...data} reload={reload} />
      ) : view === 'inbox' ? (
        <Inbox enquiries={enquiries} reload={reload} />
      ) : (
        <Directory key={view} {...data} view={view} admin={admin} />
      )}
    </div>
  )
}

export function Staff() {
  const state = useResource('/staff')
  return <Resource state={state}>{(data) => <Dashboard data={data} reload={state.reload} />}</Resource>
}
