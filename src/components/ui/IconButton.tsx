import type { ComponentPropsWithoutRef } from 'react'
import styles from './IconButton.module.css'

type IconButtonVariant = 'ghost' | 'bordered'

interface IconButtonProps extends ComponentPropsWithoutRef<'button'> {
  /** Accessible name; icon-only controls carry no visible text. */
  label: string
  /** ghost: bare icon (default); bordered: the pill ring the reference wraps
      top-bar controls in (matches the theme pill). */
  variant?: IconButtonVariant
}

export function IconButton({
  label,
  variant = 'ghost',
  type = 'button',
  className,
  ...rest
}: IconButtonProps) {
  const classes = [styles.base, styles[variant], className].filter(Boolean).join(' ')
  return <button type={type} className={classes} aria-label={label} {...rest} />
}