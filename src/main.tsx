import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/jetbrains-mono'
import './index.css'
import App from './App'
import { loadBuiltInPyqs } from './lib/questions'

const render = () => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
// The PYQ bank is a separate chunk; the app still starts if it fails to load.
loadBuiltInPyqs().catch((e) => console.error('PYQ bank failed to load', e)).finally(render)
