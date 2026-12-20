import { useState } from 'react'
import { api } from '../services/api'
import { Field, Form, Notice } from './UI'

export default function TeacherAccess({ students, teachers, requests, reload }) {
  const [selected, setSelected] = useState('')
  const applicant = requests.find((s) => s._id === selected)
  const change = (id, email, enabled) => async (data) => {
    await api('/staff/teachers/' + id, 'PUT', { email, enabled, confirmed: data.has('confirm') })
    reload()
  }
  return (
    <div className="split">
      <section className="panel stack">
        <h2>Teachers</h2>
        <p>
          Assign or remove a teacher in each student’s record. Access follows the assignment immediately.
        </p>
        {!teachers.length && <Notice>No teacher accounts yet.</Notice>}
        {teachers.map((teacher) => {
          const count = students.filter((s) => s.teacherId === teacher._id).length
          return (
            <article key={teacher._id} className="receipt stack">
              <div>
                <h3>{teacher.name}</h3>
                <small>{teacher.email}</small>
              </div>
              <p>
                {count} assigned {count === 1 ? 'student' : 'students'}
              </p>
              {count ? (
                <small>Reassign all students before removing access.</small>
              ) : (
                <details>
                  <summary>Remove teacher access</summary>
                  <Form label="Remove access" submit={change(teacher._id, teacher.email, false)}>
                    <label className="checkbox">
                      <input name="confirm" type="checkbox" required />
                      End this account’s sessions and require fresh approval to sign in.
                    </label>
                  </Form>
                </details>
              )}
            </article>
          )
        })}
      </section>
      <section className="panel stack">
        <h2>Grant teacher access</h2>
        <p>
          Confirm the teacher’s identity and email outside the portal first. Approved teachers can review
          only assigned students.
        </p>
        {requests.length ? (
          <Form
            label="Grant teacher access"
            disabled={!applicant}
            submit={change(applicant?._id, applicant?.email, true)}
          >
            <Field
              type="select"
              label="Pending account"
              value={selected}
              required
              onChange={(event) => setSelected(event.target.value)}
            >
              <option value="">Select an account</option>
              {requests.map((s) => (
                <option value={s._id} key={s._id}>
                  {s.name} · {s.email}
                </option>
              ))}
            </Field>
            {applicant && (
              <label className="checkbox" key={applicant._id}>
                <input name="confirm" type="checkbox" required />I verified {applicant.email} and want to
                switch this account to teacher access.
              </label>
            )}
          </Form>
        ) : (
          <Notice>
            No outstanding requests. New teachers can request access from the teacher login page.
          </Notice>
        )}
      </section>
    </div>
  )
}
