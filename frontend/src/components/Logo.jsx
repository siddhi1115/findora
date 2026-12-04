import { ScanSearch } from 'lucide-react'
import { cn } from '../lib/utils'

export default function Logo({ dark = false, compact = false, className }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'relative flex h-10 w-10 items-center justify-center rounded-xl bg-aws-500 text-navy-950 shadow-glow',
          compact && 'h-9 w-9',
        )}
      >
        <span className="absolute inset-1 rounded-lg border border-navy-950/15" />
        <ScanSearch size={compact ? 20 : 22} strokeWidth={2.4} />
      </span>
      {!compact && (
        <span className="leading-none">
          <span
            className={cn(
              'font-display text-[19px] font-extrabold tracking-[0.18em]',
              dark ? 'text-white' : 'text-navy-950',
            )}
          >
            FINDORA
          </span>
          <span
            className={cn(
              'mt-1 block text-[8px] font-bold uppercase tracking-[0.21em]',
              dark ? 'text-navy-200' : 'text-slate-400',
            )}
          >
            Campus Lost & Found
          </span>
        </span>
      )}
    </div>
  )
}
