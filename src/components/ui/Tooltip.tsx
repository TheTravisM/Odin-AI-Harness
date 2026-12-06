import type { ReactElement } from 'react'
import { Tooltip as RadixTooltip } from 'radix-ui'
import styles from './Tooltip.module.css'

interface TooltipProps {
  /** Text in the bubble; the trigger keeps its own aria-label. */
  label: string
  children: ReactElement
  side?: 'top' | 'right' | 'bottom' | 'left'
}

// Wraps radix Tooltip: Provider + Root + Trigger (asChild, so the consumer's
// button receives the events instead of a nested button) + portalled Content.
// Keyboard users get the bubble on focus; pointer users get the provider delay.
export function Tooltip({ label, children, side = 'top' }: TooltipProps) {
  return (
    <RadixTooltip.Provider delayDuration={300}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content side={side} sideOffset={6} className={styles.content}>
            {label}
            <RadixTooltip.Arrow className={styles.arrow} />
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  )
}