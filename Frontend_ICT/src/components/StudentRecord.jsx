import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { roleName, useResource, useSession } from '../services/session'
import { api } from '../services/api'
import { time } from '../services/academic'
import { Back, Field, Form, Heading, Resource, Notice } from './UI'
import { Receipt } from './ProjectDashboard'
import { StudentActivity, activityFor } from './StudentActivity'

function LegacyHistory({ history }) {
  return (
    <section className="panel stack">
      <h2>Original records</h2>
      <p>These historical entries are unverified. Check them against the academy register.</p>
      <details>
        <summary>Registrations ({history.accounts.length})</summary>
        {history.accounts.map((row) => (
          <article className="receipt" key={row._id}>
            <strong>{row.name}</strong>
            <p>{[row.email, row.phone, row.batch].filter(Boolean).join(' · ')}</p>
            <small>Record {row._id}</small>
          </article>
        ))}
      </details>
      <details>
        <summary>Enrolments ({history.courses.length})</summary>
        {history.courses.map((row) => (
          <article className="receipt" key={row._id}>
            <strong>{row.s_name} · {row.s_course}</strong>
            <p>Score {row.s_exitscore ?? 'unrecorded'} · Grade {row.s_grade || 'unrecorded'}</p>
            <small>Record {row._id}</small>
          </article>
        ))}
      </details>
    </section>
  )
}

export function Review() {
  const { id } = useParams()
  const { user } = useSession()
  const admin = user.role === 'staff'
  const path = '/staff/students/' + id
  const state = useResource(path)
  const [saved, setSaved] = useState('')
  const [params] = useSearchParams()
  const focus = params.get('work')
  const save = (url, key) => async (form) => {
    const body = Object.fromEntries(form)
    body[key] = Number(body[key])
    await api(url, 'PUT', body)
    setSaved(key === 'marks' ? 'Review saved. The student can see your feedback.' : 'Enrolment saved.')
    state.reload()
  }
  return (
    <div className="wrap section desk">
      <Back to="/staff">{roleName(user)} dashboard</Back>
      <Resource state={state}>
        {({ student, teachers, assignment, tasks, work, history }) => (
          <>
            <Heading title={student.name} label="Student record">
              {student.email} · {student.course}
            </Heading>
            {saved && (
              <div className="heading">
                <Notice>{saved}</Notice>
              </div>
            )}
            <div className="record-grid" onChange={() => setSaved('')}>
              <section className="panel stack">
                <div className="between">
                  <h2>{assignment?.p_name || 'No project assigned'}</h2>
                  <Link to={focus ? '/staff/' + id : '/staff?view=reviews'}>
                    {focus ? 'Show all submissions' : 'Review queue'}
                  </Link>
                </div>
                {focus && !work.some((item) => item._id === focus) && (
                  <Notice error>Submission unavailable. Select another revision.</Notice>
                )}
                {!work.length && <p>No submissions yet.</p>}
                {work
                  .filter((entry) => !focus || entry._id === focus)
                  .map((entry) => (
                    <div className="stack" key={entry._id}>
                      <h3>{tasks.find((task) => task.key === entry.task)?.title}</h3>
                      <Receipt entry={entry} staff />
                      {!entry.legacy && !student.identityReview && (
                        <Form submit={save('/staff/work/' + entry._id, 'marks')} label="Save review">
                          <Field
                            type="number"
                            label="Marks out of 100"
                            name="marks"
                            min="0"
                            max="100"
                            required
                            defaultValue={entry.marks}
                          />
                          <Field
                            name="feedback"
                            type="textarea"
                            label="Mentor feedback"
                            maxLength={3000}
                            required
                            defaultValue={entry.feedback}
                          />
                        </Form>
                      )}
                    </div>
                  ))}
              </section>
              <div className="stack">
                <section className="panel stack">
                  <h2>Student progress</h2>
                  <div>
                    <strong>{student.weeks} of 4 weeks submitted</strong>
                    <progress aria-label="Weeks submitted" value={student.weeks} max="4" />
                  </div>
                  <p>
                    {student.verifiedAt
                      ? 'Verified exit score · ' + student.score + ' / 100'
                      : 'Awaiting verification'}
                  </p>
                  {student.overdue.length > 0 && <Notice>Overdue · {student.overdue.join(', ')}</Notice>}
                  <details>
                    <summary>Student activity ({student.activity.length})</summary>
                    <StudentActivity record events={activityFor([student])} />
                  </details>
                </section>
                {admin && student.identityReview && (
                  <Notice error>
                    Conflicting records share this address. Sign-in, password reset and record changes
                    are on hold until the academy verifies ownership of the coursework.
                  </Notice>
                )}
                {admin && history && <LegacyHistory history={history} />}
                {admin && !student.identityReview && (
                  <>
                    <Form
                      className="panel"
                      label="Save assignment"
                      submit={async (data) => {
                        await api(path + '/teacher', 'PUT', { teacherId: data.get('teacher') || null })
                        setSaved('Teacher assignment saved.')
                        state.reload()
                      }}
                    >
                      <h2>Teacher assignment</h2>
                      <Field
                        label="Assigned teacher"
                        type="select"
                        name="teacher"
                        defaultValue={student.teacherId || ''}
                      >
                        <option value="">Unassigned</option>
                        {teachers.map((teacher) => (
                          <option key={teacher._id} value={teacher._id}>
                            {teacher.name} · {teacher.email}
                          </option>
                        ))}
                      </Field>
                      <small>
                        This controls access to the record and files. The mentor name below is shown to the
                        student.
                      </small>
                    </Form>
                    <Form
                      className="panel"
                      submit={save(path, 'score')}
                      label={student.verifiedAt ? 'Update enrolment' : 'Verify enrolment'}
                    >
                      <h2>Course record</h2>
                      <Field
                        name="course"
                        label="Course"
                        required
                        defaultValue={student.course}
                        readOnly={!!assignment}
                      />
                      <Field
                        name="start"
                        type="date"
                        label="Start date"
                        required
                        defaultValue={student.start || ''}
                      />
                      <Field name="mentor" label="Mentor" required defaultValue={student.mentor || ''} />
                      <Field
                        name="score"
                        type="number"
                        min="0"
                        max="100"
                        label="Verified exit score"
                        required
                        defaultValue={student.score ?? ''}
                      />
                      <Field
                        name="grade"
                        label="Grade (optional)"
                        maxLength={20}
                        defaultValue={student.grade || ''}
                      />
                    </Form>
                    {student.verifiedAt && (
                      <Form
                        className="panel"
                        label={student.certificateDate ? 'Replace certificate' : 'Issue certificate'}
                        submit={async (form) => {
                          await api(path + '/certificate', 'POST', form)
                          setSaved('The certificate is available in the student’s profile.')
                          state.reload()
                        }}
                      >
                        <h2>Certificate</h2>
                        {student.certificateDate && <small>Issued {time(student.certificateDate)}</small>}
                        <Field
                          name="files"
                          label="Approved certificate"
                          type="file"
                          accept=".pdf"
                          required
                        />
                      </Form>
                    )}
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </Resource>
    </div>
  )
}
