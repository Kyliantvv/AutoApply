import { useState, useEffect, KeyboardEvent } from 'react'
import { Save, PlusCircle, X, User, GraduationCap, Briefcase, Code2, CheckCircle, Target } from 'lucide-react'
import toast from 'react-hot-toast'
import { getProfile, updateProfile } from '../api'
import type { EducationEntry, ExperienceEntry } from '../types'

interface ProfileForm {
  firstName: string
  lastName: string
  email: string
  phone: string
  city: string
  titles: string[]
  summary: string
  skills: string[]
  education: EducationEntry[]
  experience: ExperienceEntry[]
}

const EMPTY: ProfileForm = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  city: '',
  titles: [],
  summary: '',
  skills: [],
  education: [],
  experience: [],
}

const EMPTY_EDU: EducationEntry = { school: '', degree: '', year: '', description: '' }
const EMPTY_EXP: ExperienceEntry = { company: '', role: '', period: '', description: '' }

function completion(f: ProfileForm): number {
  const checks = [
    !!f.firstName,
    !!f.lastName,
    !!f.email,
    f.titles.length > 0,
    !!f.summary,
    f.skills.length > 0,
    f.education.length > 0,
    f.experience.length > 0,
  ]
  return Math.round((checks.filter(Boolean).length / checks.length) * 100)
}

const inputCls =
  'w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-violet-500 placeholder-zinc-600 transition-colors'
const labelCls = 'block text-xs text-zinc-400 mb-1 font-medium'

