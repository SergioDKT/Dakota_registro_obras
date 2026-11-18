import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Prototipo: fuentes servidas desde la propia app (antes, hoja de Google Fonts que bloqueaba el primer pintado).
// Solo los grosores en uso y solo caracteres latinos (incluye á, é, ñ, à, ç…).
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/geist-mono/latin-400.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
