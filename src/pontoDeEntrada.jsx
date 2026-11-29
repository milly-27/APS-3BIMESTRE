import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './estilos/estilosGlobais.css'
import Aplicacao from './aplicacao/Aplicacao.jsx'

// Conecta a aplicação React ao elemento raiz definido em index.html.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Aplicacao />
  </StrictMode>,
)
