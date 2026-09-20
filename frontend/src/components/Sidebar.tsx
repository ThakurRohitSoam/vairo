import React from 'react';
import {
  Layers,
  Sparkles,
  Store,
  Bookmark,
  LogOut,
  Package,
  Box,
  User as UserIcon,
} from 'lucide-react';
import { CustomerWorkspace, AuthUser } from '../types';

interface SidebarProps {
  currentWorkspace: CustomerWorkspace;
  setWorkspace: (ws: CustomerWorkspace) => void;
  savedCount?: number;
  cartCount?: number;
  user: AuthUser;
  onLogout: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentWorkspace,
  setWorkspace,
  savedCount = 0,
  user,
  onLogout,
  isMobileOpen,
  onCloseMobile,
}) => {
  const workspaces: {
    id: CustomerWorkspace;
    label: string;
    sublabel: string;
    icon: React.ElementType;
    badge: string;
    badgeColor: string;
  }[] = [
    {
      id: 'customization-studio',
      label: 'Design Editor',
      sublabel: 'Customize your product',
      icon: Layers,
      badge: 'PRO',
      badgeColor: 'bg-blue-900/50 text-blue-300 border-blue-700/50',
    },
    {
      id: 'ai-studio',
      label: 'AI Art Generator',
      sublabel: 'Create artwork with AI',
      icon: Sparkles,
      badge: 'AI',
      badgeColor: 'bg-cyan-900/50 text-cyan-300 border-cyan-700/50',
    },
    {
      id: '3d-lab',
      label: '3D Preview',
      sublabel: 'See your design in 3D',
      icon: Box,
      badge: '360°',
      badgeColor: 'bg-emerald-900/50 text-emerald-300 border-emerald-700/50',
    },
  ];

  const secondaryNav: {
    id: CustomerWorkspace;
    label: string;
    icon: React.ElementType;
    badge: string;
  }[] = [
    {
      id: 'explore-store',
      label: 'Shop Products',
      icon: Store,
      badge: '6 Items',
    },
    {
      id: 'saved-designs',
      label: 'My Designs',
      icon: Bookmark,
      badge: `${savedCount}`,
    },
    {
      id: 'customer-orders',
      label: 'My Orders',
      icon: Package,
      badge: '',
    },
    {
      id: 'profile',
      label: 'My Profile',
      icon: UserIcon,
      badge: 'Verified',
    },
  ];


  const initials = user.name
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  return (
    <>
      {isMobileOpen && (
        <div 
          className="md:hidden fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm" 
          onClick={onCloseMobile}
        />
      )}
      <aside className={`w-64 shrink-0 bg-slate-900 text-slate-300 border-r border-slate-800 flex-col justify-between p-3 select-none transition-all z-50 fixed md:relative inset-y-0 left-0 transform ${isMobileOpen ? 'translate-x-0 flex' : '-translate-x-full md:translate-x-0 flex'}`}>
      <div>
        <div className="flex items-center space-x-3 px-2 py-3 border-b border-slate-800 mb-4">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-bold text-base shadow-sm shrink-0">
            V
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-white font-semibold tracking-tight text-sm">Vairo</span>
            <span className="text-[10px] text-slate-500 font-mono">DESIGN SUITE</span>
          </div>
        </div>

        {/* Workspaces navigation */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <span>Create</span>
            <span className="flex items-center gap-1 text-green-400 text-[10px] font-mono font-normal">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400"></span>
              ONLINE
            </span>
          </div>

          <nav className="space-y-1">
            {workspaces.map((ws) => {
              const Icon = ws.icon;
              const isActive = currentWorkspace === ws.id;
              return (
                <button
                  key={ws.id}
                  onClick={() => setWorkspace(ws.id)}
                  className={`w-full group flex items-center px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-left ${
                    isActive
                      ? 'bg-slate-800 text-white border-l-2 border-blue-500'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                  title={ws.label}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-white'}`} />
                  <div className="flex items-center justify-between flex-1 min-w-0 ml-3">
                    <span className="text-sm truncate font-medium">{ws.label}</span>
                    {ws.badge && (
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${ws.badgeColor}`}>
                        {ws.badge}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Secondary: My Account */}
          <div className="pt-4 border-t border-slate-800">
            <div className="block px-3 pb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              My Account
            </div>
            <nav className="space-y-1">
              {secondaryNav.map((item) => {
                const Icon = item.icon;
                const isActive = currentWorkspace === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setWorkspace(item.id)}
                    className={`w-full flex items-center px-3 py-2.5 rounded-md text-sm transition-colors text-left ${
                      isActive
                        ? 'bg-slate-800 text-white border-l-2 border-blue-500 font-medium'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                    title={item.label}
                  >
                    <Icon className="w-4 h-4 text-slate-400 shrink-0" />
                    <div className="flex items-center justify-between flex-1 min-w-0 ml-3">
                      <span className="text-sm truncate">{item.label}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-400 border border-slate-700/60">
                        {item.badge}
                      </span>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      {/* User Footer with Sign Out */}
      <div className="space-y-2 border-t border-slate-800 pt-3">
        <div className="flex items-center p-2 rounded-lg bg-slate-800/50 border border-slate-800/80">
          <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-semibold text-white shrink-0">
            {initials}
          </div>
          <div className="block ml-3 min-w-0 flex-1">
            <div className="text-xs font-medium text-white truncate">{user.name}</div>
            <div className="text-[10px] text-slate-400 truncate">{user.email}</div>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors text-sm"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span className="inline text-xs">Sign Out</span>
        </button>
      </div>
    </aside>
    </>
  );
};
