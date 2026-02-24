import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus,
  Building2,
  MapPin,
  Clock,
  Trash2,
  FileText,
  ChevronRight,
  Search,
  CheckSquare,
  Square,
  Download,
  AlertCircle,
  ExternalLink,
  Loader2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { getOffers, createOffer, deleteOffer, scrapeOffers } from '../api'
import type { Offer, OfferStatus, ScrapedOffer, ScrapeResult } from '../types'

export const STATUS_LABELS: Record<OfferStatus, string> = {
  NEW: 'Nouvelle',
  LETTER_GENERATED: 'Lettre générée',
  APPLIED: 'Candidaté',
  INTERVIEW: 'Entretien',
  REJECTED: 'Refusé',
  ACCEPTED: 'Accepté',
}

export const STATUS_COLORS: Record<OfferStatus, string> = {
  NEW: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  LETTER_GENERATED: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  APPLIED: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  INTERVIEW: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
  REJECTED: 'bg-red-500/15 text-red-400 border-red-500/30',
  ACCEPTED: 'bg-green-500/15 text-green-400 border-green-500/30',
}

const CONTRACT_TYPES = ['Alternance', 'CDI', 'CDD', 'Stage', 'Freelance', 'Autre']
const ALL_STATUSES: (OfferStatus | 'ALL')[] = [
  'ALL', 'NEW', 'LETTER_GENERATED', 'APPLIED', 'INTERVIEW', 'REJECTED', 'ACCEPTED',
]

const SCRAPE_SOURCES = [
  { id: 'france_travail', label: 'France Travail' },
  { id: 'linkedin',       label: 'LinkedIn' },
  { id: 'google',         label: 'Google Jobs' },
]

const SOURCE_COLORS: Record<string, string> = {
  'France Travail': 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  'LinkedIn':       'bg-sky-500/15 text-sky-400 border-sky-500/30',
  'Google Jobs':    'bg-red-500/15 text-red-400 border-red-500/30',
}

interface OfferForm {
  title: string; company: string; location: string; contractType: string
  url: string; contactEmail: string; description: string
}
const EMPTY_FORM: OfferForm = { title: '', company: '', location: '', contractType: '', url: '', contactEmail: '', description: '' }
const inputCls = 'w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-500 placeholder-zinc-600 transition-colors'

