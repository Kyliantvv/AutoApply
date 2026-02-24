import { NavLink } from 'react-router-dom'
import { LayoutDashboard, User, Briefcase, Wand2, Zap } from 'lucide-react'

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/profile', icon: User, label: 'Profil' },
  { to: '/offers', icon: Briefcase, label: 'Offres' },
  { to: '/generate', icon: Wand2, label: 'Générer' },
]

export function Sidebar() {
  return (
    <div className="w-60 h-screen bg-zinc-900 border-r border-zinc-800 flex flex-col flex-shrink-0">
      {/* Logo */}
      <div className="p-5 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-violet-600 rounded-lg flex items-center justify-center">
            <Zap size={16} className="text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white leading-tight">AutoApply</h1>
            <p className="text-xs text-zinc-500">Candidatures IA</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/30'
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-zinc-800">
        <p className="text-xs text-zinc-600 text-center">v1.0.0 · Claude Opus 4.6</p>
      </div>
    </div>
  )
}
