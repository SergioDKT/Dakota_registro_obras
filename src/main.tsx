import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Prototipo: fuentes servidas desde la propia app (antes, hoja de Google Fonts que bloqueaba el primer pintado).
// Solo los grosores en uso y solo caracteres latinos (incluye á, é, ñ, à, ç…).
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/geist-mono/latin-400.css'
import './index.css'
import './estilo-fichas/tokens.css'
import './estilo-fichas/estilo.css'
import './estilo-fichas/barra.css'
import './estilo-fichas/tableta.css'
import './estilo-fichas/movil.css'
import './estilo-fichas/cruce.css'
import './estilo-fichas/movimiento'
import './estilo-fichas/marca'
import './estilo-fichas/teclado'
import App from './App.tsx'

// Timeless tiene licencia: no puede acabar en la compilación (ver estilo-fichas/fuentes.css)
if (import.meta.env.DEV) import('./estilo-fichas/fuentes.css')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
