import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import './lib/pwa' // escuta o aviso de "pode instalar" desde o início
import { isSupabaseConfigured } from './lib/supabase'
import { SetupRequiredPage } from './pages/SetupRequiredPage'

createRoot(document.getElementById('root')!).render(
  <StrictMode>{isSupabaseConfigured ? <App /> : <SetupRequiredPage />}</StrictMode>,
)
