import { useState, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import {
  Wand2,
  Copy,
  RefreshCw,
  Check,
  ChevronDown,
  Building2,
  MapPin,
  User,
  AlertCircle,
  FileText,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { getOffers, getProfile, generateCoverLetter, updateCoverLetter } from '../api'
import type { Offer, Profile, CoverLetter } from '../types'
import { STATUS_LABELS } from './Offers'

export function Generate() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const [offers, setOffers] = useState<Offer[]>([])
  const [profile, setProfile] = useState<Profile | null>(null)
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null)
  const [letter, setLetter] = useState<CoverLetter | null>(null)
  const [editContent, setEditContent] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)
  const [loadingInit, setLoadingInit] = useState(true)

  useEffect(() => {
    Promise.all([getOffers(), getProfile()])
      .then(([offersRes, profileRes]) => {
        setOffers(offersRes.data)
        setProfile(profileRes.data)

        const preselectedId = searchParams.get('offerId')
        if (preselectedId) {
          const found = offersRes.data.find((o: Offer) => o.id === preselectedId)
          if (found) setSelectedOffer(found)
        }
      })
      .catch(() => toast.error('Erreur lors du chargement'))
      .finally(() => setLoadingInit(false))
  }, [])

  const handleGenerate = async () => {
    if (!selectedOffer) {
      toast.error('Sélectionnez une offre.')
      return
    }
    if (!profile) {
      toast.error('Complétez votre profil avant de générer.')
      navigate('/profile')
      return
    }

    setGenerating(true)
    setLetter(null)
    setIsEditing(false)

    try {
      const res = await generateCoverLetter(selectedOffer.id)
      setLetter(res.data)
      setEditContent(res.data.content)
      // Update the offer status in local state
      setOffers(prev =>
        prev.map(o => o.id === selectedOffer.id ? { ...o, status: 'LETTER_GENERATED' } : o)
      )
      setSelectedOffer(prev => prev ? { ...prev, status: 'LETTER_GENERATED' } : prev)
      toast.success('Lettre générée avec succès !')
    } catch (e: any) {
      toast.error(e.message || 'Erreur lors de la génération')
    } finally {
      setGenerating(false)
    }
  }

  const handleCopy = () => {
    const content = isEditing ? editContent : letter?.content
    if (!content) return
    navigator.clipboard.writeText(content)
    setCopied(true)
    toast.success('Copié dans le presse-papiers !')
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSaveEdit = async () => {
    if (!letter) return
    setSaving(true)
    try {
      const res = await updateCoverLetter(letter.id, editContent)
      setLetter(res.data)
      setIsEditing(false)
      toast.success('Modifications sauvegardées !')
    } catch {
      toast.error('Erreur lors de la sauvegarde')
    } finally {
      setSaving(false)
    }
  }

  if (loadingInit) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  const profileComplete =
    profile &&
    profile.firstName &&
    profile.lastName &&
    profile.title &&
    profile.summary &&
    profile.skills.length > 0

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Générer une lettre</h1>
        <p className="text-zinc-400 text-sm mt-1">
          Sélectionnez une offre et laissez Claude rédiger votre lettre personnalisée.
        </p>
      </div>

      {/* Profile warning */}
      {!profileComplete && (
        <div className="flex items-start gap-3 bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
          <AlertCircle size={18} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-300 text-sm font-medium">Profil incomplet</p>
            <p className="text-amber-400/80 text-xs mt-0.5">
              Pour de meilleures lettres, complétez votre profil (nom, titre, résumé, compétences).{' '}
              <button onClick={() => navigate('/profile')} className="underline hover:text-amber-300">
                Compléter maintenant
              </button>
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: selection + generate */}
        <div className="space-y-4">
          {/* Offer selector */}
          <div className="bg-zinc-900 rounded-xl p-5 border border-zinc-800 space-y-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <FileText size={16} className="text-violet-400" /> Offre sélectionnée
            </h2>

            <div className="relative">
              <select
                value={selectedOffer?.id || ''}
                onChange={e => {
                  const found = offers.find(o => o.id === e.target.value)
                  setSelectedOffer(found || null)
                  setLetter(null)
                  setIsEditing(false)
                }}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm focus:outline-none focus:border-violet-500 appearance-none cursor-pointer pr-8"
              >
                <option value="">-- Choisir une offre --</option>
                {offers.map(o => (
                  <option key={o.id} value={o.id}>
                    {o.title} · {o.company}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
            </div>

            {/* Offer preview */}
            {selectedOffer && (
              <div className="bg-zinc-800 rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-white">{selectedOffer.title}</p>
                    <div className="flex items-center gap-1 text-zinc-400 text-xs mt-0.5">
                      <Building2 size={11} />
                      <span>{selectedOffer.company}</span>
                      {selectedOffer.location && (
                        <>
                          <span className="text-zinc-600">·</span>
                          <MapPin size={11} />
                          <span>{selectedOffer.location}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-zinc-500 bg-zinc-700 px-2 py-0.5 rounded">
                    {STATUS_LABELS[selectedOffer.status]}
                  </span>
                </div>
                {selectedOffer.contractType && (
                  <span className="text-xs text-zinc-500 bg-zinc-700 px-2 py-0.5 rounded">
                    {selectedOffer.contractType}
                  </span>
                )}
                <p className="text-xs text-zinc-500 line-clamp-3 leading-relaxed">
                  {selectedOffer.description}
                </p>
              </div>
            )}
          </div>

          {/* Profile preview */}
          {profile && (
            <div className="bg-zinc-900 rounded-xl p-5 border border-zinc-800 space-y-3">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <User size={16} className="text-violet-400" /> Votre profil
              </h2>
              <div className="bg-zinc-800 rounded-lg p-3 space-y-2">
                <p className="text-sm font-medium text-white">
                  {profile.firstName} {profile.lastName}
                </p>
                <p className="text-xs text-violet-400">{profile.title}</p>
                {profile.summary && (
                  <p className="text-xs text-zinc-500 line-clamp-3 leading-relaxed">
                    {profile.summary}
                  </p>
                )}
                {profile.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {profile.skills.slice(0, 6).map(s => (
                      <span key={s} className="text-xs bg-zinc-700 text-zinc-300 px-2 py-0.5 rounded">
                        {s}
                      </span>
                    ))}
                    {profile.skills.length > 6 && (
                      <span className="text-xs text-zinc-600">+{profile.skills.length - 6}</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Generate button */}
          <button
            onClick={handleGenerate}
            disabled={generating || !selectedOffer}
            className="w-full flex items-center justify-center gap-3 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-xl font-medium transition-all duration-200 shadow-lg shadow-violet-900/30"
          >
            {generating ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Génération en cours...
              </>
            ) : (
              <>
                <Wand2 size={18} />
                {letter ? 'Régénérer la lettre' : 'Générer la lettre'}
              </>
            )}
          </button>

          {generating && (
            <p className="text-center text-xs text-zinc-500 animate-pulse">
              Claude rédige votre lettre... Cela prend généralement 10 à 20 secondes.
            </p>
          )}
        </div>

        {/* Right: letter display */}
        <div className="space-y-4">
          {!letter && !generating && (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-zinc-900 border border-zinc-800 border-dashed rounded-xl text-zinc-600">
              <Wand2 size={40} className="mb-4 opacity-30" />
              <p className="text-sm">La lettre apparaîtra ici</p>
              <p className="text-xs mt-1 text-zinc-700">
                Sélectionnez une offre et cliquez sur Générer
              </p>
            </div>
          )}

          {generating && (
            <div className="min-h-[400px] flex flex-col items-center justify-center bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-500">
              <div className="flex gap-1.5 mb-4">
                {[0, 1, 2].map(i => (
                  <div
                    key={i}
                    className="w-2 h-2 bg-violet-500 rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
              <p className="text-sm text-zinc-400">Claude rédige votre lettre...</p>
            </div>
          )}

          {letter && !generating && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              {/* Toolbar */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-zinc-900/80">
                <span className="text-xs text-zinc-400 font-medium">
                  Lettre v{letter.version}
                  <span className="ml-2 text-zinc-600">
                    ~{letter.content.split(/\s+/).length} mots
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-zinc-800 transition-colors"
                  >
                    {copied ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
                    {copied ? 'Copié !' : 'Copier'}
                  </button>
                  {isEditing ? (
                    <>
                      <button
                        onClick={handleSaveEdit}
                        disabled={saving}
                        className="text-xs bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white px-3 py-1.5 rounded-lg transition-colors"
                      >
                        {saving ? 'Sauvegarde...' : 'Sauvegarder'}
                      </button>
                      <button
                        onClick={() => { setIsEditing(false); setEditContent(letter.content) }}
                        className="text-xs text-zinc-400 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-zinc-800 transition-colors"
                      >
                        Annuler
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => { setIsEditing(true); setEditContent(letter.content) }}
                      className="text-xs text-zinc-400 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-zinc-800 transition-colors"
                    >
                      Modifier
                    </button>
                  )}
                  <button
                    onClick={handleGenerate}
                    disabled={generating}
                    className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-zinc-800 transition-colors"
                  >
                    <RefreshCw size={12} /> Régénérer
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-5">
                {isEditing ? (
                  <textarea
                    value={editContent}
                    onChange={e => setEditContent(e.target.value)}
                    rows={22}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-zinc-200 text-sm font-mono focus:outline-none focus:border-violet-500 resize-none leading-relaxed"
                  />
                ) : (
                  <pre className="text-zinc-200 text-sm whitespace-pre-wrap font-sans leading-[1.8] prose-letter">
                    {letter.content}
                  </pre>
                )}
              </div>

              {/* Footer link */}
              {selectedOffer && (
                <div className="px-5 py-3 border-t border-zinc-800 bg-zinc-900/60">
                  <button
                    onClick={() => navigate(`/offers/${selectedOffer.id}`)}
                    className="text-xs text-violet-400 hover:text-violet-300 transition-colors"
                  >
                    Voir toutes les lettres pour cette offre →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
