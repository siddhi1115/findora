import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Camera,
  Check,
  ImagePlus,
  Info,
  Loader2,
  MapPin,
  ScanSearch,
  Sparkles,
  Trash2,
  UploadCloud,
  WandSparkles,
} from 'lucide-react'
import { PageHeader } from '../components/ui'
import { useToast } from '../context/ToastContext'
import { api } from '../lib/api'
import { cn, toLocalInputValue } from '../lib/utils'

const defaultForm = {
  name: '',
  category: '',
  description: '',
  location: '',
  occurred_at: toLocalInputValue(new Date(Date.now() - 60 * 60 * 1000)),
}

export default function NewReport() {
  const [searchParams] = useSearchParams()
  const initialType = searchParams.get('type') === 'found' ? 'found' : 'lost'
  const [itemType, setItemType] = useState(initialType)
  const [form, setForm] = useState(defaultForm)
  const [options, setOptions] = useState({ categories: [], locations: [] })
  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiMeta, setAiMeta] = useState(null)
  const [systemStatus, setSystemStatus] = useState(null)
  const inputRef = useRef(null)
  const navigate = useNavigate()
  const toast = useToast()

  useEffect(() => {
    api.get('/reports/meta/options').then(setOptions).catch(() => {})
    api.get('/system/status').then(setSystemStatus).catch(() => {})
  }, [])

  useEffect(() => {
    setItemType(initialType)
  }, [initialType])

  useEffect(() => {
    if (!image) {
      setPreview('')
      return undefined
    }
    const url = URL.createObjectURL(image)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [image])

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))

  const chooseImage = (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please choose a JPEG, PNG, WEBP or GIF image.')
      return
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Image must be smaller than 8 MB.')
      return
    }
    setError('')
    setImage(file)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setDragOver(false)
    chooseImage(event.dataTransfer.files?.[0])
  }

  const generateDescription = async () => {
    if (!form.name.trim()) {
      setError('Add the item name before asking AI for a description.')
      return
    }
    setAiLoading(true)
    setError('')
    try {
      const response = await api.post('/ai/suggest-description', {
        item_type: itemType,
        name: form.name,
        category: form.category || 'Other',
        location: form.location,
        keywords: '',
      })
      setForm((current) => ({ ...current, description: response.suggestion }))
      setAiMeta(response)
      toast.info(`Description drafted with ${response.source}.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setAiLoading(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const payload = new FormData()
      payload.append('item_type', itemType)
      payload.append('name', form.name)
      payload.append('category', form.category)
      payload.append('description', form.description)
      payload.append('location', form.location)
      payload.append('occurred_at', form.occurred_at)
      if (image) payload.append('image', image)
      const report = await api.postForm('/reports', payload)
      toast.success(
        report.match_count > 0
          ? `Report created — ${report.match_count} potential matches found.`
          : 'Report created. We will notify you when a match appears.',
      )
      navigate(`/reports/${report.id}?new=1`)
    } catch (err) {
      setError(err.message)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setLoading(false)
    }
  }

  const typeCopy = useMemo(
    () =>
      itemType === 'lost'
        ? {
            title: 'Report a lost item',
            description: 'Give us the details so FINDORA can compare your item against every found report.',
            button: 'Publish lost report',
          }
        : {
            title: 'Report a found item',
            description: 'Help reunite an item with its owner. Keep sensitive proof details out of the public description.',
            button: 'Publish found report',
          },
    [itemType],
  )

  return (
    <div className="animate-fadeUp">
      <PageHeader
        eyebrow="Create report"
        title={typeCopy.title}
        description={typeCopy.description}
      />

      <form onSubmit={handleSubmit} className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-5">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {error}
            </div>
          )}

          <section className="card p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-extrabold text-navy-950">Report type</h2>
                <p className="text-xs font-medium text-slate-400">Lost reports match with found reports only.</p>
              </div>
              <span className="text-[10px] font-extrabold text-slate-300">STEP 1 / 3</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { type: 'lost', label: 'I lost an item', copy: 'Something went missing', icon: ScanSearch },
                { type: 'found', label: 'I found an item', copy: 'I picked something up', icon: BookOpenCheck },
              ].map((option) => (
                <button
                  key={option.type}
                  type="button"
                  onClick={() => setItemType(option.type)}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl border p-4 text-left transition',
                    itemType === option.type
                      ? option.type === 'lost'
                        ? 'border-rose-300 bg-rose-50 ring-2 ring-rose-100'
                        : 'border-teal-300 bg-teal-50 ring-2 ring-teal-100'
                      : 'border-slate-200 bg-white hover:border-slate-300',
                  )}
                >
                  <span
                    className={cn(
                      'rounded-xl p-2.5',
                      option.type === 'lost' ? 'bg-rose-100 text-rose-600' : 'bg-teal-100 text-teal-700',
                    )}
                  >
                    <option.icon size={19} />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-extrabold text-navy-950">{option.label}</span>
                    <span className="block text-[10px] font-medium text-slate-400">{option.copy}</span>
                  </span>
                  <span
                    className={cn(
                      'flex h-5 w-5 items-center justify-center rounded-full border',
                      itemType === option.type
                        ? 'border-aws-500 bg-aws-500 text-navy-950'
                        : 'border-slate-200 text-transparent',
                    )}
                  >
                    <Check size={12} strokeWidth={3} />
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-extrabold text-navy-950">Item details</h2>
                <p className="text-xs font-medium text-slate-400">Accurate fields improve every matching signal.</p>
              </div>
              <span className="text-[10px] font-extrabold text-slate-300">STEP 2 / 3</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="name" className="input-label">Item name</label>
                <input
                  id="name"
                  required
                  minLength={2}
                  maxLength={160}
                  value={form.name}
                  onChange={update('name')}
                  className="input-field"
                  placeholder={itemType === 'lost' ? 'e.g. Black iPhone 13 with blue case' : 'e.g. Set of keys with red tag'}
                />
              </div>
              <div>
                <label htmlFor="category" className="input-label">Category</label>
                <select id="category" required value={form.category} onChange={update('category')} className="input-field">
                  <option value="" disabled>Select a category</option>
                  {options.categories.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="location" className="input-label">Campus location</label>
                <input
                  id="location"
                  required
                  list="campus-locations"
                  value={form.location}
                  onChange={update('location')}
                  className="input-field"
                  placeholder="e.g. Central Library"
                />
                <datalist id="campus-locations">
                  {options.locations.map((location) => (
                    <option key={location} value={location} />
                  ))}
                </datalist>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="occurred_at" className="input-label">
                  {itemType === 'lost' ? 'When did you last see it?' : 'When did you find it?'}
                </label>
                <input
                  id="occurred_at"
                  type="datetime-local"
                  required
                  value={form.occurred_at}
                  max={toLocalInputValue(new Date())}
                  onChange={update('occurred_at')}
                  className="input-field"
                />
              </div>
              <div className="sm:col-span-2">
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="description" className="input-label mb-0">Description</label>
                  <button
                    type="button"
                    onClick={generateDescription}
                    disabled={aiLoading}
                    className="flex items-center gap-1.5 text-[10px] font-extrabold text-aws-700 hover:text-aws-600 disabled:opacity-50"
                  >
                    {aiLoading ? <Loader2 size={12} className="animate-spin" /> : <WandSparkles size={12} />}
                    {aiLoading ? 'Drafting…' : 'Suggest with AI'}
                  </button>
                </div>
                <textarea
                  id="description"
                  required
                  minLength={10}
                  maxLength={4000}
                  rows={6}
                  value={form.description}
                  onChange={update('description')}
                  className="input-field resize-none leading-6"
                  placeholder="Describe colour, brand, identifying marks, contents, and any details that would help someone recognise the item…"
                />
                <div className="mt-2 flex items-center justify-between text-[10px] font-medium text-slate-400">
                  <span>{form.description.length} / 4000 characters</span>
                  {aiMeta && (
                    <span className="flex items-center gap-1 text-aws-700">
                      <Sparkles size={10} /> Drafted by {aiMeta.source}
                    </span>
                  )}
                </div>
                {aiMeta && (
                  <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[10px] font-medium leading-4 text-amber-800">
                    {aiMeta.disclaimer}
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-extrabold text-navy-950">Photo</h2>
                <p className="text-xs font-medium text-slate-400">The strongest image signal gives the best match.</p>
              </div>
              <span className="text-[10px] font-extrabold text-slate-300">STEP 3 / 3</span>
            </div>

            {preview ? (
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-navy-950">
                <img src={preview} alt="Report preview" className="h-64 w-full object-contain" />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-navy-950/90 to-transparent p-4">
                  <div>
                    <p className="text-xs font-bold text-white">{image?.name}</p>
                    <p className="text-[10px] text-navy-200">{(image.size / 1024).toFixed(0)} KB · ready to upload</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setImage(null)}
                    className="rounded-lg bg-white/10 p-2 text-white backdrop-blur hover:bg-red-500"
                    aria-label="Remove image"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                className={cn(
                  'flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition',
                  dragOver
                    ? 'border-aws-400 bg-aws-50'
                    : 'border-slate-200 bg-slate-50/50 hover:border-aws-300 hover:bg-aws-50/30',
                )}
              >
                <span className="rounded-2xl bg-white p-3.5 text-aws-600 shadow-sm ring-1 ring-slate-100">
                  <UploadCloud size={23} />
                </span>
                <span className="mt-3 text-sm font-extrabold text-navy-950">Drop a photo here or click to browse</span>
                <span className="mt-1 text-[10px] font-medium text-slate-400">JPEG, PNG, WEBP or GIF · up to 8 MB</span>
              </button>
            )}
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(event) => chooseImage(event.target.files?.[0])}
            />
            <p className="mt-3 flex items-start gap-1.5 text-[10px] font-medium leading-4 text-slate-400">
              <Info size={12} className="mt-0.5 shrink-0" /> Images are stored locally for this MVP. Avoid uploading
              photos containing sensitive documents or identity numbers.
            </p>
          </section>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary px-6">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {loading ? 'Running matching engine…' : typeCopy.button}
              {!loading && <ArrowRight size={15} />}
            </button>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card overflow-hidden">
            <div className="bg-navy-950 p-5 text-white">
              <span className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.13em] text-aws-300">
                <Sparkles size={12} /> Live matching preview
              </span>
              <p className="mt-2 font-display text-lg font-extrabold">What happens next?</p>
              <p className="mt-1.5 text-[11px] font-medium leading-5 text-navy-200">
                Your report is vectorised and compared against the opposite report type in real time.
              </p>
            </div>
            <div className="space-y-3 p-5">
              {[
                ['40%', 'Image similarity', systemStatus?.clip_available ? 'CLIP vision encoder' : 'Perceptual fallback (non-CLIP)'],
                ['30%', 'Text similarity', systemStatus?.clip_available ? 'CLIP text encoder' : 'Lexical fallback (non-CLIP)'],
                ['20%', 'Location proximity', 'Campus-aware location match'],
                ['10%', 'Time proximity', 'Exponential time decay'],
              ].map(([weight, label, engine]) => (
                <div key={label} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                  <span className="flex h-8 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[11px] font-extrabold text-aws-700 shadow-sm ring-1 ring-slate-100">
                    {weight}
                  </span>
                  <span>
                    <span className="block text-[11px] font-extrabold text-navy-950">{label}</span>
                    <span className="block text-[9px] font-medium text-slate-400">{engine}</span>
                  </span>
                </div>
              ))}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] font-extrabold text-emerald-800">
                  <Check size={12} /> Human approval enforced
                </p>
                <p className="mt-1 text-[10px] font-medium leading-4 text-emerald-700">
                  AI can suggest matches, but only a campus administrator can approve ownership.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-aws-200 bg-aws-50/60 p-5">
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-navy-950">
              <Camera size={16} className="text-aws-700" /> Better photo tips
            </h3>
            <ul className="mt-3 space-y-2 text-[11px] font-medium leading-5 text-slate-600">
              {[
                'Use natural light and a clean background.',
                'Capture the whole item, including unique marks.',
                'For found items, avoid showing private documents.',
                'Do not include your ID number or passwords.',
              ].map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-aws-500" />
                  {tip}
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-5">
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold text-navy-950">
              <MapPin size={16} className="text-aws-600" /> Campus locations
            </h3>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(options.locations || []).slice(0, 8).map((location) => (
                <button
                  key={location}
                  type="button"
                  onClick={() => setForm((current) => ({ ...current, location }))}
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-[10px] font-semibold transition',
                    form.location === location
                      ? 'border-aws-300 bg-aws-50 text-aws-800'
                      : 'border-slate-200 bg-white text-slate-500 hover:border-aws-200',
                  )}
                >
                  {location}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </form>
    </div>
  )
}
