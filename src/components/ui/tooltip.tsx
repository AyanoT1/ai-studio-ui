import * as React from 'react'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { cn } from '@/lib/utils'

export const TooltipProvider = ({
  children,
  delayDuration = 180,
}: {
  children: React.ReactNode
  delayDuration?: number
}) => (
  <TooltipPrimitive.Provider delayDuration={delayDuration} skipDelayDuration={100}>
    {children}
  </TooltipPrimitive.Provider>
)

export function Tooltip({
  content,
  children,
  side = 'top',
}: {
  content: React.ReactNode
  children: React.ReactNode
  side?: 'top' | 'right' | 'bottom' | 'left'
}) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={6}
          className={cn(
            'm3-pop z-50 rounded-lg bg-surface-container-highest px-2.5 py-1 text-xs font-medium text-on-surface shadow-md ring-1 ring-outline-variant'
          )}
        >
          {content}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}
