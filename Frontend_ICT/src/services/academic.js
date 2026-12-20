export const day = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Not scheduled'

export const time = (value) =>
  value
    ? new Date(value).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Kolkata',
      }) + ' IST'
    : 'Date unavailable'

export function weeklyProgress(work) {
  return new Set(work.filter((item) => /^week-[1-4]$/.test(item.task)).map((item) => item.task)).size
}

export function status(task, item, now = Date.now()) {
  if (item?.marks != null) return 'Graded'
  if (item) return item.legacy ? 'Historical' : 'In review'
  if (task.locked) return 'Upcoming'
  const left = Date.parse(task.dueAt) - now
  return left < 0 ? 'Overdue' : left <= 3 * 86400000 ? 'Due soon' : 'Open'
}

export function webLink(value) {
  if (!value || typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

export function updates(data) {
  if (!data) return []
  const { student, tasks, work } = data
  const list = []
  if (student.verifiedAt)
    list.push({ title: 'Enrolment verified', at: student.verifiedAt, path: '/StudentDashboard' })
  if (student.certificateDate)
    list.push({ title: 'Certificate issued', at: student.certificateDate, path: '/profile' })
  for (const record of work) {
    const task = tasks.find((t) => t.key === record.task)
    if (record.createdAt)
      list.push({
        title: task?.title + ' received',
        at: record.createdAt,
        path: '/submit/' + record.task,
      })
    if (record.reviewedAt)
      list.push({ title: task?.title + ' feedback available', at: record.reviewedAt, path: '/grades' })
  }
  return list.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}
