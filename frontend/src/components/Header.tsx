import React, { useState } from 'react';
import {
  Search,
  Sparkles,
  ShoppingBag,
  Bell,
  User as UserIcon,
  LogOut,
  ChevronDown,
  MapPin,
  Crosshair,
  Menu,
  X,
} from 'lucide-react';
import { WorkspaceType, AuthUser } from '../types';

interface HeaderProps {
  currentWorkspace: WorkspaceType;
  setWorkspace?: (ws: WorkspaceType) => void;
  cartCount: number;
  openCart?: () => void;
  onOpenCart?: () => void;
  openSearch?: () => void;
  onOpenSearch?: () => void;
  openPrintReady?: () => void;
  onOpenPrintReady?: () => void;
  openNotifications?: () => void;
  onOpenNotifications?: () => void;
  openShare?: () => void;
  unreadNotificationsCount?: number;
  isDarkMode?: boolean;
  toggleDarkMode?: () => void;
  activeDesignTitle?: string;
  auditScore?: number;
  user?: AuthUser;
  onOpenProfile?: () => void;
  onLogout?: () => void;
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentWorkspace,
  setWorkspace,
  cartCount,
  openCart,
  onOpenCart,
  openSearch,
  onOpenSearch,
  openPrintReady,
  onOpenPrintReady,
  openNotifications,
  onOpenNotifications,
  unreadNotificationsCount = 0,
  auditScore = 0,
  user,
  onOpenProfile,
  onLogout,
  onToggleSidebar,
}) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [pincode, setPincode] = useState<string>(() => {
    try {
      return localStorage.getItem('vairo_pincode') || '';
    } catch {
      return '';
    }
  });
  const [isLocating, setIsLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const fetchLocation = () => {
    if (!navigator.geolocation) {
      setLocationNotice('Location access is not available in this browser.');
      return;
    }
    setIsLocating(true);
    setLocationNotice(null);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = await res.json();
          const detectedPincode =
            data?.address?.postcode || data?.address?.postal_code || '';

          if (detectedPincode) {
            setPincode(detectedPincode);
            localStorage.setItem('vairo_pincode', detectedPincode);
            window.dispatchEvent(new Event('vairo_pincode_updated'));
          } else {
            setLocationNotice('Could not detect a postal code for your location.');
          }
        } catch {
          setLocationNotice('Unable to look up your postal code.');
        } finally {
          setIsLocating(false);
        }
      },
      () => {
        setLocationNotice('Location permission was denied.');
        setIsLocating(false);
      }
    );
  };

  const handlePincodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPincode(val);
    setLocationNotice(null);
    if (val.length === 6 || val.length === 0) {
      try {
        localStorage.setItem('vairo_pincode', val);
        window.dispatchEvent(new Event('vairo_pincode_updated'));
      } catch {
        // ignore storage errors
      }
    }
  };

  const handleOpenCart = openCart || onOpenCart || (() => {});
  const handleOpenSearch = openSearch || onOpenSearch || (() => {});
  const handleOpenPrintReady = openPrintReady || onOpenPrintReady || (() => {});
  const handleOpenNotifications = openNotifications || onOpenNotifications || (() => {});

  const handleProfileClick = () => {
    setIsUserMenuOpen(false);
    if (onOpenProfile) {
      onOpenProfile();
    } else if (setWorkspace) {
      setWorkspace('profile');
    }
  };

  const getWorkspaceTitle = (ws: WorkspaceType) => {
    switch (ws) {
      case 'customization-studio': return 'Design Editor';
      case 'ai-studio': return 'AI Art Studio';
      case '3d-lab': return '3D Preview';
      case 'explore-store': return 'Catalog';
      case 'saved-designs': return 'Saved Designs';
      case 'customer-orders': return 'Orders';
      case 'profile': return 'Profile';
      case 'vendor-orders': return 'Orders';
      case 'vendor-products': return 'Products';
      case 'vendor-add-product': return 'Add Product';
      case 'vendor-storefront': return 'Storefront';
      case 'vendor-financials': return 'Payouts';
      case 'vendor-settings': return 'Settings';
      default: return 'Vairo';
    }
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U';

  return (
    <header className="relative h-16 shrink-0 bg-surface border-b border-surface-container-high flex items-center justify-between px-4 sm:px-6 text-on-surface z-30 select-none gap-3">
      {/* Left: Menu trigger & Workspace Title */}
      <div className="flex items-center gap-3 shrink-0 min-w-0">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="md:hidden p-2 -ml-1 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low rounded-lg transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <h2 className="text-base font-display font-semibold tracking-tight whitespace-nowrap truncate">
          {getWorkspaceTitle(currentWorkspace)}
        </h2>
      </div>

      {/* Center: Quick Search & Pincode */}
      <div className="flex items-center flex-1 max-w-md gap-2 min-w-0">
        <button
          type="button"
          onClick={handleOpenSearch}
          className="flex-1 min-w-0 flex items-center justify-between px-3 h-9 rounded-lg bg-surface-container-low hover:bg-surface-container border border-surface-container-high text-xs text-on-surface-variant hover:text-on-surface transition-colors"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Search className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate whitespace-nowrap">Search products &amp; designs</span>
          </span>
          <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-on-surface-variant bg-surface rounded border border-surface-container-high shrink-0">
            ⌘K
          </kbd>
        </button>

        <div className="hidden sm:flex items-center gap-1.5 px-2.5 h-9 bg-surface-container-low border border-surface-container-high rounded-lg text-xs text-on-surface-variant focus-within:border-primary transition-colors shrink-0">
          <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
          <input
            type="text"
            placeholder="Pincode"
            aria-label="Delivery pincode"
            value={pincode}
            onChange={handlePincodeChange}
            className="w-16 bg-transparent outline-none text-on-surface font-medium tabular-nums"
            maxLength={6}
          />
          <button
            type="button"
            onClick={fetchLocation}
            title="Detect location"
            aria-label="Detect delivery location"
            className="p-1 rounded text-on-surface-variant hover:text-primary transition-colors"
          >
            <Crosshair className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin text-primary' : ''}`} />
          </button>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {auditScore > 0 && (
          <button
            type="button"
            onClick={handleOpenPrintReady}
            className="hidden lg:inline-flex h-9 px-3 rounded-lg bg-surface-container-low hover:bg-surface-container border border-surface-container-high text-xs font-medium text-on-surface items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>Print check</span>
            <span className="font-mono tabular-nums text-primary">{auditScore}%</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleOpenNotifications}
          className="relative h-9 w-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low border border-surface-container-high transition-colors"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-primary text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
              {unreadNotificationsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={handleOpenCart}
          className="h-9 px-3 rounded-lg border border-surface-container-high bg-surface hover:bg-surface-container-low text-on-surface text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors"
          aria-label={`Shopping cart with ${cartCount} items`}
        >
          <ShoppingBag className="w-4 h-4 text-primary shrink-0" />
          <span className="font-mono tabular-nums">{cartCount}</span>
        </button>

        <div className="relative pl-1 border-l border-surface-container-high">
          <button
            type="button"
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-surface-container-low transition-colors"
            aria-label="Account menu"
            aria-expanded={isUserMenuOpen}
          >
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-8 h-8 rounded-full object-cover border border-surface-container-high"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-xs font-semibold">
                {initials}
              </div>
            )}
            <ChevronDown className="w-3.5 h-3.5 text-on-surface-variant hidden sm:block" />
          </button>

          {isUserMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-surface rounded-xl shadow-lg border border-surface-container-high py-1.5 z-50 text-xs">
              <div className="px-4 py-2.5 border-b border-surface-container">
                <p className="font-semibold text-on-surface truncate">{user?.name || 'Account'}</p>
                <p className="text-on-surface-variant truncate">{user?.email || ''}</p>
              </div>
              <button
                type="button"
                onClick={handleProfileClick}
                className="w-full text-left px-4 py-2.5 hover:bg-surface-container-low flex items-center gap-2 text-on-surface font-medium"
              >
                <UserIcon className="w-4 h-4 text-primary" />
                <span>Profile &amp; addresses</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsUserMenuOpen(false);
                  if (setWorkspace) setWorkspace('explore-store');
                }}
                className="w-full text-left px-4 py-2.5 hover:bg-surface-container-low flex items-center gap-2 text-on-surface font-medium"
              >
                <ShoppingBag className="w-4 h-4 text-on-surface-variant" />
                <span>Browse catalog</span>
              </button>
              {onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full text-left px-4 py-2.5 hover:bg-red-50 text-red-600 font-medium border-t border-surface-container flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Inline geolocation notice instead of window.alert */}
      {locationNotice && (
        <div
          role="status"
          className="absolute top-full right-4 mt-2 z-50 bg-slate-900 text-white text-xs px-3 py-2 rounded-lg shadow-lg flex items-center gap-2"
        >
          <span>{locationNotice}</span>
          <button
            type="button"
            onClick={() => setLocationNotice(null)}
            className="text-slate-400 hover:text-white"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </header>
  );
};
