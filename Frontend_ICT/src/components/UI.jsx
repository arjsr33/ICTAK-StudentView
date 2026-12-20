import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Download, ExternalLink, LoaderCircle } from 'lucide-react'
import { download } from '../services/api'
import { webLink } from '../services/academic'

export function Notice({ children, error = false }) {
  return children ? (
    <div className={'notice' + (error ? ' error' : '')} role={error ? 'alert' : 'status'}>
      {children}
    </div>
  ) : null
}
export function Loading() {
  return (
    <div className="loading" role="status">
      <LoaderCircle /> Loading…
    </div>
  )
}
export function Retry({ error, retry }) {
  return (
    <div className="wrap section">
      <Notice error>{error.message || error}</Notice>
      <button className="btn secondary" onClick={retry}>
        Try again
      </button>
    </div>
  )
}
export function Resource({ state, children }) {
  if (state.error) return <Retry error={state.error} retry={state.reload} />
  if (state.loading || !state.data) return <Loading />
  return children(state.data)
}
export function Heading({ label, title, children, action }) {
  return (
    <div className="heading between">
      <div>
        {label && <div className="eyebrow">{label}</div>}
        <h1>{title}</h1>
        {children && <div className="lead">{children}</div>}
      </div>
      {action}
    </div>
  )
}
export function Back({ to, children }) {
  return (
    <Link to={to} className="back">
      <ArrowLeft />
      {children}
    </Link>
  )
}
export function Action({ to, children, secondary = false }) {
  return (
    <Link to={to} className={'btn' + (secondary ? ' secondary' : '')}>
      {children}
      <ArrowRight />
    </Link>
  )
}
export function Status({ children }) {
  const tone = { Graded: 'good', 'In review': 'info', 'Due soon': 'warn', Overdue: 'bad', Open: 'info' }
  return <span className={'badge ' + (tone[children] || '')}>{children}</span>
}
export function FileLink({ path, children }) {
  return (
    <a className="file-link" href={download(path)} download>
      <Download />
      {children}
    </a>
  )
}
export function External({ href, children }) {
  const safe = webLink(href)
  return safe ? (
    <a className="file-link" href={safe} target="_blank" rel="noreferrer">
      {children || safe} <ExternalLink />
    </a>
  ) : (
    <span>{href}</span>
  )
}
export function Form({ children, submit, label, className = '', disabled = false }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  async function send(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      const result = await submit(new FormData(form), form)
      if (typeof result === 'string') setSuccess(result)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className={'stack ' + className} onSubmit={send}>
      {children}
      <Notice error>{error}</Notice>
      <Notice>{success}</Notice>
      <button type="submit" className="btn" disabled={disabled || busy}>
        {busy ? 'Please wait…' : label}
      </button>
    </form>
  )
}
export function Field({ label, type = 'text', children, help, ...props }) {
  const id = useId()
  const [error, setError] = useState('')
  const input = {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': help || error ? id + '-message' : undefined,
    onInvalid(event) {
      const field = event.currentTarget
      setError(
        type === 'tel' && field.validity.patternMismatch
          ? 'Enter 10 digits, optionally prefixed with +91.'
          : field.validationMessage
      )
    },
    onInput: () => setError(''),
    ...props,
  }
  if (type === 'tel') input.pattern = String.raw`(?:\+91)?(?:[\s\-]*[0-9]){10}[\s\-]*`
  if (type === 'email') input.pattern = String.raw`[^@\s]+@[^@\s]+\.[^@\s]+`
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {type === 'textarea' ? (
        <textarea rows={4} {...input} />
      ) : type === 'select' ? (
        <select {...input}>{children}</select>
      ) : (
        <input type={type} {...input} />
      )}
      {(help || error) && (
        <small id={id + '-message'} className={error ? 'validation' : undefined}>
          {error || help}
        </small>
      )}
    </div>
  )
}
