import { Link } from 'react-router-dom'
import { BookOpen, FileUp, MessageCircle, UserPlus, ChevronRight } from 'lucide-react'
import { time } from '../services/academic'

const actions = {
  registration: [UserPlus, 'Registered for a course'],
  project: [BookOpen, 'Selected a project'],
  question: [MessageCircle, 'Asked a question'],
  reply: [MessageCircle, 'Replied in discussion'],
  submission: [FileUp, 'Submitted'],
  revision: [FileUp, 'Resubmitted'],
}

function taskName(key) {
  if (key === 'final') return 'Final report'
  if (key === 'viva') return 'Viva voce'
  return 'Week ' + key?.split('-')[1]
}

export function activityFor(students) {
  return students
    .flatMap((student) => student.activity.map((event) => ({ ...event, student })))
    .sort((a, b) => new Date(b.at) - new Date(a.at))
}

export function StudentActivity({ events, compact = false, record = false }) {
  if (!events.length) return <p className="small">No matching activity yet.</p>
  return (
    <ol className="activity-list">
      {events.map(({ student, type, work, at, detail, task, pending }, i) => {
        const [Icon, action] = actions[type]
        const description = action + (task ? ' ' + taskName(task) : '')
        const content = (
          <>
            <span className="event-icon">
              <Icon aria-hidden="true" />
            </span>
            <span className="event-text">
              {!record && <strong>{student.name}</strong>}
              <span>{description}</span>
              {detail && !compact && <span className="event-detail">{detail}</span>}
              <small>{time(at)}</small>
            </span>
            {!record &&
              (pending ? <span className="badge warn">Review</span> : <ChevronRight aria-hidden="true" />)}
          </>
        )
        return (
          <li key={work || student.id + type + at + i}>
            {record ? (
              <div className="activity-line">{content}</div>
            ) : (
              <Link className="activity-line" to={'/staff/' + student.id + (work ? '?work=' + work : '')}>
                {content}
              </Link>
            )}
          </li>
        )
      })}
    </ol>
  )
}
