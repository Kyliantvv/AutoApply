import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import {
  Briefcase,
  FileText,
  Clock,
  Trophy,
  TrendingUp,
  ChevronRight,
  Building2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { getDashboardStats } from '../api'
import type { DashboardStats, Offer } from '../types'
import { STATUS_LABELS, STATUS_COLORS } from './Offers'

interface StatCardProps {
  icon: React.ReactNode
  label: string
  value: number | string
  sub?: string
  color?: string
}

function StatCard({ icon, label, value, sub, color = 'text-violet-400' }: StatCardProps) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-zinc-500 text-sm font-medium">{label}</span>
        <span className={`${color} bg-zinc-800 p-2 rounded-lg`}>{icon}</span>
      </div>
      <div>
        <p className={`text-3xl font-bold text-white`}>{value}</p>
        {sub && <p className="text-xs text-zinc-600 mt-1">{sub}</p>}
      </div>
    </div>
  )
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs">
        <p className="text-zinc-400 mb-1">{label}</p>
        <p className="text-violet-400 font-semibold">
          {payload[0].value} offre{payload[0].value !== 1 ? 's' : ''}
        </p>
      </div>
    )
  }
  return null
}

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    getDashboardStats()
      .then(res => setStats(res.data))
      .catch(() => toast.error('Erreur lors du chargement des stats'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!stats) return null

  const conversionRate =
    stats.total > 0
      ? Math.round(((stats.byStatus.INTERVIEW + stats.byStatus.ACCEPTED) / stats.total) * 100)
      : 0

  const fmt = (d: string) =>
    new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-zinc-400 text-sm mt-1">Vue d'ensemble de vos candidatures</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={<Briefcase size={18} />}
          label="Total offres"
          value={stats.total}
          sub="candidatures suivies"
          color="text-violet-400"
        />
        <StatCard
          icon={<FileText size={18} />}
          label="Lettres générées"
          value={stats.lettersGenerated}
          sub="via Claude"
          color="text-blue-400"
        />
        <StatCard
          icon={<Clock size={18} />}
          label="En attente"
          value={(stats.byStatus.NEW || 0) + (stats.byStatus.APPLIED || 0)}
          sub={`${stats.byStatus.NEW || 0} nouvelles · ${stats.byStatus.APPLIED || 0} envoyées`}
          color="text-amber-400"
        />
        <StatCard
          icon={<Trophy size={18} />}
          label="Entretiens"
          value={stats.byStatus.INTERVIEW + stats.byStatus.ACCEPTED}
          sub={`taux de conversion : ${conversionRate}%`}
          color="text-green-400"
        />
      </div>

      {/* Chart + Status breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="xl:col-span-2 bg-zinc-900 border border-zinc-800 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp size={18} className="text-violet-400" />
            <h2 className="text-sm font-semibold text-white">Offres ajoutées par semaine</h2>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stats.weeklyStats} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
              <XAxis
                dataKey="week"
                tick={{ fill: '#71717a', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#71717a', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#27272a' }} />
              <Bar dataKey="offers" fill="#7c3aed" radius={[4, 4, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Status breakdown */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
          <h2 className="text-sm font-semibold text-white mb-5">Statuts</h2>
          <div className="space-y-3">
            {(Object.entries(stats.byStatus) as [keyof typeof stats.byStatus, number][]).map(
              ([status, count]) => (
                <div key={status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[status]}`}
                    >
                      {STATUS_LABELS[status]}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {stats.total > 0 && (
                      <div className="w-16 bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-violet-600 rounded-full transition-all duration-700"
                          style={{ width: `${(count / stats.total) * 100}%` }}
                        />
                      </div>
                    )}
                    <span className="text-sm font-semibold text-white w-4 text-right">{count}</span>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* Recent offers */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <h2 className="text-sm font-semibold text-white">Dernières candidatures</h2>
          <button
            onClick={() => navigate('/offers')}
            className="text-xs text-violet-400 hover:text-violet-300 flex items-center gap-1 transition-colors"
          >
            Voir tout <ChevronRight size={13} />
          </button>
        </div>

        {stats.recentOffers.length === 0 ? (
          <div className="px-6 py-8 text-center text-zinc-600 text-sm">
            Aucune candidature encore. Ajoutez votre première offre !
          </div>
        ) : (
          <div className="divide-y divide-zinc-800">
            {stats.recentOffers.map((offer: Offer) => (
              <div
                key={offer.id}
                onClick={() => navigate(`/offers/${offer.id}`)}
                className="flex items-center justify-between px-6 py-4 hover:bg-zinc-800/50 cursor-pointer transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 bg-zinc-800 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-zinc-700 transition-colors">
                    <Building2 size={15} className="text-zinc-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{offer.title}</p>
                    <p className="text-xs text-zinc-500">{offer.company} · {fmt(offer.createdAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full border font-medium ${STATUS_COLORS[offer.status]}`}
                  >
                    {STATUS_LABELS[offer.status]}
                  </span>
                  <ChevronRight size={14} className="text-zinc-700 group-hover:text-zinc-400 transition-colors" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
