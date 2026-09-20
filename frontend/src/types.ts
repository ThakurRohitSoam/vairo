// Auth types
export type AppMode = 'guest' | 'customer' | 'vendor';

export interface UserAddress {
  id?: string;
  title: string;
  fullName: string;
  streetAddress: string;
  apartmentSuite?: string;
  city: string;
  stateProvince: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
}

export interface AuthUser {
  id?: string;
  name: string;
  email: string;
  role: 'customer' | 'vendor';
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  avatar?: string;
  bio?: string;
  businessName?: string;
  addresses?: UserAddress[];
}

// Workspace types — split by role
export type CustomerWorkspace =
  | 'explore-store'
  | 'customization-studio'
  | 'ai-studio'
  | '3d-lab'
  | 'saved-designs'
  | 'customer-orders'
  | 'profile';

export type VendorWorkspace =
  | 'vendor-orders'
  | 'vendor-products'
  | 'vendor-add-product'
  | 'vendor-storefront'
  | 'vendor-financials'
  | 'vendor-settings'
  | 'profile';

// Keep WorkspaceType as union for backward compatibility
export type WorkspaceType = CustomerWorkspace | VendorWorkspace;


export interface ProductItem {
  id: string;
  name: string;
  category: 'Apparel' | 'Drinkware' | 'Accessories' | 'Headwear' | 'Home & Living';
  basePrice: number;
  printPrice: number;
  rating: number;
  reviewsCount: number;
  image: string;
  mockup3D: string;
  colors: { name: string; hex: string; bgClass: string }[];
  sizes: string[];
  printArea: string;
  dpi: number;
  description: string;
  isCustomizable: boolean;
  isAiReady: boolean;
  surfaces: string[];
  fabricType?: string;
  gsm?: number;
  fitType?: 'OVERSIZED' | 'REGULAR' | 'SLIM';
  neckline?: string;
  sleeve?: string;
  washCare?: string;
  vendorName?: string;
  vendorType?: 'STOCKIST' | 'PRINT_HOUSE' | 'HYBRID';
}

