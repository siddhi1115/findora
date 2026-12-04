import { Link } from 'react-router-dom'
import { ArrowRight, Clock3, Image as ImageIcon, MapPin, ScanText, Sparkles } from 'lucide-react'
import { assetUrl } from '../lib/api'
import { categoryEmoji, cn, formatDateTime, percent, scoreTone } from '../lib/utils'
import { ScoreBar, TypeBadge } from './ui'

function ScoreRing({ score }) {
  const value = Math.round((score || 0) * 100)
  return (
    <div className="relative flex h-[62px] w-[62px] shrink-0 items-center justify-center">
      <svg viewBox="0 0 44 44" className="absolute inset-0 h-full w-full -rotate-90">
        <circle cx="22" cy="22" r="18" fill="none" stroke="#eef2f7" strokeWidth="4" />
        <circle
          cx="22"
          cy="22"
          r="18"
          fill="none"
          stroke={value >= 75 ? '#059669' : value >= 50 ? '#FF9900' : '#94a3b8'}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={`${2 * Math.PI * 18}`}
          strokeDashoffset={`${2 * Math.PI * 18 * (1 - value / 100)}`}
        />
      </svg>
      <div className="text-center">
        <span className={cn('block font-display text-sm font-extrabold leading-none', scoreTone(score))}>
          {value}%
        </span>
        <span className="text-[7px] font-bold uppercase tracking-wider text-slate-400">match</span>
      </div>
    </div>
  )
}

export default function MatchCard({ match, detailed = false, weights }) {
  const report = match.other_report
  const image = assetUrl(report.image_url)
  const w = weights || { image: 0.4, text: 0.3, location: 0.2, time: 0.1 }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-aws-200 hover:shadow-card">
      <div className="flex gap-3.5">
        <Link
          to={`/reports/${report.id}`}
          className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-xl bg-navy-100"
        >
          {image ? (
            <img src={image} alt={report.name} className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-navy-800 to-navy-950 text-2xl">
              {categoryEmoji[report.category] || '📦'}
            </span>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <TypeBadge type={report.item_type} />
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {report.reference}
                </span>
              </div>
              <Link
                to={`/reports/${report.id}`}
                className="mt-1.5 block line-clamp-1 font-display text-sm font-extrabold text-navy-950 hover:text-aws-700"
              >
                {report.name}
              </Link>
              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] font-semibold text-slate-400">
                <span className="flex items-center gap-1">
                  <MapPin size={10} /> {report.location}
                </span>
                <span className="flex items-center gap-1">
                  <Clock3 size={10} /> {formatDateTime(report.occurred_at)}
                </span>
              </div>
            </div>
            <ScoreRing score={match.total_score} />
          </div>
        </div>
      </div>

      {detailed && (
        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <ScoreBar label="Image similarity" value={match.image_score} weight={w.image} icon={ImageIcon} />
          <ScoreBar label="Text similarity" value={match.text_score} weight={w.text} icon={ScanText} />
          <ScoreBar label="Location proximity" value={match.location_score} weight={w.location} icon={MapPin} />
          <ScoreBar label="Time proximity" value={match.time_score} weight={w.time} icon={Clock3} />
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-[9px] font-semibold text-slate-300">
          <Sparkles size={10} /> {match.engine}
        </span>
        <Link
          to={`/reports/${report.id}`}
          className="flex items-center gap-1 text-[11px] font-extrabold text-aws-700 hover:text-aws-600"
        >
          View report <ArrowRight size={12} />
        </Link>
      </div>
    </div>
  )
}
