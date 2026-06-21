import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Building2, CreditCard, User, LogOut,
  Users, TrendingUp, Menu, X, Bell, Settings,
  BarChart3, Banknote, Globe2, Award, MessageSquare,
} from 'lucide-react';
import { useAuthStore } from '../../context/authStore';

// ── Nav definitions ───────────────────────────────────────────────
const MEMBER_NAV = [
  { to: '/dashboard',    icon: LayoutDashboard, label: 'Dashboard'       },
  { to: '/investment',   icon: TrendingUp,      label: 'My Investment'   },
  { to: '/payments',     icon: CreditCard,      label: 'Payments'        },
  { to: '/profile',      icon: User,            label: 'Profile'         },
  { to: '/chat',         icon: MessageSquare,   label: 'Community Chat'  },
];

const AGENT_NAV = [
  { to: '/agent/dashboard',   icon: LayoutDashboard, label: 'Dashboard'        },
  { to: '/agent/members',     icon: Users,           label: 'My Members'       },
  { to: '/agent/commissions', icon: Banknote,        label: 'Commissions'      },
  { to: '/chat',              icon: MessageSquare,   label: 'Community Chat'   },
];

const ADMIN_NAV = [
  { to: '/admin/dashboard',  icon: LayoutDashboard, label: 'Overview'         },
  { to: '/admin/factories',  icon: Building2,       label: 'Factories'        },
  { to: '/admin/members',    icon: Users,           label: 'Members'          },
  { to: '/admin/agents',     icon: Award,           label: 'Agents'           },
  { to: '/chat',             icon: MessageSquare,   label: 'Community Chat'   },
];

function getNav(role) {
  if (role === 'agent')                            return AGENT_NAV;
  if (role === 'manager' || role === 'super_admin') return ADMIN_NAV;
  return MEMBER_NAV;
}

function getRoleLabel(role) {
  const map = {
    agent:       'Agent Portal',
    manager:     'Manager Portal',
    super_admin: 'Super Admin',
  };
  return map[role] || 'Investor Portal';
}

function getRoleBadgeColor(role) {
  const map = {
    agent:       'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    manager:     'bg-purple-500/20 text-purple-400 border-purple-500/30',
    super_admin: 'bg-red-500/20 text-red-400 border-red-500/30',
    member:      'bg-green-500/20 text-green-400 border-green-500/30',
  };
  return map[role] || map.member;
}

// ── Single nav item ───────────────────────────────────────────────
function NavItem({ to, icon: Icon, label }) {
  const { pathname } = useLocation();
  const active = pathname === to || pathname.startsWith(to + '/');

  return (
    <Link to={to}
      className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200 group
        ${active
          ? 'bg-gold-500 text-navy-900 font-semibold shadow-md'
          : 'text-gray-300 hover:bg-white/10 hover:text-white'}`}>
      <Icon size={19}
        className={active ? 'text-navy-900' : 'text-gray-400 group-hover:text-white'} />
      <span className="text-sm">{label}</span>
      {active && <div className="ml-auto w-1.5 h-1.5 bg-navy-900/60 rounded-full" />}
    </Link>
  );
}

// ── Sidebar content (shared between desktop + mobile) ─────────────
function SidebarContent({ onClose }) {
  const { user, logout } = useAuthStore();
  const navigate         = useNavigate();
  const nav              = getNav(user?.role);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex flex-col h-full bg-navy-900">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/10">
        <Link to="/" onClick={onClose} className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gold-500 rounded-lg flex items-center justify-center font-display font-black text-navy-900 text-base">
            A
          </div>
          <div>
            <div className="font-display font-bold text-white text-base leading-none">AIRSP</div>
            <div className="text-gold-500 text-[10px] tracking-wider leading-none mt-0.5">
              {getRoleLabel(user?.role)}
            </div>
          </div>
        </Link>
      </div>

      {/* User badge */}
      <div className="px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-3 p-2.5 bg-white/5 rounded-xl">
          <div className="w-9 h-9 bg-gold-500/20 rounded-full flex items-center justify-center text-gold-400 font-bold text-sm flex-shrink-0">
            {user?.email?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white text-xs font-medium truncate">{user?.email}</div>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border mt-0.5 inline-block ${getRoleBadgeColor(user?.role)}`}>
              {user?.role?.replace('_', ' ')?.toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map(item => (
          <div key={item.to} onClick={onClose}>
            <NavItem {...item} />
          </div>
        ))}
      </nav>

      {/* Bottom links */}
      <div className="px-3 py-4 border-t border-white/10 space-y-0.5">
        <Link to="/factories" onClick={onClose}
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-gray-400 hover:bg-white/10 hover:text-white transition-all">
          <Globe2 size={19} />
          <span className="text-sm">Browse Factories</span>
        </Link>
        <button onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-gray-400 hover:bg-red-500/20 hover:text-red-400 transition-all">
          <LogOut size={19} />
          <span className="text-sm">Sign Out</span>
        </button>
      </div>
    </div>
  );
}

// ── Main layout ───────────────────────────────────────────────────
export default function DashboardLayout({ children, title }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuthStore();

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* ── Desktop sidebar ── */}
      <div className="hidden lg:flex lg:w-64 lg:flex-shrink-0 flex-col fixed inset-y-0 z-20 shadow-xl">
        <SidebarContent onClose={() => {}} />
      </div>

      {/* ── Mobile sidebar overlay ── */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black/60 z-30 lg:hidden" />
            <motion.div
              initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 26, stiffness: 300 }}
              className="fixed inset-y-0 left-0 w-72 z-40 lg:hidden shadow-2xl">
              <SidebarContent onClose={() => setSidebarOpen(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── Main content ── */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-10 bg-white border-b border-gray-100 shadow-sm">
          <div className="flex items-center justify-between px-4 sm:px-6 h-16">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 text-gray-500 hover:text-navy-800 rounded-lg hover:bg-gray-100 transition-colors">
                <Menu size={22} />
              </button>
              <h1 className="font-display font-bold text-navy-900 text-xl">{title}</h1>
            </div>
            <div className="flex items-center gap-2">
              {/* Chat shortcut */}
              <Link to="/chat"
                className="p-2 text-gray-400 hover:text-navy-800 transition-colors rounded-lg hover:bg-gray-100">
                <MessageSquare size={20} />
              </Link>
              {/* Notifications */}
              <button className="relative p-2 text-gray-400 hover:text-navy-800 transition-colors rounded-lg hover:bg-gray-100">
                <Bell size={20} />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-gold-500 rounded-full" />
              </button>
              {/* Role badge */}
              <div className="hidden sm:flex items-center gap-2 text-sm bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg">
                <div className="w-6 h-6 bg-navy-800 rounded-full flex items-center justify-center text-white text-xs font-bold">
                  {user?.email?.[0]?.toUpperCase()}
                </div>
                <span className="font-medium text-navy-800 capitalize text-xs">
                  {user?.role?.replace('_', ' ')}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}