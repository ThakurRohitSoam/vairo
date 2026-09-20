import React, { useState } from 'react';
import { VendorWorkspace, WorkspaceType, AuthUser } from './types';
import { Menu } from 'lucide-react';
import { VendorSidebar } from './components/VendorSidebar';
import { VendorTour } from './components/VendorTour';
import { ProductionHubView } from './views/ProductionHubView';
import { VendorProductsView } from './views/VendorProductsView';
import { VendorAddProductView } from './views/VendorAddProductView';
import { VendorStorefrontView } from './views/VendorStorefrontView';
import { VendorFinancialsView } from './views/VendorFinancialsView';
import { SettingsView } from './views/SettingsView';
import { ProfileView } from './views/ProfileView';

interface VendorAppProps {
  user: AuthUser;
  onLogout: () => void;
}

export const VendorApp: React.FC<VendorAppProps> = ({ user, onLogout }) => {
  const [currentUser, setCurrentUser] = useState<AuthUser>(user);
  const [currentWorkspace, setCurrentWorkspace] = useState<VendorWorkspace>('vendor-orders');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [vendorMetrics, setVendorMetrics] = useState({
    productsCount: 0,
    activeOrdersCount: 0
  });

  React.useEffect(() => {
    import('./services/api').then(({ fetchProductsApi, orderApi }) => {
      Promise.all([
        fetchProductsApi(),
        orderApi.getOrderMetrics()
      ]).then(([products, metrics]) => {
        setVendorMetrics({
          productsCount: products.length || 0,
          activeOrdersCount: metrics?.activeJobs || 0
        });
      });
    });
  }, [currentWorkspace]);

  // ProductionHubView expects WorkspaceType — vendor workspaces are a subset so cast is safe
  const setWorkspaceCompat = (ws: WorkspaceType) => {
    setCurrentWorkspace(ws as VendorWorkspace);
  };

  const initials = currentUser.name
    ? currentUser.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : 'VN';

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-slate-50 text-slate-900 font-sans select-none antialiased">
      <VendorTour />
      {/* Vendor Navigation */}
      <VendorSidebar
        currentWorkspace={currentWorkspace}
        setWorkspace={(ws) => {
          setCurrentWorkspace(ws);
          setIsMobileMenuOpen(false);
        }}
        user={currentUser}
        onLogout={onLogout}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        productsCount={vendorMetrics.productsCount}
        activeOrdersCount={vendorMetrics.activeOrdersCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Vendor Header */}
        <header className="h-12 shrink-0 flex items-center justify-between px-4 bg-white border-b border-slate-200">
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsMobileMenuOpen(true)} 
              className="md:hidden p-1 -ml-2 text-slate-600 hover:bg-slate-100 rounded"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-slate-800 hidden sm:inline">
              {currentWorkspace === 'vendor-orders' && 'Orders'}
              {currentWorkspace === 'vendor-products' && 'Products'}
              {currentWorkspace === 'vendor-add-product' && 'Add Product'}
              {currentWorkspace === 'vendor-storefront' && 'Storefront'}
              {currentWorkspace === 'vendor-financials' && 'Earnings'}
              {currentWorkspace === 'profile' && 'Profile'}
              {currentWorkspace === 'vendor-settings' && 'Settings'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 hidden sm:inline">Vendor Seller Hub</span>
            <button
              onClick={() => setCurrentWorkspace('profile')}
              className="flex items-center gap-2 p-1 hover:bg-slate-100 rounded-lg transition-colors"
              title="My Profile"
            >
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-7 h-7 rounded-full object-cover border border-slate-300 shadow-xs"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-blue-700 flex items-center justify-center text-[10px] font-semibold text-white">
                  {initials}
                </div>
              )}
            </button>
          </div>
        </header>

        {/* Dynamic Workspace Router */}
        <main className="flex-1 flex overflow-hidden relative">
          {currentWorkspace === 'vendor-orders' && (
            <ProductionHubView setWorkspace={setWorkspaceCompat} />
          )}
          {currentWorkspace === 'vendor-products' && (
            <VendorProductsView setWorkspace={setCurrentWorkspace} />
          )}
          {currentWorkspace === 'vendor-add-product' && (
            <VendorAddProductView
              onCancel={() => setCurrentWorkspace('vendor-products')}
              onSuccess={() => setCurrentWorkspace('vendor-products')}
            />
          )}
          {currentWorkspace === 'vendor-storefront' && (
            <VendorStorefrontView />
          )}
          {currentWorkspace === 'vendor-financials' && (
            <VendorFinancialsView />
          )}
          {currentWorkspace === 'profile' && (
            <ProfileView
              user={currentUser}
              onUpdateUser={setCurrentUser}
              onGoToDashboard={() => setCurrentWorkspace('vendor-orders')}
            />
          )}
          {currentWorkspace === 'vendor-settings' && (
            <SettingsView />
          )}
        </main>
      </div>
    </div>
  );
};

