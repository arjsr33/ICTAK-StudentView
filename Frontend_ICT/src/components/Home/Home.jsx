import { BookOpenCheck, Files, MessagesSquare } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSession, isReviewer, roleName } from '../../services/session'
import { Action } from '../UI'
import { Catalogue } from '../Courses'

export default function Home() {
  const { user } = useSession()
  return (
    <>
      <section className="hero">
        <img className="hero-photo" src="/assets/hero-bg.jpg" alt="" fetchPriority="high" />
        <div className="wrap">
          <div className="hero-copy">
            <div className="eyebrow">Chandni Academy</div>
            <h1>
              {user ? (
                'Welcome back, ' + user.name.split(' ')[0]
              ) : (
                <>
                  Learn by building <br />
                  real projects.
                </>
              )}
            </h1>
            <p>Explore technology courses, work on your project and get feedback from your mentor.</p>
            <div className="row">
              {user ? (
                isReviewer(user) ? (
                  <Action to="/staff">{roleName(user)} dashboard</Action>
                ) : (
                  <Action to="/StudentDashboard">My dashboard</Action>
                )
              ) : (
                <Action to="/login">Student login</Action>
              )}
              {user ? (
                <Link to="/courses" className="btn ghost">
                  Explore courses
                </Link>
              ) : (
                <Link to="/login?view=teacher" className="btn ghost">
                  Teacher &amp; admin login
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>
      <section className="wrap section">
        <div className="between section-title">
          <div>
            <div className="eyebrow">Course catalogue</div>
            <h2>Featured programmes</h2>
          </div>
          <Link to="/courses">View all courses</Link>
        </div>
        <Catalogue featured />
      </section>
      <section className="surface section">
        <div className="wrap">
          <h2 className="section-title">Inside the learning portal</h2>
          <div className="grid">
            {[
              [
                BookOpenCheck,
                'Choose a project',
                'Find a brief that fits your course and review the materials before you start.',
              ],
              [
                Files,
                'Track your submissions',
                'See upcoming deadlines and download previous versions of your work.',
              ],
              [
                MessagesSquare,
                'Get feedback',
                'Discuss questions with classmates and read your mentor’s comments.',
              ],
            ].map(([Icon, title, description]) => (
              <div className="stack" key={title}>
                <Icon className="accent-icon" />
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
