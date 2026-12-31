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
  X,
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
  const createItems: {
    id: CustomerWorkspace;
    label: string;
    icon: React.ElementType;
  }[] = [
    { id: 'customization-studio', label: 'Design Editor', icon: Layers },
    { id: 'ai-studio', label: 'AI Art Studio', icon: Sparkles },
    { id: '3d-lab', label: '3D Preview', icon: Box },
  ];

  const accountItems: {
    id: CustomerWorkspace;
    label: string;
    icon: React.ElementType;
    count?: number;
  }[] = [
    { id: 'explore-store', label: 'Catalog', icon: Store },
    { id: 'saved-designs', label: 'Saved Designs', icon: Bookmark, count: savedCount > 0 ? savedCount : undefined },
    { id: 'customer-orders', label: 'Orders', icon: Package },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  const initials = (user.name || user.email || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <>
      {isMobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-slate-950/50"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Customer Navigation"
        className={`w-64 shrink-0 bg-slate-950 text-slate-300 border-r border-slate-800/80 flex-col justify-between p-4 select-none transition-transform duration-200 z-50 fixed md:relative inset-y-0 left-0 ${
          isMobileOpen ? 'translate-x-0 flex' : '-translate-x-full md:translate-x-0 flex'
        }`}
      >
        <div className="space-y-6">
          {/* Brand Wordmark */}
          <div className="flex items-center justify-between px-2 pb-4 border-b border-slate-800/80">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-display font-bold text-sm shrink-0">
                V
              </div>
              <div className="min-w-0">
                <span className="text-white font-display font-semibold tracking-tight text-sm block whitespace-nowrap">
                  Vairo
                </span>
                <span className="text-[11px] text-slate-400 block whitespace-nowrap">
                  Design Suite
                </span>
              </div>
            </div>
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                className="md:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Primary Create Navigation */}
          <div className="space-y-1.5">
            <p className="px-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              Studio
            </p>
            <nav className="space-y-1">
              {createItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentWorkspace === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setWorkspace(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full min-h-[44px] md:min-h-[40px] flex items-center gap-3 px-3 rounded-lg text-sm font-medium whitespace-nowrap transition-colors text-left ${
                      isActive
                        ? 'bg-slate-800/90 text-white'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-blue-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Store & Account Navigation */}
          <div className="space-y-1.5 pt-4 border-t border-slate-800/80">
            <p className="px-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
              Store &amp; Account
            </p>
            <nav className="space-y-1">
              {accountItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentWorkspace === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setWorkspace(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full min-h-[44px] md:min-h-[40px] flex items-center justify-between gap-2 px-3 rounded-lg text-sm font-medium whitespace-nowrap transition-colors text-left ${
                      isActive
                        ? 'bg-slate-800/90 text-white'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-blue-400' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Account Footer */}
        <div className="space-y-2 border-t border-slate-800/80 pt-4">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-semibold text-white shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-white truncate">{user.name}</div>
              <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full min-h-[40px] flex items-center gap-2.5 px-3 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-900 transition-colors text-xs font-medium whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
