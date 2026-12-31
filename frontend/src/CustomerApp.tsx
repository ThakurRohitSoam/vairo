import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CustomerWorkspace, AuthUser, ProductItem, CartItem, DesignLayer } from './types';
import { PRODUCTS_CATALOG, DEFAULT_BLANK_PRODUCT, BRAND_ASSETS } from './data/mockData';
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
import { composeSurfaceCanvas } from './components/three/designComposer';
import {
  GarmentMaterialType,
  PrintTechniqueType,
  resolveModelManifest,
} from './components/three/productModels';

interface CustomerAppProps {
  user: AuthUser;
  onLogout: () => void;
}

export type DesignSurfacesState = Record<string, DesignLayer[]>;

const buildInitialSurfaces = (artworkUrl: string, title: string): DesignSurfacesState => ({
  Front: [
    {
      id: 'layer-art-1',
      type: 'image',
      name: title || 'Main Artwork',
      content: artworkUrl,
      x: 50,
      y: 44,
      width: 170,
      height: 170,
      rotation: 0,
      scale: 1,
      opacity: 100,
      isVisible: true,
      isLocked: false,
      zIndex: 1,
    },
    {
      id: 'layer-text-1',
      type: 'text',
      name: 'Studio Label',
      content: 'VAIRO STUDIO',
      x: 50,
      y: 78,
      width: 180,
      height: 32,
      rotation: 0,
      scale: 1,
      opacity: 95,
      color: '#4cd7f6',
      fontSize: 15,
      fontFamily: 'JetBrains Mono',
      letterSpacing: 3,
      isVisible: true,
      isLocked: false,
      zIndex: 2,
    },
  ],
  Back: [],
});

