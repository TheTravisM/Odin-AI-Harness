import type { ComponentPropsWithoutRef } from 'react'
import styles from './Button.module.css'

// Shared outline pill button (the reference chip language). Only variants with
// a consumer are built; a filled variant waits for a control whose text pair
// passes 4.5:1 — the reference's only filled control is the icon send button,
// which passes as a graphic.
export function Button({ type = 'button', className, ...rest }: ComponentPropsWithoutRef<'button'>) {
  const classes = [styles.base, className].filter(Boolean).join(' ')
  return <button type={type} className={classes} {...rest} />
}