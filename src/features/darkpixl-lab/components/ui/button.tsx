import type { ComponentProps } from 'react'
import styles from './button.module.css'

type Props = ComponentProps<'button'> & { variant?: 'ghost'; size?: 'icon' }

export function Button({ className, variant, size, type = 'button', ...props }: Props) {
  const classes = [styles.button, variant && styles[variant], size && styles[size], className]
  return <button {...props} type={type} className={classes.filter(Boolean).join(' ')} />
}
