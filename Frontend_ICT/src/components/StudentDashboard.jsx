import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CheckCheck,
  Files,
  GraduationCap,
} from 'lucide-react'
import { useSession, useResource } from '../services/session'
import { api } from '../services/api'
import { day, time, status, weeklyProgress } from '../services/academic'
import { Action, Back, Form, Heading, Resource, Status, Notice, FileLink } from './UI'

export function Progress({ work }) {
  const count = weeklyProgress(work)
  return (
    <div className="progress">
      <span>
        <strong>{count} of 4</strong> weeks submitted
      </span>
      <progress aria-label="Weekly submissions" value={count} max="4" />
    </div>
  )
}

export function TaskList({ tasks, work, dates = false }) {
  return (
    <div className="task-list">
      {tasks.map((task) => {
        const entry = work.find((item) => item.task === task.key)
        return (
          <Link className="task" key={task.key} to={'/submit/' + task.key}>
            <strong>{task.title}</strong>
            <span className="task-date">{dates ? time(task.dueAt) : 'Due ' + day(task.dueAt)}</span>
            <Status>{status(task, entry)}</Status>
            <ArrowRight />
          </Link>
        )
      })}
    </div>
  )
}

export function NextTask({ tasks, work }) {
  const task = tasks.find((t) => !work.some((item) => item.task === t.key))
  return (
    <div className="next-task between">
      <div>
        <div className="eyebrow">{task ? 'Next submission' : 'Submissions complete'}</div>
        <h2>{task ? task.title : 'All coursework received'}</h2>
        <p>{task ? 'Due ' + time(task.dueAt) : 'Check your feedback and assessment status.'}</p>
      </div>
      {task ? (
        <Action to={'/submit/' + task.key}>
          {task.locked ? 'View requirements' : 'Open submission'}
        </Action>
      ) : (
        <Action to="/grades">View grades</Action>
      )}
    </div>
  )
}

