import { Link, NavLink, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Download, MessageSquareText } from 'lucide-react'
import { useSession, useResource } from '../services/session'
import { api } from '../services/api'
import { time, status } from '../services/academic'
import { Back, Field, FileLink, Form, Notice, External, Resource, Status } from './UI'
import { ProjectText, Progress, NextTask, TaskList } from './StudentDashboard'
import DiscussionForum from './DiscussionForum'

const tabs = [
  ['overview', '/projectOverview/current', 'Overview'],
  ['submissions', '/ProjectDashboard', 'Submissions'],
  ['grades', '/grades', 'Grades'],
  ['resources', '/references', 'Resources'],
  ['discussion', '/discussion', 'Discussion'],
]

export function Receipt({ entry, staff = false }) {
  return (
    <article className="receipt stack">
      <div className="between">
        <h3>{entry.legacy ? 'Historical submission' : 'Submission receipt'}</h3>
        <Status>{entry.marks != null ? 'Graded' : entry.legacy ? 'Historical' : 'In review'}</Status>
      </div>
      <small>
        {time(entry.createdAt)} · Reference {entry._id}
      </small>
      {entry.filename &&
        (entry.legacy ? (
          <Notice>{entry.filename} · Original attachment unavailable. Contact your mentor.</Notice>
        ) : (
          <FileLink path={'/submissions/' + entry._id + '/file'}>
            {entry.filename} ({Math.ceil(entry.bytes / 1024)} KB)
          </FileLink>
        ))}
      {entry.links
        ?.split(/\s+/)
        .filter(Boolean)
        .map((url, i) => (
          <External href={url} key={i} />
        ))}
      {entry.comments && <p className="preserve">{entry.comments}</p>}
      {(entry.marks != null || entry.feedback) && (
        <div className="review">
          <strong>{entry.marks != null ? entry.marks + ' / 100' : 'Mentor feedback'}</strong>
          <p className="preserve">{entry.feedback}</p>
          {entry.reviewedAt && <small>Reviewed {time(entry.reviewedAt)}</small>}
        </div>
      )}
      {!staff && entry.legacy && <small>Submit a new revision to add an accessible file.</small>}
    </article>
  )
}

function Task({ task, data, project }) {
  const { portal } = useSession()
  const entries = data.work.filter((entry) => entry.task === task.key)
  const format =
    task.key === 'final'
      ? project?.finalReportFormat
      : task.key === 'viva'
        ? project?.vivaVoceFormat
        : project?.weeklySubmissionFormat
  async function submit(form) {
    const file = form.get('files')
    if (!file?.name) form.delete('files')
    if (file?.size > data.uploadMB * 1024 * 1024) throw new Error('Choose a smaller file.')
    if (!form.has('files') && !form.get('links').trim())
      throw new Error('Add a file or a link to your work.')
    await api('/submissions/' + task.key, 'POST', form)
    portal.reload()
  }
  return (
    <div className="stack">
      <div className="between">
        <h2>{task.title}</h2>
        <Status>{status(task, entries[0])}</Status>
      </div>
      <p>Due {time(task.dueAt)}</p>
      <p>{format || 'Include a link or file with a short description of your work.'}</p>
      {task.key === 'viva' && (
        <details>
          <summary>Viva guidelines</summary>
          <ol>
            <li>Introduce the project and your role.</li>
            <li>Explain your approach, results and challenges.</li>
            <li>Demonstrate the main workflow and discuss next steps.</li>
            <li>Prepare for questions from the reviewers.</li>
          </ol>
        </details>
      )}
      {entries.length > 0 && (
        <div className="stack">
          <h3>Submission history</h3>
          {entries.map((item) => (
            <Receipt key={item._id} entry={item} />
          ))}
        </div>
      )}
      {task.locked ? (
        <Notice>
          Opens {time(task.opensAt)}
          {task.key === 'viva' && ' after you submit the final report'}.
        </Notice>
      ) : (
        <Form submit={submit} label={entries.length ? 'Submit new revision' : 'Submit work'}>
          <Field
            type="textarea"
            name="links"
            label="Project links"
            rows={2}
            maxLength={3000}
            help="Use one full web address per line."
          />
          <Field
            type="file"
            label="Attachment"
            name="files"
            accept=".pdf,.doc,.docx,.zip,.rar"
            help={'PDF, DOC, DOCX, ZIP or RAR · Up to ' + data.uploadMB + ' MB'}
          />
          <Field type="textarea" label="Description (optional)" name="comments" maxLength={3000} />
          {entries.length > 0 && (
            <small>Previous versions and their feedback will stay in your history.</small>
          )}
        </Form>
      )}
    </div>
  )
}

