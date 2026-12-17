import { Moon, Sun } from 'lucide-react'
import { useState, type PropsWithChildren } from 'react'
import { IntlProvider } from 'use-intl'
import messages from './messages.json'
import styles from './Study.module.css'

export function Study({ children }: PropsWithChildren) {
  const [dark, setDark] = useState(true)

  return <IntlProvider locale="en" messages={messages} timeZone="UTC">
    <div className={styles.study} data-viewer-theme={dark ? 'dark' : 'light'}>
      <div className={styles.toolbar}>
        <label className={styles.theme}>
          {dark ? <Moon size={15} aria-hidden="true" /> : <Sun size={15} aria-hidden="true" />}
          {messages.Lab['viewer-dark-mode']}
          <input type="checkbox" role="switch" checked={dark} onChange={event => setDark(event.target.checked)} />
        </label>
      </div>
      {children}
    </div>
  </IntlProvider>
}
