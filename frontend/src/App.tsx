import React, { useState, useEffect } from 'react';
import { AppMode, AuthUser } from './types';
import { LandingView } from './views/LandingView';
import { AuthModal } from './components/AuthModal';
import { CustomerApp } from './CustomerApp';
import { VendorApp } from './VendorApp';
import { getCurrentUser, logoutUser } from './services/authService';

export default function App() {
  const [appMode, setAppMode] = useState<AppMode>('guest');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const [isCustomerAuthOpen, setIsCustomerAuthOpen] = useState(false);
  const [isVendorAuthOpen, setIsVendorAuthOpen] = useState(false);

  // Restore authenticated user session from database / localStorage on mount
  useEffect(() => {
    async function restoreSession() {
      const user = await getCurrentUser();
      if (user) {
        setAuthUser(user);
        setAppMode(user.role);
      }
      setIsInitializing(false);
    }
    restoreSession();
  }, []);

  const handleAuthenticated = (user: AuthUser) => {
    setAuthUser(user);
    setAppMode(user.role);
  };

  const handleLogout = async () => {
    await logoutUser();
    setAuthUser(null);
    setAppMode('guest');
  };

  if (appMode === 'customer' && authUser) {
    return <CustomerApp user={authUser} onLogout={handleLogout} />;
  }

  if (appMode === 'vendor' && authUser) {
    return <VendorApp user={authUser} onLogout={handleLogout} />;
  }

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Guest — show landing page + auth modals
  return (
    <>
      <LandingView
        onOpenCustomerAuth={() => setIsCustomerAuthOpen(true)}
        onOpenVendorAuth={() => setIsVendorAuthOpen(true)}
      />

      <AuthModal
        isOpen={isCustomerAuthOpen}
        onClose={() => setIsCustomerAuthOpen(false)}
        role="customer"
        onAuthenticated={handleAuthenticated}
      />

      <AuthModal
        isOpen={isVendorAuthOpen}
        onClose={() => setIsVendorAuthOpen(false)}
        role="vendor"
        onAuthenticated={handleAuthenticated}
      />
    </>
  );
}
