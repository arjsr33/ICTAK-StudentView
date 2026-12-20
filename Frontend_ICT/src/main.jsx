import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/inter'
import './index.css'
import App from './App'

document.documentElement.dataset.theme = localStorage.getItem('theme') || 'light'
for (const key of ['token', 'user', 'userEmail']) localStorage.removeItem(key)
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)
