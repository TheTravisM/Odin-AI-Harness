import { Dialog } from 'radix-ui'
import { Menu, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { PineScenery } from '../../app/Scenery'
import { IconButton } from '../../components/ui/IconButton'
import { useMotionTransition } from '../../components/ui/motion'
import SidebarContent from './SidebarContent'
import { type NavId } from './SidebarNav'
import styles from './SidebarDrawer.module.css'

interface SidebarDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeNav: NavId
  onNavSelect: (id: NavId) => void
  // Closes the drawer when a conversation is opened (step 22).
  onThreadSwitched: () => void
}

// The drawer slides in on transform and the scrim fades (DESIGN.md motion
// rules); radix supplies the focus trap, Escape, and focus return. forceMount
// keeps the primitives mounted while AnimatePresence plays the exit.
// Step 22: it renders the same SidebarContent as the desktop column, so the
// nav and thread list cannot drift apart between the two surfaces.
export default function SidebarDrawer({
  open,
  onOpenChange,
  activeNav,
  onNavSelect,
  onThreadSwitched,
}: SidebarDrawerProps) {
  const transition = useMotionTransition()

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger asChild>
        <IconButton variant="bordered" className={styles.trigger} label="Open sidebar">
          <Menu aria-hidden="true" size={18} />
        </IconButton>
      </Dialog.Trigger>
      <Dialog.Portal forceMount>
        <AnimatePresence>
          {open && (
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className={styles.overlay}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={transition}
              />
            </Dialog.Overlay>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {open && (
            <Dialog.Content asChild forceMount>
              <motion.div
                className={styles.drawer}
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={transition}
              >
                <div className={styles.drawerHeader}>
                  <Dialog.Title className={styles.title}>Sidebar</Dialog.Title>
                  <Dialog.Close asChild>
                    <IconButton label="Close sidebar">
                      <X aria-hidden="true" size={18} />
                    </IconButton>
                  </Dialog.Close>
                </div>
                {/* Faded pines at the drawer bottom keep phones consistent
                    with the sidebar column (DESIGN.md). */}
                <PineScenery />
                <div className={styles.drawerContent}>
                  <SidebarContent
                    active={activeNav}
                    onSelect={onNavSelect}
                    onThreadSwitched={onThreadSwitched}
                  />
                </div>
              </motion.div>
            </Dialog.Content>
          )}
        </AnimatePresence>
      </Dialog.Portal>
    </Dialog.Root>
  )
}