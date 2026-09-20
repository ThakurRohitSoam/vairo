import React, { useState, useEffect } from 'react';
import { CustomerWorkspace, AuthUser, ProductItem, CartItem } from './types';
import { PRODUCTS_CATALOG, DEFAULT_BLANK_PRODUCT, BRAND_ASSETS, INITIAL_CART_ITEMS } from './data/mockData';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { CartModal } from './components/CartModal';
import { CheckoutModal } from './components/CheckoutModal';
import { PrintReadyModal } from './components/PrintReadyModal';
import { SearchModal } from './components/SearchModal';
import { NotificationCenter } from './components/NotificationCenter';
import { ShareModal } from './components/ShareModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CustomizationStudioView } from './views/CustomizationStudioView';
import { AIStudioView } from './views/AIStudioView';
import { ThreeDLabView } from './views/ThreeDLabView';
import { CatalogView } from './views/CatalogView';
import { SavedDesignsView } from './views/SavedDesignsView';
import { CustomerOrdersView } from './views/CustomerOrdersView';
import { ProfileView } from './views/ProfileView';
import { cartApi, designApi, fetchProductsApi } from './services/api';

interface CustomerAppProps {
  user: AuthUser;
  onLogout: () => void;
}

export const CustomerApp: React.FC<CustomerAppProps> = ({ user, onLogout }) => {
  const [currentUser, setCurrentUser] = useState<AuthUser>(user);

  // Navigation & Workspace state
  const [currentWorkspace, setCurrentWorkspace] = useState<CustomerWorkspace>('explore-store');
  const [selectedProduct, setSelectedProduct] = useState<ProductItem>(DEFAULT_BLANK_PRODUCT);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Fetch backend products on mount and update selectedProduct if products are available
  useEffect(() => {
    async function loadBackendProducts() {
      try {
        const prods = await fetchProductsApi();
        if (Array.isArray(prods) && prods.length > 0) {
          setSelectedProduct(prods[0]);
        }
      } catch (err) {
        console.warn('Failed to load products from API on CustomerApp mount:', err);
      }
    }
    loadBackendProducts();
  }, []);

  // Active design title and artwork across 2D, AI Studio, and 3D Lab
  const [activeDesignTitle, setActiveDesignTitle] = useState<string>('Cyber Prismatic Tiger');
  const [activeArtworkUrl, setActiveArtworkUrl] = useState<string>(BRAND_ASSETS.activeArtwork);

  // Audit score for print quality (used by Header and PrintReadyModal)
  const [auditScore, setAuditScore] = useState<number>(0);
  const [savedCount, setSavedCount] = useState<number>(0);

  // Load backend designs count
  useEffect(() => {
    async function loadSavedCount() {
      try {
        const designs = await designApi.listDesigns();
        setSavedCount(designs.length);
      } catch (err) {
        console.warn('Failed to fetch designs count:', err);
      }
    }
    loadSavedCount();
  }, [currentWorkspace]); // refresh when navigating around


  // Cart Management
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Modal Dialogs
  const [isPrintReadyModalOpen, setIsPrintReadyModalOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  // Hydrate cart from Django PostgreSQL backend on mount
  useEffect(() => {
    async function loadCart() {
      try {
        const backendCart = await cartApi.getCart();
        if (backendCart && Array.isArray(backendCart.items)) {
          const mappedItems: CartItem[] = backendCart.items.map((item: any) => ({
            id: item.id,
            productId: item.product,
            productName: item.product_name || 'Custom Product',
            designTitle: item.design_title || 'Custom Artwork',
            color: item.color || 'Standard',
            colorHex: item.color_hex || '#111827',
            size: item.size || 'M',
            variantColor: item.color || 'Standard',
            variantHex: item.color_hex || '#111827',
            variantSize: item.size || 'M',
            quantity: item.quantity,
            unitPrice: Number(item.unit_price) || 24.99,
            printFee: Number(item.customization_price || item.print_fee) || 5.00,
            thumbnailUrl: item.thumbnail_url || BRAND_ASSETS.activeArtwork,
            customThumbnailUrl: item.thumbnail_url || BRAND_ASSETS.activeArtwork,
            platenSize: item.metadata?.platenSize || 'Standard'
          }));
          setCartItems(mappedItems);
        }
      } catch (err) {
        console.warn('Backend cart hydration fallback to default local state:', err);
      }
    }
    loadCart();
  }, []);

  // Cart handlers
  const handleAddToCart = async (
    product: ProductItem,
    colorName: string,
    colorHex: string,
    size: string,
    designTitle: string,
    thumbnail: string
  ) => {
    try {
      const backendCart = await cartApi.addItem({
        product_id: product.id,
        quantity: 1,
        options: {
          color: colorName,
          colorHex: colorHex,
          size: size,
          designTitle: designTitle || activeDesignTitle,
          thumbnailUrl: thumbnail
        }
      });
      if (backendCart && Array.isArray(backendCart.items)) {
        const mappedItems: CartItem[] = backendCart.items.map((item: any) => ({
          id: item.id,
          productId: item.product,
          productName: item.product_name || product.name,
          designTitle: item.design_title || designTitle || activeDesignTitle,
          color: item.color || colorName,
          colorHex: item.color_hex || colorHex,
          size: item.size || size,
          variantColor: item.color || colorName,
          variantHex: item.color_hex || colorHex,
          variantSize: item.size || size,
          quantity: item.quantity,
          unitPrice: Number(item.unit_price) || product.basePrice,
          printFee: Number(item.customization_price || item.print_fee) || product.printPrice,
          thumbnailUrl: item.thumbnail_url || thumbnail,
          customThumbnailUrl: item.thumbnail_url || thumbnail,
          platenSize: product.printArea
        }));
        setCartItems(mappedItems);
      }
    } catch (err) {
      console.warn('Backend add item fallback:', err);
      const newItem: CartItem = {
        id: `cart-${Date.now()}`,
        productId: product.id,
        productName: product.name,
        designTitle: designTitle || activeDesignTitle,
        color: colorName,
        colorHex: colorHex,
        size: size,
        variantColor: colorName,
        variantHex: colorHex,
        variantSize: size,
        quantity: 1,
        unitPrice: product.basePrice,
        printFee: product.printPrice,
        thumbnailUrl: thumbnail,
        customThumbnailUrl: thumbnail,
        platenSize: product.printArea,
      };
      setCartItems(prev => [newItem, ...prev]);
    }
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = async (id: string, newQty: number) => {
    try {
      const backendCart = await cartApi.updateQuantity(id, newQty);
      if (backendCart && Array.isArray(backendCart.items)) {
        setCartItems(prev => prev.map(item => {
          const match = backendCart.items.find((bi: any) => bi.id === id);
          return match ? { ...item, quantity: match.quantity } : item;
        }));
      }
    } catch (err) {
      setCartItems(prev => prev.map(item => item.id === id ? { ...item, quantity: Math.max(1, newQty) } : item));
    }
  };

  const handleRemoveFromCart = async (id: string) => {
    try {
      await cartApi.removeItem(id);
    } catch (err) {
      console.warn('Backend remove item error:', err);
    }
    setCartItems(prev => prev.filter(item => item.id !== id));
  };

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  // After order placed: clear cart, close checkout — do NOT redirect to vendor hub
  const handleOrderPlaced = async (_orderId: string) => {
    try {
      await cartApi.clearCart();
    } catch (err) {
      console.warn('Backend clear cart error:', err);
    }
    setCartItems([]);
    setIsCheckoutOpen(false);
  };

  // Artwork transfer between AI Studio / Catalog → Customization Studio
  const handleApplyArtwork = (url: string, title: string) => {
    setActiveArtworkUrl(url);
    setActiveDesignTitle(title);
  };

  const cartCount = cartItems.reduce((acc, item) => acc + (item.quantity || 1), 0);

  const handleSetWorkspace = (ws: any) => {
    setCurrentWorkspace(ws as CustomerWorkspace);
  };

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-slate-50 text-slate-900 font-sans select-none antialiased">
      {/* 1. SIDEBAR NAVIGATION */}
      <Sidebar
        currentWorkspace={currentWorkspace}
        setWorkspace={(ws) => {
          setCurrentWorkspace(ws);
          setIsMobileMenuOpen(false);
        }}
        cartCount={cartCount}
        savedCount={savedCount}
        user={currentUser}
        onLogout={onLogout}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* 2. MAIN APPLICATION CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Global Top Header */}
        <Header
          currentWorkspace={currentWorkspace}
          setWorkspace={(ws) => setCurrentWorkspace(ws as CustomerWorkspace)}
          cartCount={cartCount}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenSearch={() => setIsSearchModalOpen(true)}
          onOpenNotifications={() => setIsNotificationsOpen(true)}
          onOpenPrintReady={() => setIsPrintReadyModalOpen(true)}
          activeDesignTitle={activeDesignTitle}
          auditScore={auditScore}
          user={currentUser}
          onOpenProfile={() => setCurrentWorkspace('profile')}
          onLogout={onLogout}
          onToggleSidebar={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        />

        {/* Dynamic Workspace Router */}
        <main className="flex-1 flex overflow-hidden relative">
          <ErrorBoundary>
            {currentWorkspace === 'explore-store' && (
              <CatalogView
                onSelectProduct={setSelectedProduct}
                setWorkspace={handleSetWorkspace}
              />
            )}

            {currentWorkspace === 'customization-studio' && (
              <CustomizationStudioView
                product={selectedProduct}
                setWorkspace={handleSetWorkspace}
                onAddToCart={handleAddToCart}
                onOpenPrintReadyModal={() => setIsPrintReadyModalOpen(true)}
                onSelectProduct={setSelectedProduct}
              />
            )}

            {currentWorkspace === 'ai-studio' && (
              <AIStudioView
                setWorkspace={handleSetWorkspace}
                onApplyArtworkToStudio={handleApplyArtwork}
              />
            )}

            {currentWorkspace === '3d-lab' && (
              <ThreeDLabView
                product={selectedProduct}
                setWorkspace={handleSetWorkspace}
                onAddToCart={handleAddToCart}
                onOpenShareModal={() => setIsShareModalOpen(true)}
                activeDesignTitle={activeDesignTitle}
                activeArtworkUrl={activeArtworkUrl}
              />
            )}

            {currentWorkspace === 'saved-designs' && (
              <SavedDesignsView
                setWorkspace={handleSetWorkspace}
                onSelectProduct={setSelectedProduct}
                onApplyArtworkToStudio={handleApplyArtwork}
                onOpenShareModal={() => setIsShareModalOpen(true)}
              />
            )}

            {currentWorkspace === 'customer-orders' && (
            <CustomerOrdersView />
          )}
          {currentWorkspace === 'profile' && (
              <ProfileView
                user={currentUser}
                onUpdateUser={setCurrentUser}
                onGoToDashboard={() => setCurrentWorkspace('explore-store')}
              />
            )}
          </ErrorBoundary>
        </main>
      </div>

      {/* 3. MODALS & FLYOUT OVERLAYS */}
      <CartModal
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveFromCart}
        onCheckout={handleProceedToCheckout}
        onOpenStudioItem={(productId) => {
          const found = PRODUCTS_CATALOG.find(p => p.id === productId);
          if (found) setSelectedProduct(found);
          setCurrentWorkspace('customization-studio');
          setIsCartOpen(false);
        }}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cartItems}
        onOrderPlaced={handleOrderPlaced}
      />

      <PrintReadyModal
        isOpen={isPrintReadyModalOpen}
        onClose={() => setIsPrintReadyModalOpen(false)}
        onApplyOptimization={() => {
          // Optimization acknowledged — score update would come from backend
        }}
        currentScore={auditScore}
      />

      <SearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelectProduct={(productId) => {
          const found = PRODUCTS_CATALOG.find(p => p.id === productId);
          if (found) setSelectedProduct(found);
          setCurrentWorkspace('customization-studio');
          setIsSearchModalOpen(false);
        }}
        onSelectPrompt={(prompt) => {
          // Pass prompt to AI Studio when navigating there
          setActiveDesignTitle(prompt);
          setCurrentWorkspace('ai-studio');
          setIsSearchModalOpen(false);
        }}
        onSelectWorkspace={(ws) => {
          // Only allow customer workspaces
          const customerWs = ws as CustomerWorkspace;
          setCurrentWorkspace(customerWs);
          setIsSearchModalOpen(false);
        }}
      />

      <NotificationCenter
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        onClearAll={() => {}}
      />

      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        designTitle={activeDesignTitle}
      />
    </div>
  );
};