export const CustomerApp: React.FC<CustomerAppProps> = ({ user, onLogout }) => {
  const [currentUser, setCurrentUser] = useState<AuthUser>(user);

  // Navigation & Workspace state
  const [currentWorkspace, setCurrentWorkspace] = useState<CustomerWorkspace>('explore-store');
  const [selectedProduct, setSelectedProduct] = useState<ProductItem>(DEFAULT_BLANK_PRODUCT);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Shared live design state bridging Design Studio ↔ 3D Preview ↔ AI Studio
  const [activeDesignTitle, setActiveDesignTitle] = useState<string>('Cyber Prismatic Tiger');
  const [activeArtworkUrl, setActiveArtworkUrl] = useState<string>(BRAND_ASSETS.activeArtwork);
  const [designSurfaces, setDesignSurfaces] = useState<DesignSurfacesState>(() =>
    buildInitialSurfaces(BRAND_ASSETS.activeArtwork, 'Cyber Prismatic Tiger')
  );
  const [garmentColorHex, setGarmentColorHex] = useState<string>(
    DEFAULT_BLANK_PRODUCT.colors?.[0]?.hex || '#111827'
  );
  const [garmentMaterial, setGarmentMaterial] = useState<GarmentMaterialType>(
    resolveModelManifest(DEFAULT_BLANK_PRODUCT).defaultMaterial
  );
  const [printTechnique, setPrintTechnique] = useState<PrintTechniqueType>('dtg');

  // Offscreen canvases composed once and reused across both 2D studio & 3D Lab
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [textureRevision, setTextureRevision] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    if (!frontCanvasRef.current) frontCanvasRef.current = document.createElement('canvas');
    if (!backCanvasRef.current) backCanvasRef.current = document.createElement('canvas');

    const frontLayers = designSurfaces.Front || [];
    const backLayers = designSurfaces.Back || [];

    Promise.all([
      composeSurfaceCanvas(frontLayers, frontCanvasRef.current, {
        width: 1024,
        height: 1280,
        transparent: true,
      }),
      composeSurfaceCanvas(backLayers, backCanvasRef.current, {
        width: 1024,
        height: 1280,
        transparent: true,
      }),
    ]).then(() => {
      if (!cancelled) {
        setTextureRevision((r) => r + 1);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [designSurfaces]);

  const handleSelectProduct = useCallback((product: ProductItem) => {
    setSelectedProduct(product);
    setGarmentMaterial(resolveModelManifest(product).defaultMaterial);
    if (product.colors && product.colors.length > 0) {
      setGarmentColorHex(product.colors[0].hex);
    }
  }, []);

  // Fetch backend products on mount and update selectedProduct if available
  useEffect(() => {
    async function loadBackendProducts() {
      try {
        const prods = await fetchProductsApi();
        if (Array.isArray(prods) && prods.length > 0) {
          handleSelectProduct(prods[0]);
        }
      } catch (err) {
        console.warn('Failed to load products from API on CustomerApp mount:', err);
      }
    }
    loadBackendProducts();
  }, [handleSelectProduct]);

  // Audit score for print quality (used by Header and PrintReadyModal)
  const [auditScore] = useState<number>(0);
  const [savedCount, setSavedCount] = useState<number>(0);

  useEffect(() => {
    async function loadSavedCount() {
      try {
        const designs = await designApi.listDesigns();
        setSavedCount(designs.length);
      } catch {
        // ignore if offline / signed out
      }
    }
    loadSavedCount();
  }, [currentWorkspace]);

  // Cart Management
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Modal Dialogs
  const [isPrintReadyModalOpen, setIsPrintReadyModalOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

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
            printFee: Number(item.customization_price || item.print_fee) || 5.0,
            thumbnailUrl: item.thumbnail_url || BRAND_ASSETS.activeArtwork,
            customThumbnailUrl: item.thumbnail_url || BRAND_ASSETS.activeArtwork,
            platenSize: item.metadata?.platenSize || 'Standard',
          }));
          setCartItems(mappedItems);
        }
      } catch {
        // ignore when offline
      }
    }
    loadCart();
  }, []);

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
          colorHex,
          size,
          designTitle: designTitle || activeDesignTitle,
          thumbnailUrl: thumbnail,
        },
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
          platenSize: product.printArea,
        }));
        setCartItems(mappedItems);
      }
    } catch {
      const newItem: CartItem = {
        id: `cart-${Date.now()}`,
        productId: product.id,
        productName: product.name,
        designTitle: designTitle || activeDesignTitle,
        color: colorName,
        colorHex,
        size,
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
      setCartItems((prev) => [newItem, ...prev]);
    }
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = async (id: string, newQty: number) => {
    try {
      const backendCart = await cartApi.updateQuantity(id, newQty);
      if (backendCart && Array.isArray(backendCart.items)) {
        setCartItems((prev) =>
          prev.map((item) => {
            const match = backendCart.items.find((bi: any) => bi.id === id);
            return match ? { ...item, quantity: match.quantity } : item;
          })
        );
      }
    } catch {
      setCartItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, quantity: Math.max(1, newQty) } : item))
      );
    }
  };

  const handleRemoveFromCart = async (id: string) => {
    try {
      await cartApi.removeItem(id);
    } catch {
      // ignore offline
    }
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  const handleOrderPlaced = async (_orderId: string) => {
    try {
      await cartApi.clearCart();
    } catch {
      // ignore offline
    }
    setCartItems([]);
    setIsCheckoutOpen(false);
  };

  // Artwork transfer between AI Studio / Saved Designs → Design Studio & 3D Preview
  const handleApplyArtwork = useCallback((url: string, title: string) => {
    setActiveArtworkUrl(url);
    setActiveDesignTitle(title);
    if (!url) return;
    setDesignSurfaces((prev) => {
      const existingFront = prev.Front || [];
      const newLayer: DesignLayer = {
        id: `layer-art-${Date.now()}`,
        type: 'image',
        name: (title || 'Artwork').slice(0, 24),
        content: url,
        x: 50,
        y: 44,
        width: 170,
        height: 170,
        rotation: 0,
        scale: 1,
        opacity: 100,
        isVisible: true,
        isLocked: false,
        zIndex: existingFront.length + 1,
      };
      // Replace primary default artwork if only initial layers exist, otherwise append
      const hasOnlyDefault =
        existingFront.length <= 2 && existingFront.some((l) => l.id === 'layer-art-1');
      return {
        ...prev,
        Front: hasOnlyDefault
          ? existingFront.map((l) => (l.id === 'layer-art-1' ? { ...l, name: title || l.name, content: url } : l))
          : [...existingFront, newLayer],
      };
    });
  }, []);

  const cartCount = cartItems.reduce((acc, item) => acc + (item.quantity || 1), 0);

  const handleSetWorkspace = (ws: any) => {
    setCurrentWorkspace(ws as CustomerWorkspace);
  };

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-surface-container-low text-on-surface font-sans antialiased">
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

        <main className="flex-1 flex overflow-hidden relative min-h-0">
          <ErrorBoundary>
            {currentWorkspace === 'explore-store' && (
              <CatalogView
                onSelectProduct={handleSelectProduct}
                setWorkspace={handleSetWorkspace}
              />
            )}

            {currentWorkspace === 'customization-studio' && (
              <CustomizationStudioView
                product={selectedProduct}
                setWorkspace={handleSetWorkspace}
                onAddToCart={handleAddToCart}
                onOpenPrintReadyModal={() => setIsPrintReadyModalOpen(true)}
                onSelectProduct={handleSelectProduct}
                designSurfaces={designSurfaces}
                onChangeDesignSurfaces={setDesignSurfaces}
                frontCanvas={frontCanvasRef.current}
                backCanvas={backCanvasRef.current}
                textureRevision={textureRevision}
                selectedColorHex={garmentColorHex}
                onChangeColorHex={setGarmentColorHex}
                selectedMaterial={garmentMaterial}
                onChangeMaterial={setGarmentMaterial}
                selectedPrintTechnique={printTechnique}
                onChangePrintTechnique={setPrintTechnique}
                activeDesignTitle={activeDesignTitle}
                onChangeDesignTitle={setActiveDesignTitle}
                onDesignSaved={() => setSavedCount((c) => c + 1)}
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
                frontCanvas={frontCanvasRef.current}
                backCanvas={backCanvasRef.current}
                textureRevision={textureRevision}
                selectedColorHex={garmentColorHex}
                onChangeColorHex={setGarmentColorHex}
                selectedMaterial={garmentMaterial}
                onChangeMaterial={setGarmentMaterial}
                selectedPrintTechnique={printTechnique}
                onChangePrintTechnique={setPrintTechnique}
              />
            )}

            {currentWorkspace === 'saved-designs' && (
              <SavedDesignsView
                setWorkspace={handleSetWorkspace}
                onSelectProduct={handleSelectProduct}
                onApplyArtworkToStudio={handleApplyArtwork}
                onOpenShareModal={() => setIsShareModalOpen(true)}
              />
            )}

            {currentWorkspace === 'customer-orders' && <CustomerOrdersView />}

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
          const found = PRODUCTS_CATALOG.find((p) => p.id === productId);
          if (found) handleSelectProduct(found);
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
        onApplyOptimization={() => {}}
        currentScore={auditScore}
      />

      <SearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelectProduct={(productId) => {
          const found = PRODUCTS_CATALOG.find((p) => p.id === productId);
          if (found) handleSelectProduct(found);
          setCurrentWorkspace('customization-studio');
          setIsSearchModalOpen(false);
        }}
        onSelectPrompt={(prompt) => {
          setActiveDesignTitle(prompt);
          setCurrentWorkspace('ai-studio');
          setIsSearchModalOpen(false);
        }}
        onSelectWorkspace={(ws) => {
          setCurrentWorkspace(ws as CustomerWorkspace);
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
