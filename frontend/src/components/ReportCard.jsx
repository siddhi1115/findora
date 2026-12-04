import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Camera, MapPin, Sparkles, Users } from 'lucide-react'
import { assetUrl } from '../lib/api'
import { categoryEmoji, cn, formatDateTime, percent, timeAgo } from '../lib/utils'
import { StatusBadge, TypeBadge } from './ui'

export default function ReportCard({ report, compact = false }) {
  const [imageError, setImageError] = useState(false)
  const image = assetUrl(report.image_url)

  return (
    <Link
      to={`/reports/${report.id}`}
      className="card card-hover group flex flex-col overflow-hidden"
    >
      <div className={cn('relative overflow-hidden bg-navy-100', compact ? 'h-36' : 'h-44')}>
        {image && !imageError ? (
          <img
            src={image}
            alt={report.name}
            loading="lazy"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-navy-900 via-navy-800 to-navy-700">
            <span className="text-4xl opacity-80">{categoryEmoji[report.category] || '📦'}</span>
            <span className="absolute bottom-3 left-3 flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.1em] text-white/50">
              <Camera size={11} /> No photo
            </span>
          </div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          <TypeBadge type={report.item_type} />
          <StatusBadge status={report.status} />
        </div>
        {report.top_match_score != null && (
          <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-navy-950/80 px-2.5 py-1 text-[10px] font-extrabold text-white backdrop-blur">
            <Sparkles size={10} className="text-aws-400" />
            {percent(report.top_match_score)} match
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4.5 p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.13em] text-aws-600">
              {report.category}
            </p>
            <h3 className="mt-1 line-clamp-2 font-display text-[15px] font-extrabold leading-[1.35] text-navy-950 transition group-hover:text-aws-700">
              {report.name}
            </h3>
          </div>
          <ArrowUpRight
            size={17}
            className="mt-1 shrink-0 text-slate-300 transition group-hover:text-aws-500"
          />
        </div>

        {!compact && (
          <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{report.description}</p>
        )}

        <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-semibold text-slate-400">
          <span className="flex items-center gap-1">
            <MapPin size={12} className="text-aws-500" />
            <span className="line-clamp-1">{report.location}</span>
          </span>
          <span>{formatDateTime(report.occurred_at)}</span>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full text-[8px] font-extrabold text-white"
              style={{ backgroundColor: report.reporter?.avatar_color }}
            >
              {report.reporter?.initials}
            </span>
            {report.reporter?.name}
          </span>
          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
            {report.claim_count > 0 && (
              <span className="flex items-center gap-1">
                <Users size={11} /> {report.claim_count}
              </span>
            )}
            <span>{timeAgo(report.created_at)}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}
