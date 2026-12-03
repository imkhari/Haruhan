import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './app'
import '@fontsource-variable/noto-sans'
import '@fontsource-variable/noto-sans-kr'
import '@fontsource/itim/latin.css'
import '@fontsource/itim/vietnamese.css'
import '@fontsource/baloo-2/latin.css'
import '@fontsource/baloo-2/vietnamese.css'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