function Grades({ data }) {
  return (
    <div className="stack">
      <h2>Grades and feedback</h2>
      {!data.work.length && <p>Your grades will appear here once your mentor reviews your work.</p>}
      {data.tasks.map((task) => {
        const items = data.work.filter((item) => item.task === task.key)
        return items.length ? (
          <section key={task.key} className="stack">
            <h3>
              <Link to={'/submit/' + task.key}>{task.title}</Link>
            </h3>
            {items.map((entry) => (
              <Receipt entry={entry} key={entry._id} />
            ))}
          </section>
        ) : null
      })}
    </div>
  )
}
function Materials({ links, project }) {
  const items = [...(project?.referenceMaterials || []), ...links.map((material) => ({ material }))]
  return (
    <div className="stack">
      <h2>Project resources</h2>
      {project?.project_url && <External href={project.project_url}>Project brief</External>}
      {items.map(({ week, material }, i) => (
        <div key={i}>
          <h3>{week ? 'Week ' + week : 'Reference ' + (i + 1)}</h3>
          <External href={material} />
        </div>
      ))}
      {!items.length && !project?.project_url && <p>Your mentor has not added any resources yet.</p>}
      <Link to="/discussion">
        <MessageSquareText /> Ask the course group
      </Link>
    </div>
  )
}

export default function ProjectDashboard({ data, tab = 'submissions' }) {
  const { taskId } = useParams()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { assignment, student, tasks, work } = data
  const taskKey =
    taskId || { '/finalprojectsubmission': 'final', '/viva': 'viva' }[pathname.toLowerCase()]
  const task = tasks.find((t) => t.key === taskKey)
  const materials = useResource(
    task || ['overview', 'resources'].includes(tab) ? '/projects/current' : null
  )
  return (
    <div className="workspace wrap section">
      <div className="between project-heading">
        <div>
          <div className="course-label">{student.course}</div>
          <h1>{assignment.p_name}</h1>
          <p className="small">Project mentor · {student.mentor || 'Pending'}</p>
        </div>
        <Progress work={work} />
      </div>
      <label className="project-choice">
        <span>Project section</span>
        <select value={tabs.find(([key]) => key === tab)[1]} onChange={(e) => navigate(e.target.value)}>
          {tabs.map(([key, url, title]) => (
            <option key={key} value={url}>
              {title}
            </option>
          ))}
        </select>
      </label>
      <nav aria-label="Project views" className="tabs">
        {tabs.map(([key, url, title]) => (
          <NavLink key={key} className={tab === key ? 'selected' : ''} to={url}>
            {title}
          </NavLink>
        ))}
      </nav>
      <section className="project-panel">
        {tab === 'submissions' && !taskKey && (
          <>
            <NextTask tasks={tasks} work={work} />
            <div className="inset">
              <h2>Weekly submissions</h2>
              <TaskList tasks={tasks.slice(0, 4)} work={work} />
              <h2>Final assessment</h2>
              <TaskList tasks={tasks.slice(4)} work={work} />
            </div>
          </>
        )}
        {taskKey && (
          <div className="inset">
            <Back to="/ProjectDashboard">All submissions</Back>
            {task ? (
              <Resource state={materials}>
                {({ project }) => <Task key={task.key} data={data} task={task} project={project} />}
              </Resource>
            ) : (
              <Notice error>Unknown submission.</Notice>
            )}
          </div>
        )}
        {tab === 'grades' && (
          <div className="inset">
            <Grades data={data} />
          </div>
        )}
        {tab === 'discussion' && (
          <div className="inset">
            <DiscussionForum />
          </div>
        )}
        {tab === 'overview' && (
          <Resource state={materials}>
            {({ project }) => (
              <div className="inset stack">
                <h2>Project overview</h2>
                <ProjectText project={project} />
                {project?.project_url && (
                  <External href={project.project_url}>
                    <Download />
                    Open project document
                  </External>
                )}
                <Link to="/references">View reference materials</Link>
              </div>
            )}
          </Resource>
        )}
        {tab === 'resources' && (
          <Resource state={materials}>
            {(info) => (
              <div className="inset">
                <Materials {...info} />
              </div>
            )}
          </Resource>
        )}
      </section>
    </div>
  )
}
