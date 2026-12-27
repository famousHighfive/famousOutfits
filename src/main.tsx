import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { CartProvider } from './components/CartContext'
import ErrorBoundary from './components/ErrorBoundary'
import OpeningSplash from './components/OpeningSplash'
import { SettingsProvider } from './components/SettingsContext'
import { ThemeProvider } from './components/ThemeProvider'
import { ToastProvider } from './components/ToastProvider'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <SettingsProvider>
            <CartProvider>
              <OpeningSplash />
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </CartProvider>
          </SettingsProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </StrictMode>,
)
