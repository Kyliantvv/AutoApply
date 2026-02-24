import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  MapPin,
  Link2,
  Mail,
  Wand2,
  Trash2,
  Copy,
  ChevronDown,
  ChevronUp,
  Calendar,
  FileText,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { getOffer, updateOfferStatus, deleteCoverLetter, updateCoverLetter } from '../api'
import type { Offer, CoverLetter, OfferStatus } from '../types'
import { STATUS_LABELS, STATUS_COLORS } from './Offers'

const ALL_STATUSES: OfferStatus[] = [
  'NEW',
  'LETTER_GENERATED',
  'APPLIED',
  'INTERVIEW',
  'REJECTED',
  'ACCEPTED',
]

export function OfferDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [offer, setOffer] = useState<Offer | null>(null)
  const [loading, setLoading] = useState(true)
  const [expandedLetter, setExpandedLetter] = useState<string | null>(null)
  const [editingLetter, setEditingLetter] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [showFullDesc, setShowFullDesc] = useState(false)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    getOffer(id)
      .then(res => setOffer(res.data))
      .catch(() => toast.error("Offre introuvable"))
      .finally(() => setLoading(false))
  }, [id])

  const handleStatusChange = async (status: OfferStatus) => {
    if (!offer) return
    try {
      await updateOfferStatus(offer.id, status)
      setOffer(o => o ? { ...o, status } : o)
      toast.success(`Statut mis à jour : ${STATUS_LABELS[status]}`)
    } catch {
      toast.error('Erreur lors de la mise à jour du statut')
    }
  }

  const handleDeleteLetter = async (letterId: string) => {
    if (!confirm('Supprimer cette lettre ?')) return
    try {
      await deleteCoverLetter(letterId)
      setOffer(o => o ? { ...o, coverLetters: o.coverLetters?.filter(l => l.id !== letterId) } : o)
      toast.success('Lettre supprimée')
    } catch {
      toast.error('Erreur lors de la suppression')
    }
  }

  const startEdit = (letter: CoverLetter) => {
    setEditingLetter(letter.id)
    setEditContent(letter.content)
    setExpandedLetter(letter.id)
  }

  const saveEdit = async (letterId: string) => {
    setSaving(true)
    try {
      const res = await updateCoverLetter(letterId, editContent)
      setOffer(o =>
        o
          ? {
              ...o,
              coverLetters: o.coverLetters?.map(l =>
                l.id === letterId ? res.data : l
              ),
            }
          : o
      )
      setEditingLetter(null)
      toast.success('Lettre sauvegardée !')
    } catch {
      toast.error('Erreur lors de la sauvegarde')
    } finally {
      setSaving(false)
    }
  }

  const copyLetter = (content: string) => {
    navigator.clipboard.writeText(content)
    toast.success('Lettre copiée dans le presse-papiers !')
  }

  const fmt = (d: string) =>
    new Date(d).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!offer) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-zinc-500">
        <FileText size={48} className="mb-4 opacity-40" />
        <p className="text-lg">Offre introuvable</p>
        <button onClick={() => navigate('/offers')} className="mt-4 text-violet-400 hover:underline text-sm">
          Retour aux offres
        </button>
      </div>
    )
  }

  const letters = offer.coverLetters || []

  return (
    <div className="max-w-3xl mx-auto p-8 space-y-6">
      {/* Back */}
      <button
        onClick={() => navigate('/offers')}
        className="flex items-center gap-2 text-zinc-400 hover:text-white text-sm transition-colors"
      >
        <ArrowLeft size={16} /> Retour aux offres
      </button>

      {/* Offer card */}
      <div className="bg-zinc-900 rounded-xl p-6 space-y-4 border border-zinc-800">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-white leading-tight">{offer.title}</h1>
            <div className="flex items-center gap-1.5 text-zinc-400 text-sm mt-1">
              <Building2 size={14} />
              <span className="font-medium">{offer.company}</span>
            </div>
          </div>

          {/* Status dropdown */}
          <div className="flex-shrink-0">
            <select
              value={offer.status}
              onChange={e => handleStatusChange(e.target.value as OfferStatus)}
              className={`text-xs px-3 py-1.5 rounded-lg border font-medium cursor-pointer bg-zinc-800 focus:outline-none ${STATUS_COLORS[offer.status]}`}
            >
              {ALL_STATUSES.map(s => (
                <option key={s} value={s} className="bg-zinc-800 text-white">
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Meta */}
        <div className="flex flex-wrap gap-3 text-xs text-zinc-500">
          {offer.location && (
            <span className="flex items-center gap-1">
              <MapPin size={12} /> {offer.location}
            </span>
          )}
          {offer.contractType && (
            <span className="bg-zinc-800 px-2 py-0.5 rounded border border-zinc-700">
              {offer.contractType}
            </span>
          )}
          {offer.url && (
            <a
              href={offer.url}
              target="_blank"
              rel="noreferrer"
              onClick={e => e.stopPropagation()}
              className="flex items-center gap-1 text-violet-400 hover:text-violet-300 transition-colors"
            >
              <Link2 size={12} /> Voir l'annonce
            </a>
          )}
          {offer.contactEmail && (
            <span className="flex items-center gap-1">
              <Mail size={12} /> {offer.contactEmail}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Calendar size={12} /> Ajoutée le {fmt(offer.createdAt)}
          </span>
        </div>

        {/* Description */}
        <div>
          <div
            className={`text-zinc-400 text-sm whitespace-pre-wrap leading-relaxed overflow-hidden transition-all duration-300 ${
              showFullDesc ? '' : 'max-h-32'
            }`}
          >
            {offer.description}
          </div>
          <button
            onClick={() => setShowFullDesc(v => !v)}
            className="flex items-center gap-1 text-violet-400 hover:text-violet-300 text-xs mt-2 transition-colors"
          >
            {showFullDesc ? <><ChevronUp size={13} /> Réduire</> : <><ChevronDown size={13} /> Voir toute l'annonce</>}
          </button>
        </div>
      </div>

      {/* Generate button */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">
          Lettres de motivation{' '}
          <span className="text-zinc-500 font-normal text-sm">({letters.length})</span>
        </h2>
        <button
          onClick={() => navigate(`/generate?offerId=${offer.id}`)}
          className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Wand2 size={15} />
          {letters.length > 0 ? 'Régénérer' : 'Générer une lettre'}
        </button>
      </div>

      {/* Letters list */}
      {letters.length === 0 ? (
        <div className="text-center py-12 text-zinc-600 bg-zinc-900/50 rounded-xl border border-zinc-800 border-dashed">
          <FileText size={36} className="mx-auto mb-3 opacity-40" />
          <p className="text-sm">Aucune lettre générée pour cette offre.</p>
          <p className="text-xs mt-1 text-zinc-700">
            Cliquez sur "Générer une lettre" pour commencer.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {letters.map((letter, idx) => (
            <div
              key={letter.id}
              className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden"
            >
              {/* Letter header */}
              <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-800">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-white">
                    Version {letter.version}
                    {idx === 0 && (
                      <span className="ml-2 text-xs text-violet-400 bg-violet-600/15 px-2 py-0.5 rounded-full border border-violet-600/20">
                        Dernière
                      </span>
                    )}
                  </span>
                  <span className="text-xs text-zinc-600">{fmt(letter.createdAt)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => copyLetter(letter.content)}
                    className="flex items-center gap-1.5 text-zinc-400 hover:text-white text-xs transition-colors px-2 py-1 rounded hover:bg-zinc-800"
                  >
                    <Copy size={13} /> Copier
                  </button>
                  {editingLetter === letter.id ? (
                    <>
                      <button
                        onClick={() => saveEdit(letter.id)}
                        disabled={saving}
                        className="text-xs bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white px-3 py-1 rounded transition-colors"
                      >
                        {saving ? 'Sauvegarde...' : 'Sauvegarder'}
                      </button>
                      <button
                        onClick={() => setEditingLetter(null)}
                        className="text-xs text-zinc-400 hover:text-white px-2 py-1 rounded hover:bg-zinc-800 transition-colors"
                      >
                        Annuler
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => startEdit(letter)}
                      className="text-xs text-zinc-400 hover:text-white px-2 py-1 rounded hover:bg-zinc-800 transition-colors"
                    >
                      Modifier
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteLetter(letter.id)}
                    className="text-zinc-600 hover:text-red-400 transition-colors p-1 rounded hover:bg-zinc-800"
                  >
                    <Trash2 size={14} />
                  </button>
                  <button
                    onClick={() =>
                      setExpandedLetter(v => (v === letter.id ? null : letter.id))
                    }
                    className="text-zinc-500 hover:text-white transition-colors p-1"
                  >
                    {expandedLetter === letter.id ? (
                      <ChevronUp size={16} />
                    ) : (
                      <ChevronDown size={16} />
                    )}
                  </button>
                </div>
              </div>

              {/* Letter content */}
              {expandedLetter === letter.id && (
                <div className="p-5">
                  {editingLetter === letter.id ? (
                    <textarea
                      value={editContent}
                      onChange={e => setEditContent(e.target.value)}
                      rows={20}
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-zinc-200 text-sm font-mono focus:outline-none focus:border-violet-500 resize-none leading-relaxed"
                    />
                  ) : (
                    <pre className="text-zinc-300 text-sm prose-letter whitespace-pre-wrap font-sans leading-relaxed">
                      {letter.content}
                    </pre>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