export function Offers() {
  const [offers, setOffers] = useState<Offer[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<OfferStatus | 'ALL'>('ALL')

  // Modal ajout manuel
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState<OfferForm>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)

  // Modal scraping
  const [showScrapeModal, setShowScrapeModal] = useState(false)
  const [scrapeContractType, setScrapeContractType] = useState('')
  const [selectedSources, setSelectedSources] = useState<Set<string>>(
    new Set(SCRAPE_SOURCES.map(s => s.id))
  )
  const [scraping, setScraping] = useState(false)
  const [scrapedOffers, setScrapedOffers] = useState<ScrapedOffer[]>([])
  const [sourceResults, setSourceResults] = useState<ScrapeResult['sourceResults']>({})
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [importing, setImporting] = useState(false)
  const [scrapeError, setScrapeError] = useState<string | null>(null)

  const navigate = useNavigate()

  const load = (f: OfferStatus | 'ALL' = filter) => {
    setLoading(true)
    getOffers(f === 'ALL' ? undefined : f)
      .then(res => setOffers(res.data))
      .catch(() => toast.error('Erreur lors du chargement des offres'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load(filter) }, [filter])

  // ── Ajout manuel ────────────────────────────────────────
  const handleCreate = async () => {
    if (!form.title || !form.company || !form.description) {
      toast.error('Titre, entreprise et description sont requis.')
      return
    }
    setSubmitting(true)
    try {
      await createOffer(form)
      toast.success('Offre ajoutée !')
      setShowModal(false)
      setForm(EMPTY_FORM)
      load()
    } catch (e: any) {
      toast.error(e.message || "Erreur lors de l'ajout")
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    if (!confirm('Supprimer cette offre définitivement ?')) return
    try {
      await deleteOffer(id)
      toast.success('Offre supprimée')
      setOffers(o => o.filter(off => off.id !== id))
    } catch {
      toast.error('Erreur lors de la suppression')
    }
  }

  // ── Scraping ─────────────────────────────────────────────
  const openScrapeModal = () => {
    setScrapedOffers([])
    setSourceResults({})
    setSelected(new Set())
    setScrapeError(null)
    setScrapeContractType('')
    setSelectedSources(new Set(SCRAPE_SOURCES.map(s => s.id)))
    setShowScrapeModal(true)
  }

  const toggleSource = (id: string) => {
    setSelectedSources(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleScrape = async () => {
    if (selectedSources.size === 0) {
      toast.error('Sélectionnez au moins une source.')
      return
    }
    setScraping(true)
    setScrapeError(null)
    setScrapedOffers([])
    setSourceResults({})
    setSelected(new Set())
    try {
      const res = await scrapeOffers(scrapeContractType || undefined, [...selectedSources])
      const result: ScrapeResult = res.data
      setScrapedOffers(result.offers)
      setSourceResults(result.sourceResults)
      if (result.offers.length === 0) {
        setScrapeError(
          "Aucune offre trouvée. Vérifiez vos titres de poste dans le profil ou essayez d'autres sources / types de contrat."
        )
      } else {
        setSelected(new Set(result.offers.map((_, i) => i)))
      }
    } catch (e: any) {
      setScrapeError(e.message)
    } finally {
      setScraping(false)
    }
  }

  const toggleSelect = (i: number) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(i) ? next.delete(i) : next.add(i)
      return next
    })
  }

  const toggleAll = () => {
    setSelected(prev =>
      prev.size === scrapedOffers.length
        ? new Set()
        : new Set(scrapedOffers.map((_, i) => i))
    )
  }

  const handleImport = async () => {
    if (selected.size === 0) { toast.error('Sélectionnez au moins une offre.'); return }
    setImporting(true)
    let ok = 0
    for (const i of selected) {
      try {
        await createOffer(scrapedOffers[i])
        ok++
      } catch { /* ignore individual failures */ }
    }
    toast.success(`${ok} offre${ok > 1 ? 's' : ''} importée${ok > 1 ? 's' : ''} !`)
    setShowScrapeModal(false)
    load()
    setImporting(false)
  }

  const fmt = (d: string) =>
    new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Offres d'emploi</h1>
          <p className="text-zinc-400 text-sm mt-1">
            {offers.length} offre{offers.length !== 1 ? 's' : ''}
            {filter !== 'ALL' ? ` · ${STATUS_LABELS[filter]}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={openScrapeModal}
            className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 hover:border-violet-600/50 text-zinc-200 px-4 py-2 rounded-lg text-sm font-medium transition-all"
          >
            <Search size={15} className="text-violet-400" />
            Scraper les offres
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={16} /> Ajouter une offre
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {ALL_STATUSES.map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === s
                ? 'bg-violet-600 text-white'
                : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white border border-zinc-700'
            }`}
          >
            {s === 'ALL' ? 'Toutes' : STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full" />
        </div>
      ) : offers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-zinc-600">
          <FileText size={48} className="mb-4 opacity-40" />
          <p className="text-lg font-medium text-zinc-500">Aucune offre</p>
          <p className="text-sm mt-1">
            {filter !== 'ALL' ? 'Aucune offre avec ce statut.' : 'Ajoutez ou scrapez votre première offre.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {offers.map(offer => (
            <div
              key={offer.id}
              onClick={() => navigate(`/offers/${offer.id}`)}
              className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 cursor-pointer hover:border-violet-600/40 hover:bg-zinc-800/60 transition-all group relative"
            >
              <div className="flex items-center justify-between mb-3">
                <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[offer.status]}`}>
                  {STATUS_LABELS[offer.status]}
                </span>
                <button
                  onClick={e => handleDelete(e, offer.id)}
                  className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-400 transition-all"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              <h3 className="font-semibold text-white text-sm mb-2 line-clamp-2 pr-4 leading-snug">{offer.title}</h3>
              <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
                <Building2 size={13} /><span className="font-medium">{offer.company}</span>
              </div>
              {offer.location && (
                <div className="flex items-center gap-1.5 text-zinc-500 text-xs mb-1">
                  <MapPin size={13} /><span>{offer.location}</span>
                </div>
              )}
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                {offer.contractType && (
                  <span className="bg-zinc-800 text-zinc-400 text-xs px-2 py-0.5 rounded-md border border-zinc-700">{offer.contractType}</span>
                )}
                {offer.coverLetters && offer.coverLetters.length > 0 && (
                  <span className="bg-violet-600/15 text-violet-400 text-xs px-2 py-0.5 rounded-md border border-violet-600/20">
                    {offer.coverLetters.length} lettre{offer.coverLetters.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-zinc-800">
                <div className="flex items-center gap-1 text-zinc-600 text-xs">
                  <Clock size={11} /><span>{fmt(offer.createdAt)}</span>
                </div>
                <ChevronRight size={15} className="text-zinc-700 group-hover:text-violet-400 transition-colors" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Modal ajout manuel ────────────────────────────── */}
      {showModal && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={e => { if (e.target === e.currentTarget) { setShowModal(false); setForm(EMPTY_FORM) } }}
        >
          <div className="bg-zinc-900 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-zinc-800">
            <h2 className="text-lg font-bold text-white mb-5">Ajouter une offre</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1 font-medium">Titre du poste *</label>
                  <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className={inputCls} placeholder="Développeur React" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1 font-medium">Entreprise *</label>
                  <input type="text" value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1 font-medium">Localisation</label>
                  <input type="text" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} className={inputCls} placeholder="Paris" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1 font-medium">Type de contrat</label>
                  <select value={form.contractType} onChange={e => setForm(f => ({ ...f, contractType: e.target.value }))} className={inputCls}>
                    <option value="">Sélectionner...</option>
                    {CONTRACT_TYPES.map(ct => <option key={ct}>{ct}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1 font-medium">URL de l'annonce</label>
                  <input type="url" value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} className={inputCls} placeholder="https://..." />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1 font-medium">Email de contact</label>
                  <input type="email" value={form.contactEmail} onChange={e => setForm(f => ({ ...f, contactEmail: e.target.value }))} className={inputCls} />
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1 font-medium">Description complète *</label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={9} placeholder="Collez le texte complet de l'annonce..." className={`${inputCls} resize-none`} />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => { setShowModal(false); setForm(EMPTY_FORM) }} className="px-4 py-2 text-zinc-400 hover:text-white text-sm">Annuler</button>
              <button onClick={handleCreate} disabled={submitting} className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white px-5 py-2 rounded-lg text-sm font-medium">
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <Plus size={15} />}
                {submitting ? 'Ajout...' : "Ajouter l'offre"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal scraping ────────────────────────────────── */}
      {showScrapeModal && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={e => { if (e.target === e.currentTarget && !scraping && !importing) setShowScrapeModal(false) }}
        >
          <div className="bg-zinc-900 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col border border-zinc-800">
            {/* Header */}
            <div className="p-6 border-b border-zinc-800 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Search size={18} className="text-violet-400" /> Scraper les offres
                </h2>
                <p className="text-xs text-zinc-500 mt-1">
                  Recherche basée sur vos titres de poste (profil). Les sources sont interrogées en parallèle.
                </p>
              </div>

              {/* Sources */}
              <div>
                <label className="block text-xs text-zinc-400 mb-2 font-medium">Sources</label>
                <div className="flex flex-wrap gap-2">
                  {SCRAPE_SOURCES.map(s => (
                    <button
                      key={s.id}
                      onClick={() => toggleSource(s.id)}
                      disabled={scraping}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all disabled:opacity-50 ${
                        selectedSources.has(s.id)
                          ? 'bg-violet-600/20 border-violet-600/50 text-violet-300'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-500 hover:border-zinc-600 hover:text-zinc-300'
                      }`}
                    >
                      {selectedSources.has(s.id)
                        ? <CheckSquare size={12} />
                        : <Square size={12} />
                      }
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Contract type + button */}
              <div className="flex items-end gap-3">
                <div className="flex-1">
                  <label className="block text-xs text-zinc-400 mb-1.5 font-medium">Type de contrat (optionnel)</label>
                  <select
                    value={scrapeContractType}
                    onChange={e => setScrapeContractType(e.target.value)}
                    disabled={scraping}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-500 disabled:opacity-50"
                  >
                    <option value="">Tous types</option>
                    {CONTRACT_TYPES.filter(c => c !== 'Autre').map(ct => <option key={ct}>{ct}</option>)}
                  </select>
                </div>
                <button
                  onClick={handleScrape}
                  disabled={scraping || selectedSources.size === 0}
                  className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
                >
                  {scraping ? (
                    <><Loader2 size={15} className="animate-spin" /> Recherche...</>
                  ) : (
                    <><Search size={15} /> Lancer le scraping</>
                  )}
                </button>
              </div>

              {/* Per-source results summary */}
              {Object.keys(sourceResults).length > 0 && !scraping && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {SCRAPE_SOURCES.filter(s => sourceResults[s.id] !== undefined).map(s => {
                    const r = sourceResults[s.id]
                    return (
                      <div
                        key={s.id}
                        title={r.error || undefined}
                        className={`text-xs px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
                          r.error
                            ? 'bg-red-500/10 border-red-500/30 text-red-400'
                            : r.count === 0
                              ? 'bg-zinc-800 border-zinc-700 text-zinc-500'
                              : 'bg-green-500/10 border-green-500/30 text-green-400'
                        }`}
                      >
                        <span className="font-medium">{s.label}</span>
                        <span className="opacity-70">
                          {r.error ? '— erreur' : `${r.count} offre${r.count > 1 ? 's' : ''}`}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Corps résultats */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {/* Erreur globale */}
              {scrapeError && (
                <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/30 rounded-xl p-4">
                  <AlertCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-red-300 text-sm font-medium">Aucun résultat</p>
                    <p className="text-red-400/80 text-xs mt-1 whitespace-pre-wrap">{scrapeError}</p>
                    {Object.values(sourceResults).some(r => r.error?.includes('francetravail')) && (
                      <a
                        href="https://francetravail.io/data/api/offres-emploi"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-violet-400 hover:text-violet-300 text-xs mt-2 underline"
                      >
                        Créer un compte France Travail API <ExternalLink size={11} />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {/* Loading state */}
              {scraping && (
                <div className="flex flex-col items-center justify-center py-12 text-zinc-500">
                  <div className="flex gap-1.5 mb-4">
                    {[0, 1, 2].map(i => (
                      <div key={i} className="w-2 h-2 bg-violet-500 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </div>
                  <p className="text-sm text-zinc-400">Interrogation des sources...</p>
                  <p className="text-xs mt-1 text-zinc-600">
                    {[...selectedSources].map(id => SCRAPE_SOURCES.find(s => s.id === id)?.label).filter(Boolean).join(', ')}
                  </p>
                </div>
              )}

              {/* Résultats */}
              {!scraping && scrapedOffers.length > 0 && (
                <>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-zinc-300">
                      <span className="font-semibold text-white">{scrapedOffers.length}</span> offre{scrapedOffers.length > 1 ? 's' : ''} trouvée{scrapedOffers.length > 1 ? 's' : ''}
                      {selected.size > 0 && <span className="text-zinc-500 ml-2">· {selected.size} sélectionnée{selected.size > 1 ? 's' : ''}</span>}
                    </p>
                    <button
                      onClick={toggleAll}
                      className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
                    >
                      {selected.size === scrapedOffers.length
                        ? <><CheckSquare size={14} className="text-violet-400" /> Tout désélectionner</>
                        : <><Square size={14} /> Tout sélectionner</>
                      }
                    </button>
                  </div>

                  <div className="space-y-2">
                    {scrapedOffers.map((o, i) => (
                      <div
                        key={i}
                        onClick={() => toggleSelect(i)}
                        className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                          selected.has(i)
                            ? 'bg-violet-600/10 border-violet-600/40'
                            : 'bg-zinc-800/50 border-zinc-700 hover:border-zinc-600'
                        }`}
                      >
                        {/* Checkbox */}
                        <div className="mt-0.5 flex-shrink-0">
                          {selected.has(i)
                            ? <CheckSquare size={16} className="text-violet-400" />
                            : <Square size={16} className="text-zinc-600" />
                          }
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-white leading-snug">{o.title}</p>
                            {o.url && (
                              <a
                                href={o.url}
                                target="_blank"
                                rel="noreferrer"
                                onClick={e => e.stopPropagation()}
                                className="text-zinc-500 hover:text-violet-400 flex-shrink-0 transition-colors"
                              >
                                <ExternalLink size={13} />
                              </a>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                            <span className="flex items-center gap-1 text-xs text-zinc-400">
                              <Building2 size={11} /> {o.company}
                            </span>
                            {o.location && (
                              <span className="flex items-center gap-1 text-xs text-zinc-500">
                                <MapPin size={11} /> {o.location}
                              </span>
                            )}
                            {o.contractType && (
                              <span className="text-xs bg-zinc-700 text-zinc-300 px-2 py-0.5 rounded border border-zinc-600">
                                {o.contractType}
                              </span>
                            )}
                            {/* Source badge */}
                            <span className={`text-xs px-2 py-0.5 rounded border font-medium ${SOURCE_COLORS[o.source] || 'bg-zinc-700 text-zinc-400 border-zinc-600'}`}>
                              {o.source}
                            </span>
                          </div>
                          {o.description && (
                            <p className="text-xs text-zinc-600 mt-1.5 line-clamp-2 leading-relaxed">
                              {o.description.slice(0, 200)}...
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Vide initial */}
              {!scraping && scrapedOffers.length === 0 && !scrapeError && (
                <div className="flex flex-col items-center justify-center py-16 text-zinc-600">
                  <Search size={40} className="mb-4 opacity-30" />
                  <p className="text-sm">Sélectionnez vos sources et lancez le scraping</p>
                  <p className="text-xs mt-1 text-zinc-700">Basé sur les titres de poste de votre profil</p>
                </div>
              )}
            </div>

            {/* Footer */}
            {scrapedOffers.length > 0 && !scraping && (
              <div className="p-4 border-t border-zinc-800 flex items-center justify-between">
                <p className="text-xs text-zinc-500">
                  {selected.size} offre{selected.size > 1 ? 's' : ''} sélectionnée{selected.size > 1 ? 's' : ''}
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowScrapeModal(false)}
                    className="px-4 py-2 text-zinc-400 hover:text-white text-sm transition-colors"
                  >
                    Fermer
                  </button>
                  <button
                    onClick={handleImport}
                    disabled={selected.size === 0 || importing}
                    className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    {importing
                      ? <><Loader2 size={14} className="animate-spin" /> Import...</>
                      : <><Download size={14} /> Importer ({selected.size})</>
                    }
                  </button>
                </div>
              </div>
            )}

            {/* Footer sans résultats */}
            {scrapedOffers.length === 0 && !scraping && (
              <div className="p-4 border-t border-zinc-800 flex justify-end">
                <button onClick={() => setShowScrapeModal(false)} className="px-4 py-2 text-zinc-400 hover:text-white text-sm">Fermer</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
