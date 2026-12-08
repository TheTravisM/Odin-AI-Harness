import { parse, wcagContrast } from 'culori'

const c = (s) => parse(s)
const pairs = [
  ['surface-L on accent-fill-L', 'oklch(97.6% 0.003 264.5)', 'oklch(65.2% 0.115 167.7)'],
  ['surface-D on accent-fill-D', 'oklch(19.5% 0.02 210)', 'oklch(70% 0.12 168)'],
  ['on-accent-soft-L on accent-fill-L', 'oklch(39.6% 0.072 173.1)', 'oklch(65.2% 0.115 167.7)'],
  ['on-accent-soft-D on accent-fill-D', 'oklch(86% 0.09 170)', 'oklch(70% 0.12 168)'],
  ['accent-strong-L on surface-L', 'oklch(55.3% 0.092 175.6)', 'oklch(97.6% 0.003 264.5)'],
  ['accent-strong-D on surface-D', 'oklch(78% 0.115 170)', 'oklch(19.5% 0.02 210)'],
  ['on-accent-soft-L on accent-strong-L', 'oklch(39.6% 0.072 173.1)', 'oklch(55.3% 0.092 175.6)'],
  ['on-accent-soft-D on accent-strong-D', 'oklch(86% 0.09 170)', 'oklch(78% 0.115 170)'],
  ['danger-L on page-L', 'oklch(45% 0.17 27)', 'oklch(95.5% 0.004 214.3)'],
  ['danger-D on surface-D', 'oklch(70% 0.13 27)', 'oklch(19.5% 0.02 210)'],
  ['text-L on accent-fill-L', 'oklch(45.3% 0.04 215.1)', 'oklch(65.2% 0.115 167.7)'],
  ['text-D on accent-fill-D', 'oklch(91% 0.015 215)', 'oklch(70% 0.12 168)'],
]
for (const [label, fg, bg] of pairs) {
  const ratio = wcagContrast(c(fg), c(bg))
  console.log(label.padEnd(38), ratio.toFixed(2), ratio >= 4.5 ? 'PASS 4.5' : ratio >= 3 ? '3:1 only' : 'FAIL')
}