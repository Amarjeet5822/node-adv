import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#13161f',
            color: '#f1f5f9',
            border: '1px solid rgba(255,255,255,0.08)',
            fontFamily: "'Inter', sans-serif",
            fontSize: '13.5px',
          },
          success: {
            iconTheme: { primary: '#25D366', secondary: '#13161f' },
          },
          error: {
            iconTheme: { primary: '#f87171', secondary: '#13161f' },
          },
          duration: 4000,
        }}
      />
    </BrowserRouter>
  </React.StrictMode>,
)
