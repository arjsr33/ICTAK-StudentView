import { Link } from 'react-router-dom'
import { Heading, Field, Form } from './UI'
import { courses } from './Courses'
import { api } from '../services/api'

const pages = {
  about: [
    'About Chandni Academy',
    'Chandni Academy helps learners develop practical technology skills through courses, industry projects and mentoring.',
    [
      'Project-based learning',
      'Use the portal to choose an eligible project, review its brief and submit your work in stages.',
    ],
    [
      'Learning with others',
      'Discuss questions with your course group and use your mentor’s feedback to improve the next revision.',
    ],
  ],
  admissions: [
    'Admissions',
    'Start with the programme that fits your interests and experience.',
    [
      '1. Explore courses',
      'Check each course for its duration, starting level and the technologies it covers. Ask the team about current fees, requirements and intake dates.',
    ],
    [
      '2. Register',
      'Create an account with your course and contact details. A staff member will review your enrolment and record your assessment.',
    ],
    [
      '3. Start your project',
      'Once your verified exit score is above 50, choose an available project from the dashboard.',
    ],
  ],
  placements: [
    'Career and placement support',
    'Use your coursework to demonstrate the skills you can bring to a team.',
    [
      'Prepare your portfolio',
      'Collect your project brief, working demo, repository and a concise explanation of your contribution. Remove private or restricted material before sharing.',
    ],
    [
      'Practise your interview',
      'Rehearse the problem, the decisions you made and the results. Review your mentor’s feedback before the viva.',
    ],
    [
      'Current opportunities',
      'Contact the placement team for the latest employer sessions, eligibility and application deadlines.',
    ],
  ],
  terms: [
    'Portal terms',
    'Use the portal for your own learning and authorised academic activities.',
    [
      'Accounts and submissions',
      'Keep sign-in details private. Submit work you have permission to share and acknowledge sources. Each upload creates a new revision.',
    ],
    [
      'Project commitments',
      'Project selection is final in the portal. Contact your mentor if you need help with a correction or a missed deadline.',
    ],
    [
      'Community',
      'Keep discussions relevant and respectful. Do not post confidential information or another student’s work without permission.',
    ],
  ],
  privacy: [
    'Privacy in the portal',
    'The portal uses account, course and assessment information to provide student services.',
    [
      'Records and access',
      'Administrators manage enrolments, teacher assignments, coursework, certificates and contact enquiries. Assigned teachers can see registration dates, project choices, submissions, course discussion contributions and reviews for their students. Classmates in your verified course can see your name and forum contributions.',
    ],
    [
      'Browser storage',
      'A session cookie keeps you signed in. Your browser stores your theme preference. Signing out clears the session cookie.',
    ],
    [
      'Your information',
      'Update your name and phone number in Profile. Use Contact to request a correction or ask about retention and deletion.',
    ],
  ],
}

export function Info({ page }) {
  const [title, lead, ...details] = pages[page]
  return (
    <article className="narrow section">
      <Heading label="Chandni Academy" title={title}>
        {lead}
      </Heading>
      <div className="panel prose">
        {details.map(([name, body]) => (
          <section key={name}>
            <h2>{name}</h2>
            <p>{body}</p>
          </section>
        ))}
        <div className="row">
          <Link to="/courses">Browse courses</Link>
          <Link to="/contact">Contact the team</Link>
        </div>
      </div>
    </article>
  )
}
export function Sitemap() {
  return (
    <div className="narrow section">
      <Heading title="Sitemap" />
      <div className="split panel">
        <div className="stack">
          <h2>Portal</h2>
          {Object.entries(pages).map(([key, [title]]) => (
            <Link to={'/' + key} key={key}>
              {title}
            </Link>
          ))}
          <Link to="/contact">Contact</Link>
          <Link to="/login">Student login</Link>
          <Link to="/login?view=teacher">Teacher &amp; admin login</Link>
          <Link to="/signup">Register</Link>
        </div>
        <div className="stack">
          <h2>Courses</h2>
          {courses.map((c) => (
            <Link key={c.id} to={'/programs/' + c.id}>
              {c.name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
export function Contact() {
  async function send(data, form) {
    const result = await api('/contact', 'POST', Object.fromEntries(data))
    form.reset()
    return 'Your message is in the support inbox. Reference ' + result.receipt
  }
  return (
    <div className="wrap section split">
      <div>
        <Heading title="Contact the team" label="Student support">
          Ask about a course, admission, placement or your student account.
        </Heading>
        <h3>Chandni Academy</h3>
        <p className="small">
          Please leave out passwords, identity documents and private assessment files.
        </p>
      </div>
      <Form submit={send} className="panel" label="Send message">
        <Field label="Full name" name="name" required maxLength={80} autoComplete="name" />
        <Field type="email" label="Email address" name="email" required autoComplete="email" />
        <Field type="tel" label="Phone number (optional)" name="phone" autoComplete="tel" />
        <Field label="Subject" name="subject" required maxLength={120} />
        <Field type="textarea" label="Message" name="message" maxLength={3000} required />
      </Form>
    </div>
  )
}
