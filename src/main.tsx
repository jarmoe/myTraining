import { createRoot } from 'react-dom/client'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './figure/figure.css'
import './app.css'
import { registerSW } from 'virtual:pwa-register'
import { App } from './App'
import { toast } from './ui/kit'

createRoot(document.getElementById('root')!).render(<App />)

const update = registerSW({
  onNeedRefresh: () => toast('Det finnes en ny versjon.', { label: 'Oppdater', run: () => void update(true) }, true),
})
// Asks the phone not to clear the training data when it runs low on space.
void navigator.storage?.persist?.()
