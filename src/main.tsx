import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { keepClearOfSystemBars } from './utils/systemBars'
import { rememberRegistration } from './utils/updates'
import { registerSW } from 'virtual:pwa-register'

// Works offline, and updates itself when the app starts
registerSW({ immediate: true, onRegisteredSW: (_url, registration) => rememberRegistration(registration) })
keepClearOfSystemBars()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
