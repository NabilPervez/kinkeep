import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { keepClearOfSystemBars } from './utils/systemBars'
import { startUpdates } from './utils/updates'

startUpdates()
keepClearOfSystemBars()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
