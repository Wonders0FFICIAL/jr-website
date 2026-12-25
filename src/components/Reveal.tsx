import type { ElementType, ReactNode } from 'react'

type Props = {
  children: ReactNode
  as?: ElementType
  className?: string
  delay?: number
}

export function Reveal({ children, as: Tag = 'div', className = '' }: Props) {
  return <Tag className={className || undefined}>{children}</Tag>
}
