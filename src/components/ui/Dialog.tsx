import type { ReactNode } from 'react'
import { Dialog as RadixDialog } from 'radix-ui'
import { X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { IconButton } from './IconButton'
import { useMotionTransition } from './motion'
import styles from './Dialog.module.css'

interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children?: ReactNode
  // Forwarded to Radix: runs when the content unmounts, before focus
  // returns to the element that opened the dialog. Call preventDefault()
  // to take over where focus lands (step 22: thread deletion moves focus
  // to the "New thread" button because the opening row is gone).
  onCloseAutoFocus?: (event: Event) => void
}

// Centered modal wrapper (the sidebar drawer in features/sidebar is the
// slide-in variant). radix supplies the focus trap, Escape, and focus return;
// forceMount + AnimatePresence play the enter/exit (DESIGN.md motion).
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  onCloseAutoFocus,
}: DialogProps) {
  const transition = useMotionTransition()

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal forceMount>
        <AnimatePresence>
          {open && (
            <RadixDialog.Overlay asChild forceMount>
              <motion.div
                className={styles.overlay}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={transition}
              />
            </RadixDialog.Overlay>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {open && (
            <RadixDialog.Content
              asChild
              forceMount
              onCloseAutoFocus={onCloseAutoFocus}
            >
              <motion.div
                className={styles.content}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={transition}
              >
                <RadixDialog.Title className={styles.title}>{title}</RadixDialog.Title>
                {description ? (
                  <RadixDialog.Description className={styles.description}>
                    {description}
                  </RadixDialog.Description>
                ) : null}
                {children}
                <RadixDialog.Close asChild className={styles.close}>
                  <IconButton label="Close">
                    <X aria-hidden="true" size={18} />
                  </IconButton>
                </RadixDialog.Close>
              </motion.div>
            </RadixDialog.Content>
          )}
        </AnimatePresence>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  )
}