export function Profile() {
  const [form, setForm] = useState<ProfileForm>(EMPTY)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [skillInput, setSkillInput] = useState('')
  const [titleInput, setTitleInput] = useState('')

  useEffect(() => {
    getProfile()
      .then(res => {
        if (res.data) {
          setForm({
            ...EMPTY,
            ...res.data,
            titles: res.data.titles || [],
            education: res.data.education || [],
            experience: res.data.experience || [],
          })
        }
      })
      .catch(() => toast.error('Erreur lors du chargement du profil'))
      .finally(() => setLoading(false))
  }, [])

  const save = async () => {
    if (!form.firstName || !form.lastName || !form.email || !form.summary) {
      toast.error('Remplissez les champs obligatoires (*).')
      return
    }
    setSaving(true)
    try {
      await updateProfile(form)
      toast.success('Profil sauvegardé !')
    } catch (e: any) {
      toast.error(e.message || 'Erreur lors de la sauvegarde')
    } finally {
      setSaving(false)
    }
  }

  // ── Titres de poste ──────────────────────────────────────
  const addTitle = () => {
    const t = titleInput.trim()
    if (t && !form.titles.includes(t)) setForm(f => ({ ...f, titles: [...f.titles, t] }))
    setTitleInput('')
  }
  const onTitleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); addTitle() }
  }
  const removeTitle = (t: string) => setForm(f => ({ ...f, titles: f.titles.filter(x => x !== t) }))

  // ── Compétences ──────────────────────────────────────────
  const addSkill = () => {
    const s = skillInput.trim()
    if (s && !form.skills.includes(s)) setForm(f => ({ ...f, skills: [...f.skills, s] }))
    setSkillInput('')
  }
  const onSkillKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); addSkill() }
  }
  const removeSkill = (s: string) => setForm(f => ({ ...f, skills: f.skills.filter(x => x !== s) }))

  // ── Formation / Expérience ────────────────────────────────
  const setEdu = (i: number, field: keyof EducationEntry, v: string) =>
    setForm(f => ({ ...f, education: f.education.map((e, idx) => idx === i ? { ...e, [field]: v } : e) }))
  const setExp = (i: number, field: keyof ExperienceEntry, v: string) =>
    setForm(f => ({ ...f, experience: f.experience.map((e, idx) => idx === i ? { ...e, [field]: v } : e) }))

  const pct = completion(form)
  const pctColor = pct >= 80 ? 'text-green-400' : pct >= 50 ? 'text-yellow-400' : 'text-red-400'
  const barColor = pct >= 80 ? 'bg-green-500' : pct >= 50 ? 'bg-yellow-500' : 'bg-red-500'

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto p-8 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Mon Profil</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Ces informations servent à personnaliser vos lettres de motivation.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-zinc-500 mb-0.5">Complétion</p>
            <p className={`text-xl font-bold ${pctColor}`}>{pct}%</p>
          </div>
          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Save size={15} />
            {saving ? 'Sauvegarde...' : 'Sauvegarder'}
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Personal Info */}
      <section className="bg-zinc-900 rounded-xl p-6 space-y-4">
        <h2 className="flex items-center gap-2 text-base font-semibold text-white">
          <User size={18} className="text-violet-400" /> Informations personnelles
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Prénom *</label>
            <input type="text" value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Nom *</label>
            <input type="text" value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Email *</label>
            <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Téléphone</label>
            <input type="tel" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Ville</label>
            <input type="text" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} className={inputCls} placeholder="Paris" />
          </div>
        </div>
      </section>

      {/* Job Titles — tag input multiple */}
      <section className="bg-zinc-900 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Target size={18} className="text-violet-400" /> Titres de poste recherchés
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            Ces titres sont utilisés pour le scraping d'offres et la génération de lettres.
          </p>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={titleInput}
            onChange={e => setTitleInput(e.target.value)}
            onKeyDown={onTitleKey}
            placeholder="Développeur Full Stack, Dev React... (Entrée pour ajouter)"
            className={`${inputCls} flex-1`}
          />
          <button
            onClick={addTitle}
            className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
          >
            Ajouter
          </button>
        </div>
        <div className="flex flex-wrap gap-2 min-h-[2rem]">
          {form.titles.map(t => (
            <span
              key={t}
              className="flex items-center gap-1.5 bg-violet-600/20 text-violet-300 border border-violet-600/30 px-3 py-1.5 rounded-lg text-sm font-medium"
            >
              <Target size={12} className="opacity-70" />
              {t}
              <button onClick={() => removeTitle(t)} className="hover:text-white transition-colors ml-0.5">
                <X size={12} />
              </button>
            </span>
          ))}
          {form.titles.length === 0 && (
            <p className="text-zinc-600 text-sm italic">Aucun titre ajouté — utilisé pour le scraping des offres</p>
          )}
        </div>
      </section>

      {/* Summary */}
      <section className="bg-zinc-900 rounded-xl p-6 space-y-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-white">
          <Briefcase size={18} className="text-violet-400" /> Résumé professionnel *
        </h2>
        <textarea
          value={form.summary}
          onChange={e => setForm(f => ({ ...f, summary: e.target.value }))}
          rows={5}
          placeholder="Décrivez votre profil, vos ambitions, ce qui vous distingue..."
          className={`${inputCls} resize-none`}
        />
      </section>

      {/* Skills */}
      <section className="bg-zinc-900 rounded-xl p-6 space-y-4">
        <h2 className="flex items-center gap-2 text-base font-semibold text-white">
          <Code2 size={18} className="text-violet-400" /> Compétences
        </h2>
        <div className="flex gap-2">
          <input
            type="text"
            value={skillInput}
            onChange={e => setSkillInput(e.target.value)}
            onKeyDown={onSkillKey}
            placeholder="React, Node.js, TypeScript... (Entrée pour ajouter)"
            className={`${inputCls} flex-1`}
          />
          <button
            onClick={addSkill}
            className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
          >
            Ajouter
          </button>
        </div>
        <div className="flex flex-wrap gap-2 min-h-[2rem]">
          {form.skills.map(s => (
            <span
              key={s}
              className="flex items-center gap-1.5 bg-zinc-700 text-zinc-200 border border-zinc-600 px-3 py-1 rounded-full text-sm"
            >
              {s}
              <button onClick={() => removeSkill(s)} className="hover:text-white transition-colors">
                <X size={12} />
              </button>
            </span>
          ))}
          {form.skills.length === 0 && (
            <p className="text-zinc-600 text-sm italic">Aucune compétence ajoutée</p>
          )}
        </div>
      </section>

      {/* Education */}
      <section className="bg-zinc-900 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <GraduationCap size={18} className="text-violet-400" /> Formation
          </h2>
          <button
            onClick={() => setForm(f => ({ ...f, education: [...f.education, { ...EMPTY_EDU }] }))}
            className="flex items-center gap-1.5 text-violet-400 hover:text-violet-300 text-sm transition-colors"
          >
            <PlusCircle size={15} /> Ajouter
          </button>
        </div>
        <div className="space-y-3">
          {form.education.map((edu, i) => (
            <div key={i} className="bg-zinc-800 rounded-lg p-4 space-y-3 relative border border-zinc-700">
              <button
                onClick={() => setForm(f => ({ ...f, education: f.education.filter((_, idx) => idx !== i) }))}
                className="absolute top-3 right-3 text-zinc-500 hover:text-red-400 transition-colors"
              >
                <X size={15} />
              </button>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className={labelCls}>École / Université</label>
                  <input type="text" value={edu.school} onChange={e => setEdu(i, 'school', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Année</label>
                  <input type="text" value={edu.year} placeholder="2022–2024" onChange={e => setEdu(i, 'year', e.target.value)} className={inputCls} />
                </div>
                <div className="col-span-2">
                  <label className={labelCls}>Diplôme</label>
                  <input type="text" value={edu.degree} onChange={e => setEdu(i, 'degree', e.target.value)} className={inputCls} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Description (optionnel)</label>
                <input type="text" value={edu.description || ''} onChange={e => setEdu(i, 'description', e.target.value)} className={inputCls} placeholder="Spécialisation, mention, projets..." />
              </div>
            </div>
          ))}
          {form.education.length === 0 && (
            <p className="text-zinc-600 text-sm italic text-center py-2">Aucune formation ajoutée</p>
          )}
        </div>
      </section>

      {/* Experience */}
      <section className="bg-zinc-900 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Briefcase size={18} className="text-violet-400" /> Expériences professionnelles
          </h2>
          <button
            onClick={() => setForm(f => ({ ...f, experience: [...f.experience, { ...EMPTY_EXP }] }))}
            className="flex items-center gap-1.5 text-violet-400 hover:text-violet-300 text-sm transition-colors"
          >
            <PlusCircle size={15} /> Ajouter
          </button>
        </div>
        <div className="space-y-3">
          {form.experience.map((exp, i) => (
            <div key={i} className="bg-zinc-800 rounded-lg p-4 space-y-3 relative border border-zinc-700">
              <button
                onClick={() => setForm(f => ({ ...f, experience: f.experience.filter((_, idx) => idx !== i) }))}
                className="absolute top-3 right-3 text-zinc-500 hover:text-red-400 transition-colors"
              >
                <X size={15} />
              </button>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className={labelCls}>Entreprise</label>
                  <input type="text" value={exp.company} onChange={e => setExp(i, 'company', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Poste</label>
                  <input type="text" value={exp.role} onChange={e => setExp(i, 'role', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Période</label>
                  <input type="text" value={exp.period} placeholder="Juin 2023 – Présent" onChange={e => setExp(i, 'period', e.target.value)} className={inputCls} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Description</label>
                <textarea
                  value={exp.description || ''}
                  onChange={e => setExp(i, 'description', e.target.value)}
                  rows={2}
                  placeholder="Missions, réalisations, technologies..."
                  className={`${inputCls} resize-none`}
                />
              </div>
            </div>
          ))}
          {form.experience.length === 0 && (
            <p className="text-zinc-600 text-sm italic text-center py-2">Aucune expérience ajoutée</p>
          )}
        </div>
      </section>

      {/* Bottom save */}
      <div className="flex justify-end pb-8">
        <button
          onClick={save}
          disabled={saving}
          className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 text-white px-6 py-3 rounded-lg font-medium transition-colors"
        >
          {saving ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <CheckCircle size={18} />
          )}
          {saving ? 'Sauvegarde...' : 'Sauvegarder le profil'}
        </button>
      </div>
    </div>
  )
}
