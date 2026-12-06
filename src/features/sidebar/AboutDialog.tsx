import { Dialog } from '../../components/ui/Dialog'
import styles from './SidebarDialogs.module.css'

interface AboutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

// Credits dialog (step 10): the libraries and fonts behind the app.
export default function AboutDialog({ open, onOpenChange }: AboutDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="About Odin"
      description="Built on open-source libraries and fonts."
    >
      <h3 className={styles.section}>Libraries</h3>
      <ul className={styles.credits}>
        <li>React and Vite</li>
        <li>assistant-ui</li>
        <li>motion</li>
        <li>radix-ui</li>
        <li>lucide-react</li>
        <li>zustand</li>
      </ul>
      <h3 className={styles.section}>Fonts</h3>
      <ul className={styles.credits}>
        <li>Inter Variable</li>
        <li>Cinzel Variable</li>
      </ul>
    </Dialog>
  )
}