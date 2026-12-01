import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { initDb } from '@/server/db'
import { App } from '@/app'
import './app/styles/index.css'

initDb()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
