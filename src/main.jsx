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

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
