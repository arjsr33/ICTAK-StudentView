import { Link, useParams } from 'react-router-dom'
import {
  ArrowUpRight,
  BrainCircuit,
  ChartNoAxesCombined,
  Cloud,
  CodeXml,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'
import { Action, Back, Heading } from './UI'
import { useSession } from '../services/session'

export const courses = [
  [
    'fullstack',
    'Full Stack Development',
    6,
    'Beginner to advanced',
    CodeXml,
    'Build and deploy a full web application, from the interface to the database.',
    'React, Node.js, MongoDB and Express',
  ],
  [
    'datascience',
    'Data Science & Analytics',
    8,
    'Intermediate',
    ChartNoAxesCombined,
    'Analyse real datasets and turn findings into decisions with visual reports.',
    'Python, SQL, Tableau and machine learning',
  ],
  [
    'cloud',
    'Cloud Computing',
    4,
    'Intermediate',
    Cloud,
    'Deploy reliable services and learn to manage cloud infrastructure.',
    'AWS, Azure, Google Cloud and Docker',
  ],
  [
    'cybersecurity',
    'Cybersecurity',
    5,
    'Intermediate to advanced',
    ShieldCheck,
    'Protect networks and applications and practise responding to security incidents.',
    'Network security, secure development and risk assessment',
  ],
  [
    'ai',
    'Artificial Intelligence',
    7,
    'Advanced',
    BrainCircuit,
    'Train, evaluate and apply machine learning models in a practical project.',
    'Python, TensorFlow, PyTorch and deep learning',
  ],
  [
    'mobile',
    'Mobile App Development',
    5,
    'Intermediate',
    Smartphone,
    'Design accessible mobile interfaces and build an app for Android and iOS.',
    'React Native, Flutter, Swift and Kotlin',
  ],
].map(([id, name, months, level, Icon, description, topics]) => ({
  id,
  name,
  months,
  level,
  Icon,
  description,
  topics,
}))

export function Catalogue({ featured = false }) {
  return (
    <div className="grid">
      {courses
        .slice(0, featured ? 3 : courses.length)
        .map(({ id, name, Icon, months, level, description }) => (
          <Link className="course-card panel" to={'/programs/' + id} key={id}>
            <div className="between">
              <span className="mark">
                <Icon />
              </span>
              <ArrowUpRight />
            </div>
            <h3>{name}</h3>
            <p>{description}</p>
            <div className="course-meta">
              {months} months <span>·</span> {level}
            </div>
          </Link>
        ))}
    </div>
  )
}

export function Courses() {
  return (
    <div className="wrap section">
      <Heading title="Explore courses" label="Programmes">
        Choose a subject to see the skills you’ll practise and how to register.
      </Heading>
      <Catalogue />
    </div>
  )
}
export function Programme() {
  const { slug } = useParams()
  const { user } = useSession()
  const course = courses.find((c) => c.id === slug)
  if (!course) return <NotFound />
  return (
    <div className="narrow section">
      <Back to="/courses">All courses</Back>
      <div className="panel stack">
        <span className="mark">
          <course.Icon />
        </span>
        <h1>{course.name}</h1>
        <p>{course.description}</p>
        <div className="course-meta">
          {course.months} months · {course.level}
        </div>
        <h2>What you’ll learn</h2>
        <p>{course.topics}</p>
        <p>
          Confirm the next intake and prerequisites with the admissions team. Registration requests are
          reviewed before projects become available.
        </p>
        <div className="row">
          {!user && <Action to={'/signup?course=' + slug}>Register for this course</Action>}
          <Link to="/contact">Ask about this course</Link>
        </div>
      </div>
    </div>
  )
}
export function NotFound() {
  return (
    <div className="narrow section">
      <Heading label="404" title="Page unavailable">
        Check the address or return to the portal.
      </Heading>
      <Action to="/">Return home</Action>
    </div>
  )
}
