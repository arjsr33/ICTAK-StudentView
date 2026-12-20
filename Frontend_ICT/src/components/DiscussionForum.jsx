import { useState } from 'react'
import { api } from '../services/api'
import { useResource } from '../services/session'
import { time } from '../services/academic'
import { Form, Field, Resource, Status } from './UI'

function Question({ question, refresh }) {
  const [mode, setMode] = useState('')
  const path = '/discussions/' + question.id
  async function change(method, body, suffix = '') {
    await api(path + suffix, method, body)
    refresh()
  }
  return (
    <article className="receipt stack">
      <div className="between">
        <small>
          {question.author} · {time(question.createdAt)}
        </small>
        {question.resolved && <Status>Resolved</Status>}
      </div>
      <h3 className="preserve">{question.text}</h3>
      {question.replies.map((reply, i) => (
        <div className="review" key={i}>
          <small>
            {reply.author} · {time(reply.createdAt)}
          </small>
          <p className="preserve">{reply.text}</p>
        </div>
      ))}
      <div className="row">
        <button onClick={() => setMode('reply')}>Reply</button>
        {question.editable && (
          <>
            <button onClick={() => setMode('edit')}>Edit</button>
            <button onClick={() => setMode('resolve')}>
              {question.resolved ? 'Reopen' : 'Mark resolved'}
            </button>
            <button onClick={() => setMode('delete')}>Delete</button>
          </>
        )}
      </div>
      {mode && (
        <Form
          key={mode}
          submit={(form) => {
            if (mode === 'delete') return change('DELETE')
            if (mode === 'resolve') return change('PATCH', { resolved: !question.resolved })
            return change(
              mode === 'reply' ? 'POST' : 'PATCH',
              { text: form.get('text') },
              mode === 'reply' ? '/replies' : ''
            )
          }}
          label={
            {
              delete: 'Confirm deletion',
              reply: 'Post reply',
              edit: 'Save question',
              resolve: 'Confirm change',
            }[mode]
          }
        >
          {['edit', 'reply'].includes(mode) && (
            <Field
              name="text"
              label={mode === 'edit' ? 'Edit question' : 'Your reply'}
              required
              type="textarea"
              maxLength={1500}
              defaultValue={mode === 'edit' ? question.text : ''}
            />
          )}
          {mode === 'delete' && <p>Delete this question and all replies?</p>}
          <button type="button" onClick={() => setMode('')}>
            Cancel
          </button>
        </Form>
      )}
    </article>
  )
}
export default function DiscussionForum() {
  const state = useResource('/discussions')
  const [search, setSearch] = useState('')
  async function post(form) {
    await api('/discussions', 'POST', { text: form.get('text') })
    setSearch('')
    state.reload()
  }
  return (
    <Resource state={state}>
      {(questions) => {
        const matches = questions.filter((q) =>
          q.text.toLowerCase().includes(search.trim().toLowerCase())
        )
        return (
          <div className="stack">
            <h2>Course discussion</h2>
            <Form submit={post} label="Post question">
              <Field
                name="text"
                type="textarea"
                rows={3}
                label="Ask your classmates"
                maxLength={1500}
                required
              />
            </Form>
            {questions.length > 0 && (
              <Field
                type="search"
                label="Search questions"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            )}
            {!matches.length && <p>{search ? 'No matching questions.' : 'No questions yet.'}</p>}
            {matches.map((q) => (
              <Question key={q.id} question={q} refresh={state.reload} />
            ))}
          </div>
        )
      }}
    </Resource>
  )
}
