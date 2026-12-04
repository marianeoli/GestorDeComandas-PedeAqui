import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import Delivery from './screens/Delivery'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {document.querySelector('meta[name="pedeaqui-delivery"]') ? <Delivery /> : <App />}
  </React.StrictMode>,
)