export default function StudentDashboard({ data }) {
  const { user } = useSession()
  const { student, assignment, projects, work, tasks } = data
  return (
    <div className="wrap section">
      <Heading
        title={'Welcome, ' + user.name.split(' ')[0]}
        label="Student dashboard"
        action={assignment && <Action to="/ProjectDashboard">My project</Action>}
      >
        {student.course}
      </Heading>
      <div className="stack">
        {assignment && (
          <section className="panel stack">
            <div className="between">
              <h2>{assignment.p_name}</h2>
              <Progress work={work} />
            </div>
            <NextTask tasks={tasks} work={work} />
            <div className="row">
              <Link to="/calendar">All deadlines</Link>
              <Link to="/discussion">Course discussion</Link>
              <Link to="/references">Resources</Link>
            </div>
          </section>
        )}
        <section className="panel stack">
          <div className="between">
            <h2>Course details</h2>
            {student.certificateDate && (
              <FileLink path="/students/certificate">Download certificate</FileLink>
            )}
          </div>
          <dl className="facts">
            <div>
              <dt>Mentor</dt>
              <dd>{student.mentor || 'Awaiting allocation'}</dd>
            </div>
            <div>
              <dt>Course start</dt>
              <dd>{student.start ? day(student.start) : 'Awaiting confirmation'}</dd>
            </div>
            <div>
              <dt>Exit score</dt>
              <dd>{student.score == null ? 'Awaiting assessment' : student.score + ' / 100'}</dd>
            </div>
            <div>
              <dt>Course grade</dt>
              <dd>{student.grade || 'Pending'}</dd>
            </div>
          </dl>
          {!student.verifiedAt ? (
            <Notice>
              Staff will verify your enrolment and record your exit score.{' '}
              <Link to="/contact">Contact support</Link>
            </Notice>
          ) : (
            !assignment &&
            student.score <= 50 && (
              <Notice>
                A verified exit score above 50 is required. Speak with your mentor about next steps.
              </Notice>
            )
          )}
        </section>
        {!assignment && (
          <section className="stack">
            <h2>Available projects</h2>
            {!projects.length && (
              <p>
                No projects have been published for this course yet.{' '}
                <Link to="/contact">Ask the team</Link>
              </p>
            )}
            <div className="grid">
              {projects.map((project) => (
                <div className="panel stack" key={project.id}>
                  <span className="mark">
                    <Files />
                  </span>
                  <h3>{project.name}</h3>
                  <p>{project.details}</p>
                  <Link to={'/projectDetails/' + encodeURIComponent(project.id)}>
                    Explore project <ArrowRight />
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

export function ProjectText({ project }) {
  const overview = [project?.overview].flat().filter(Boolean)
  return (
    <>
      <p>{project?.details || 'Ask your mentor for the full project brief.'}</p>
      {overview.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
      {[
        [project?.prerequisiteKnowledge, 'Prerequisites'],
        [project?.jobOpportunities, 'Related roles'],
      ].map(
        ([items, title]) =>
          items?.length > 0 && (
            <div key={title}>
              <h3>{title}</h3>
              <ul>
                {items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )
      )}
    </>
  )
}
export function ProjectDetails() {
  const { id } = useParams()
  const { portal } = useSession()
  const state = useResource('/students/projects/' + encodeURIComponent(id))
  const navigate = useNavigate()
  async function choose() {
    await api('/students/select-project', 'POST', { project: id })
    portal.reload()
    navigate('/ProjectDashboard', { replace: true })
  }
  return (
    <Resource state={state}>
      {({ project, selected, eligible }) => (
        <section className="narrow section">
          <Back to="/StudentDashboard">Dashboard</Back>
          <div className="panel stack">
            <div className="eyebrow">{project.course}</div>
            <h1>{project.name}</h1>
            {project.company && <p>{project.company}</p>}
            {project.backgroundImage && /^[\w-]+\.webp$/.test(project.backgroundImage) && (
              <img
                className="project-image"
                src={'/images/' + project.backgroundImage}
                alt=""
                onError={(e) => {
                  e.currentTarget.hidden = true
                }}
              />
            )}
            <ProjectText project={project} />
            {selected ? (
              <Action to="/ProjectDashboard">Open project</Action>
            ) : eligible ? (
              <Form label="Select project" submit={choose}>
                <label className="checkbox">
                  <input required type="checkbox" />I understand that I cannot change my selection in the
                  portal.
                </label>
              </Form>
            ) : (
              <Notice>Selection requires a verified score above 50 and no existing project.</Notice>
            )}
          </div>
        </section>
      )}
    </Resource>
  )
}

// Represent the Indian calendar date as a UTC midnight to keep the grid independent of the device zone.
function calendarDate(value) {
  const key = new Date(value).toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' })
  return new Date(key + 'T00:00:00Z')
}
export function Calendar({ data }) {
  const today = calendarDate(Date.now())
  const [offset, setOffset] = useState(0)
  const [selected, select] = useState(null)
  const year = today.getUTCFullYear()
  const month = today.getUTCMonth() + offset
  const start = new Date(Date.UTC(year, month, 1))
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const days = Array.from({ length: count }, (_, i) => Date.UTC(year, month, i + 1))
  const tasksFor = (date) => data.tasks.filter((task) => +calendarDate(task.dueAt) === date)
  function move(change) {
    setOffset(offset + change)
    select(null)
  }
  return (
    <div className="narrow section">
      <Heading label="My project" title="Deadline calendar">
        {data.assignment.p_name} · All dates in India Standard Time
      </Heading>
      <section className="panel stack">
        <div className="between month-title">
          <button className="icon-btn" aria-label="Previous month" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <h2 aria-live="polite">
            {start.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
          </h2>
          <button className="icon-btn" aria-label="Next month" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        </div>
        <div className="month-view">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <small key={d}>{d}</small>
          ))}
          {Array.from({ length: (start.getUTCDay() + 6) % 7 }, (_, i) => (
            <span key={'pad' + i} />
          ))}
          {days.map((date, i) => {
            const due = tasksFor(date)
            const current = date === +today ? 'date' : undefined
            return due.length ? (
              <button
                key={date}
                aria-current={current}
                aria-pressed={selected === date}
                aria-label={day(date) + ', ' + due.map((t) => t.title).join(', ')}
                onClick={() => select(selected === date ? null : date)}
              >
                {i + 1}
              </button>
            ) : (
              <span aria-current={current} key={date}>
                {i + 1}
              </span>
            )
          })}
        </div>
        <small>Highlighted dates have submissions due. Select a date to filter the list.</small>
        <div className="between">
          <h2>
            <CalendarDays /> {selected ? day(selected) : 'All deadlines'}
          </h2>
          {selected && <button onClick={() => select(null)}>Show all</button>}
        </div>
        <TaskList tasks={selected ? tasksFor(selected) : data.tasks} work={data.work} dates />
        <p className="small">
          You can still submit work after the target date. Contact your mentor for late submission
          guidance.
        </p>
      </section>
    </div>
  )
}
export function Notifications() {
  const { user, unread, setUser, notifications } = useSession()
  async function read() {
    const result = await api('/students/updates/read', 'POST')
    setUser({ ...user, ...result })
  }
  return (
    <div className="narrow section">
      <Heading
        title="Notifications"
        label="Student portal"
        action={
          unread > 0 && (
            <Form
              submit={read}
              label={
                <>
                  <CheckCheck />
                  Mark all read
                </>
              }
            />
          )
        }
      />
      <div className="panel">
        {notifications.length ? (
          notifications.map((n, i) => (
            <Link className="update" to={n.path} key={i}>
              <GraduationCap />
              <span>
                {n.title}
                <small>{time(n.at)}</small>
              </span>
              {(!user.lastSeenUpdates || Date.parse(n.at) > Date.parse(user.lastSeenUpdates)) && (
                <Status>New</Status>
              )}
            </Link>
          ))
        ) : (
          <p>No updates yet. Submission receipts and feedback will appear here.</p>
        )}
      </div>
    </div>
  )
}