export interface ProductReview {
  id: string;
  userEmail: string;
  rating: number;
  fitFeedback: 'RUNS_SMALL' | 'TRUE_TO_SIZE' | 'RUNS_LARGE';
  userHeightCm?: number;
  userWeightKg?: number;
  reviewText: string;
  mediaUrls: string[];
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface PreflightCheckResult {
  dpi: number;
  isDpiValid: boolean;
  cmykGamutWarning: boolean;
  seamBoundaryOverlap: boolean;
  status: 'PASSED' | 'WARNING' | 'FAILED';
  errors: string[];
  warnings: string[];
  recommendedUpscale?: boolean;
}

export interface PaymentOptionsRule {
  allowFullCod: boolean;
  requiresAdvanceDeposit: boolean;
  advanceAmountRequired: number;
  codBalanceDue: number;
  depositPercent?: number;
  reason: string;
}

export interface TeamRosterItem {
  id: string;
  name: string;
  number: string;
  size: string;
}

export interface CreatorStorefront {
  id: string;
  creatorName: string;
  vanityHandle: string;
  avatarUrl: string;
  publishedDesignsCount: number;
  royaltyRate: number;
}

export interface DesignLayer {
  id: string;
  type: 'image' | 'text' | 'shape';
  name: string;
  content: string; // image url or text content
  x: number; // px or %
  y: number;
  width: number;
  height: number;
  rotation: number;
  scale: number;
  opacity: number;
  color?: string;
  fontSize?: number;
  fontFamily?: string;
  letterSpacing?: number;
  isVisible: boolean;
  isLocked: boolean;
  zIndex: number;
}

export interface PrintAuditScore {
  score: number;
  status: 'Optimal' | 'Warning' | 'Critical';
  resolutionDpi: number;
  resolutionPx: string;
  marginSafe: string;
  maskAlpha: string;
  contrastRatio: string;
  bleedViolationMm: number;
  colorProfiles: string;
}

export interface KanbanJob {
  id: string;
  orderNumber: string;
  title: string;
  productName: string;
  customerName: string;
  shippingMethod: string;
  variant: string;
  units: number;
  status: 'new' | 'verified' | 'batched' | 'printing' | 'qa_cure' | 'pack_dispatch';
  stageLabel: string;
  platenSize: string;
  assignedEngine: string;
  dpi: number;
  printDimensions: string;
  progressPercent?: number;
  eta?: string;
  temperature?: string;
  deltaE?: string;
  trackingNumber?: string;
  isPriority: boolean;
  thumbnailUrl: string;
}

export interface CartItem {
  id: string;
  productId: string;
  productName: string;
  variantColor?: string;
  variantHex?: string;
  variantSize?: string;
  color?: string;
  colorHex?: string;
  size?: string;
  designTitle: string;
  customThumbnailUrl?: string;
  thumbnailUrl?: string;
  surfaceCount?: number;
  quantity: number;
  unitPrice: number;
  printFee?: number;
  totalPrice?: number;
  qualityScore?: number;
  platenSize?: string;
}

export interface SavedDesign {
  id: string;
  title: string;
  productName: string;
  productId: string;
  updatedAt: string;
  thumbnail: string;
  thumbnailUrl?: string;
  colorName?: string;
  color?: string;
  size?: string;
  colorHex: string;
  layersCount: number;
  isOrdered: boolean;
  printFeasibilityScore?: number;
  // Full design state — persisted to localStorage (and eventually Django backend)
  layers?: DesignLayer[];
}

// ==========================================
// BACKEND API DATA CONTRACTS (Phases 06 - 10)
// ==========================================

// Backend Asset Types (Phase 06)
export type AssetType =
  | 'CUSTOMER_UPLOAD'
  | 'LOGO'
  | 'ARTWORK'
  | 'SVG'
  | 'FONT'
  | 'AI_OUTPUT'
  | 'MOCKUP'
  | 'THREE_D_MODEL'
  | 'PRODUCTION_FILE'
  | 'THUMBNAIL'
  | 'PROCESSED_IMAGE';

export type AssetStatus = 'UPLOADING' | 'UPLOADED' | 'PROCESSING' | 'READY' | 'FAILED' | 'DELETED';
export type AccessScope = 'PRIVATE' | 'PUBLIC' | 'INTERNAL';

export interface BackendAsset {
  id: string;
  owner?: string | null;
  owner_email?: string;
  asset_type: AssetType;
  original_filename: string;
  storage_key: string;
  storage_bucket: string;
  mime_type: string;
  file_extension: string;
  file_size: number;
  width?: number | null;
  height?: number | null;
  checksum?: string;
  status: AssetStatus;
  access_scope: AccessScope;
  parent_asset?: string | null;
  metadata: Record<string, any>;
  download_url: string;
  derivatives_count: number;
  created_at: string;
  updated_at: string;
}

export interface UploadUrlResponse {
  asset_id: string;
  upload_url: string;
  method: string;
  headers: Record<string, string>;
  storage_key: string;
  bucket: string;
  asset: BackendAsset;
}

// Backend Customization Engine Types (Phase 07)
export type BackendDesignStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type BackendLayerType = 'IMAGE' | 'TEXT' | 'SVG' | 'SHAPE' | 'AI_ARTWORK';

export interface BackendDesignLayer {
  id: string;
  surface: string;
  layer_type: BackendLayerType;
  asset?: string | null;
  asset_detail?: BackendAsset | null;
  name: string;
  x: number; // Normalized 0.0 to 1.0
  y: number;
  width: number;
  height: number;
  rotation: number;
  scale_x: number;
  scale_y: number;
  opacity: number;
  z_index: number;
  is_visible: boolean;
  is_locked: boolean;
  data: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface BackendDesignSurface {
  id: string;
  design: string;
  printable_area: string;
  printable_area_detail?: any;
  surface_identifier: string;
  layers: BackendDesignLayer[];
  metadata: Record<string, any>;
  created_at: string;
}

export interface BackendDesign {
  id: string;
  owner: string;
  owner_email?: string;
  product?: string | null;
  template?: string | null;
  name: string;
  status: BackendDesignStatus;
  active_version: number;
  thumbnail_asset?: string | null;
  thumbnail_url?: string;
  surfaces: BackendDesignSurface[];
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

// Backend AI Types (Phases 08 & 10)
export type AIProviderType = 'LOCAL' | 'REPLICATE' | 'OPENAI' | 'MOCK';
export type JobType = 'TEXT_TO_IMAGE' | 'IMAGE_TO_IMAGE' | 'BG_REMOVAL' | 'UPSCALE' | 'PRINT_AUDIT';
export type JobStatus = 'PENDING' | 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';

export interface AIModel {
  id: string;
  provider: AIProviderType;
  model_identifier: string;
  display_name: string;
  capabilities: string[];
  is_active: boolean;
  config_metadata: Record<string, any>;
}

export interface AIJob {
  id: string;
  user?: string | null;
  job_type: JobType;
  status: JobStatus;
  model?: string | null;
  model_detail?: AIModel | null;
  input_assets: string[];
  input_assets_detail: BackendAsset[];
  output_assets: string[];
  output_assets_detail: BackendAsset[];
  parameters: Record<string, any>;
  progress_percent: number;
  error_message: string;
  retry_count: number;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AIGeneration {
  id: string;
  user: string;
  job?: string | null;
  job_detail?: AIJob | null;
  prompt: string;
  negative_prompt?: string;
  generation_type: JobType;
  style: string;
  aspect_ratio: string;
  seed?: number | null;
  input_asset?: string | null;
  input_asset_detail?: BackendAsset | null;
  output_asset?: string | null;
  output_asset_detail?: BackendAsset | null;
  parent_generation?: string | null;
  metadata: Record<string, any>;
  created_at: string;
}

export interface PrintAuditResult {
  is_print_ready: boolean;
  score: number;
  estimated_dpi: number;
  width: number;
  height: number;
  warnings: string[];
  details: Record<string, any>;
}

// Backend Phase 11-15 Interfaces
export interface BackendMockup {
  id: string;
  user?: string | null;
  product: string;
  product_name?: string;
  design?: string | null;
  color_hex: string;
  view_angle: string;
  image_url: string;
  is_high_res: boolean;
  created_at: string;
}

export interface BackendOrderItem {
  id: string;
  product?: string | null;
  product_name: string;
  design?: string | null;
  design_title: string;
  color: string;
  color_hex: string;
  size: string;
  quantity: number;
  unit_price: string | number;
  print_fee: string | number;
  total_price: string | number;
  design_snapshot: Record<string, any>;
}

export interface BackendOrder {
  id: string;
  order_number: string;
  user?: string | null;
  status: 'PENDING' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  subtotal: string | number;
  tax: string | number;
  shipping_fee: string | number;
  total_amount: string | number;
  shipping_address: Record<string, any>;
  billing_address: Record<string, any>;
  items: BackendOrderItem[];
  created_at: string;
  updated_at: string;
}

export interface BackendPayment {
  id: string;
  order: string;
  provider: string;
  transaction_id: string;
  amount: string | number;
  currency: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  idempotency_key?: string | null;
  raw_response: Record<string, any>;
  created_at: string;
}

export interface BackendShippingMethod {
  id: string;
  name: string;
  code: string;
  base_cost: string | number;
  estimated_days_min: number;
  estimated_days_max: number;
  is_active: boolean;
}

export interface BackendShipment {
  id: string;
  order: string;
  order_number?: string;
  shipping_method?: string | null;
  shipping_method_name?: string;
  tracking_number: string;
  carrier: string;
  status: 'PENDING' | 'LABEL_CREATED' | 'SHIPPED' | 'IN_TRANSIT' | 'DELIVERED';
  shipped_at?: string | null;
  delivered_at?: string | null;
  created_at: string;
}

export interface VendorVariantStock {
  colorName: string;
  colorHex: string;
  size: string;
  sku: string;
  stockCount: number;
  lowStockThreshold: number;
  additionalPrice: number;
}

export interface DetailedVendorProduct extends ProductItem {
  sku: string;
  msrp: number;
  available: boolean;
  status: 'ACTIVE' | 'DRAFT' | 'OUT_OF_STOCK';
  stockTotal: number;
  galleryImages: string[];
  printAreaSpecs?: {
    frontWidthCm: number;
    frontHeightCm: number;
    backWidthCm: number;
    backHeightCm: number;
    targetDpi: number;
    supportedTechniques: ('DTG' | 'PUFF_3D' | 'EMBROIDERY' | 'SCREEN_PRINT')[];
  };
  variants: VendorVariantStock[];
  vendorId?: string;
  createdAt?: string;
}

export interface VendorStorefrontProfile {
  brandName: string;
  tagline: string;
  description: string;
  logoUrl: string;
  bannerUrl: string;
  warehousePincodes: string[];
  dispatchSlaHours: number;
  certifications: string[];
  contactEmail: string;
  contactPhone: string;
  bankDetails: {
    accountName: string;
    accountNumber: string;
    bankName: string;
    ifscCode: string;
  };
}

export interface VendorPayoutLedgerItem {
  id: string;
  orderId: string;
  date: string;
  grossAmount: number;
  platformFee: number;
  netPayout: number;
  status: 'SETTLED' | 'PENDING_DELIVERY' | 'PROCESSING';
}

