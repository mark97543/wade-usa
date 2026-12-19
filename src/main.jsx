/**
 * Application entry point.
 * Mounts the React tree inside:
 *  - StrictMode: highlights side-effect bugs in development (double-invokes effects)
 *  - BrowserRouter: enables client-side routing via react-router-dom
 *  - AuthProvider: exposes PocketBase session state across every route
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import './index.css'
import App from './App.jsx'

// Auto-recover once if a user's open tab requests a lazy chunk hash removed by a fresh deploy
const PRELOAD_RELOAD_KEY = 'iterviae:preload-reloaded'
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  if (!sessionStorage.getItem(PRELOAD_RELOAD_KEY)) {
    sessionStorage.setItem(PRELOAD_RELOAD_KEY, '1')
    window.location.reload()
  }
})
window.setTimeout(() => {
  sessionStorage.removeItem(PRELOAD_RELOAD_KEY)
}, 10000)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
