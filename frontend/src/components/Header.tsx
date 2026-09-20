import React, { useState } from 'react';
import { 
  Search, 
  Sparkles, 
  ShoppingBag, 
  Bell, 
  Sun, 
  Moon, 
  Layers, 
  CheckCircle2,
  Box,
  Sliders,
  Cpu,
  Share2,
  User as UserIcon,
  LogOut,
  ChevronDown,
  MapPin,
  Crosshair,
  Menu
} from 'lucide-react';
import { WorkspaceType, AuthUser } from '../types';
import { BRAND_ASSETS } from '../data/mockData';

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
  openShare,
  unreadNotificationsCount = 2,
  activeDesignTitle = 'Cyber Prismatic Tiger',
  auditScore = 98,
  user,
  onOpenProfile,
  onLogout,
  onToggleSidebar,
}) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [pincode, setPincode] = useState<string>(() => localStorage.getItem('vairo_pincode') || '');
  const [isLocating, setIsLocating] = useState(false);

  const fetchLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
        const data = await res.json();
        const detectedPincode = data?.address?.postcode || data?.address?.postal_code || '';
        
        if (detectedPincode) {
          setPincode(detectedPincode);
          localStorage.setItem('vairo_pincode', detectedPincode);
          window.dispatchEvent(new Event('storage')); // trigger updates if listening
        } else {
          alert("Could not determine pincode from location.");
        }
      } catch (err) {
        console.error(err);
        alert("Failed to reverse geocode location.");
      } finally {
        setIsLocating(false);
      }
    }, (error) => {
      console.error(error);
      alert("Unable to retrieve your location");
      setIsLocating(false);
    });
  };

  const handlePincodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPincode(val);
    if (val.length === 6 || val.length === 0) {
      localStorage.setItem('vairo_pincode', val);
      // Optional: trigger re-fetch or event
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
      case 'ai-studio': return 'AI Art Generator';
      case '3d-lab': return '3D Preview';
      case 'explore-store': return 'Shop Products';
      case 'saved-designs': return 'My Designs';
      case 'profile': return 'My Profile';
      case 'vendor-orders': return 'Order Tracker';
      case 'vendor-products': return 'Manage Products';
      case 'vendor-storefront': return 'Storefront Hub';
      case 'vendor-financials': return 'Earnings & Escrow';
      case 'vendor-settings': return 'Settings';
      default: return 'Dashboard';
    }
  };

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : 'US';

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 lg:px-8 text-slate-800 z-20 shadow-xs select-none">
      {/* Left: Suite title & status badge */}
      <div className="flex items-center space-x-2 md:space-x-4">
        {onToggleSidebar && (
          <button onClick={onToggleSidebar} className="md:hidden p-1 text-slate-600 hover:bg-slate-100 rounded">
            <Menu className="w-5 h-5" />
          </button>
        )}
        <h2 className="text-sm md:text-lg font-semibold text-slate-800 tracking-tight hidden sm:block">
          {getWorkspaceTitle(currentWorkspace)}
        </h2>
        <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-green-100 text-green-700 text-[10px] font-bold rounded uppercase tracking-wide border border-green-200">
          <span className="w-1.5 h-1.5 rounded-full bg-green-600"></span>
          Ready
        </span>
      </div>

      {/* Middle: Global Quick Search & Pincode */}
      <div className="flex items-center flex-1 max-w-lg mx-2 md:mx-6 gap-2">
        <button
          onClick={handleOpenSearch}
          className="flex-1 flex items-center justify-between px-2.5 md:px-3.5 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs text-slate-500 hover:text-slate-800 transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">Search...</span>
          </div>
          <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white rounded border border-slate-200">
            ⌘K
          </kbd>
        </button>
        
        <div className="flex items-center gap-1.5 px-2 md:px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 focus-within:border-blue-400 transition-colors shrink-0">
          <MapPin className="w-3.5 h-3.5 text-blue-500 hidden sm:block" />
          <input
            type="text"
            placeholder="Pincode"
            value={pincode}
            onChange={handlePincodeChange}
            className="w-12 md:w-16 bg-transparent outline-none text-slate-800 font-semibold"
            maxLength={6}
            title="Enter delivery pincode"
          />
          <button onClick={fetchLocation} title="Detect Location" className="p-0.5 hover:bg-slate-200 rounded text-slate-400 hover:text-blue-600 transition-colors">
            <Crosshair className={`w-3 h-3 ${isLocating ? 'animate-spin text-blue-500' : ''}`} />
          </button>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center space-x-3">
        {/* Quality Check Action */}
        <button
          onClick={handleOpenPrintReady}
          className="hidden md:flex px-3.5 py-1.5 text-sm font-semibold text-white bg-blue-600 rounded-md hover:bg-blue-700 shadow-sm transition-colors items-center gap-2"
          title="Check your design is ready to print"
        >
          <Sparkles className="w-3.5 h-3.5 text-blue-200" />
          <span>Quality Check</span>
          <span className="hidden sm:inline-block text-[10px] bg-blue-500/80 px-1.5 py-0.5 rounded font-mono font-bold text-white">
            {auditScore}%
          </span>
        </button>

        {/* Notifications */}
        <button
          onClick={handleOpenNotifications}
          className="relative p-2 text-slate-600 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
          title="Notifications"
        >
          <Bell className="w-4 h-4 text-slate-500" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
              {unreadNotificationsCount}
            </span>
          )}
        </button>

        {/* Shopping Bag */}
        <button
          onClick={handleOpenCart}
          className="px-3 py-1.5 text-sm font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors flex items-center gap-2"
          title="Shopping Cart"
        >
          <ShoppingBag className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-semibold">{cartCount}</span>
        </button>

        {/* Profile Avatar & Dropdown */}
        <div className="relative border-l border-slate-200 pl-2">
          <button
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className="flex items-center gap-2 p-1 hover:bg-slate-100 rounded-lg transition-colors focus:outline-none"
            title="Account Menu"
          >
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-8 h-8 rounded-full object-cover border border-slate-300 shadow-xs"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white border border-blue-700 flex items-center justify-center text-xs font-bold shadow-xs">
                {initials}
              </div>
            )}
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 hidden sm:block" />
          </button>

          {isUserMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50 animate-fadeIn text-xs">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="font-bold text-slate-900 truncate">{user?.name || 'User Profile'}</p>
                <p className="text-slate-500 text-[11px] truncate">{user?.email || 'verified'}</p>
              </div>

              <button
                onClick={handleProfileClick}
                className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 hover:text-blue-600 font-medium"
              >
                <UserIcon className="w-4 h-4 text-blue-500" />
                <span>My Profile & Addresses</span>
              </button>

              <button
                onClick={() => { setIsUserMenuOpen(false); if (setWorkspace) setWorkspace('explore-store'); }}
                className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-medium"
              >
                <ShoppingBag className="w-4 h-4 text-slate-400" />
                <span>Dashboard / Store</span>
              </button>

              {onLogout && (
                <button
                  onClick={() => { setIsUserMenuOpen(false); onLogout(); }}
                  className="w-full text-left px-4 py-2.5 hover:bg-red-50 text-red-600 font-medium border-t border-slate-100 flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4 text-red-500" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

