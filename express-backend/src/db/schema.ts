import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  role: text('role').notNull().default('customer'), // 'customer' | 'vendor' | 'admin'
  firstName: text('first_name').notNull().default(''),
  lastName: text('last_name').notNull().default(''),
  phoneNumber: text('phone_number').notNull().default(''),
  avatar: text('avatar').notNull().default(''),
  bio: text('bio').notNull().default(''),
  businessName: text('business_name').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const addresses = pgTable('addresses', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull().default('Home'),
  fullName: text('full_name').notNull(),
  streetAddress: text('street_address').notNull(),
  apartmentSuite: text('apartment_suite').notNull().default(''),
  city: text('city').notNull(),
  stateProvince: text('state_province').notNull(),
  postalCode: text('postal_code').notNull(),
  country: text('country').notNull().default('United States'),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  ordering: integer('ordering').notNull().default(0),
});

export const products = pgTable('products', {
  id: uuid('id').defaultRandom().primaryKey(),
  productId: text('product_id').notNull().unique(),
  vendorUserId: integer('vendor_user_id').references(() => users.id, { onDelete: 'set null' }),
  categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  basePrice: numeric('base_price', { precision: 10, scale: 2 }).notNull().default('24.99'),
  printPrice: numeric('print_price', { precision: 10, scale: 2 }).notNull().default('5.00'),
  rating: doublePrecision('rating').notNull().default(4.9),
  reviewsCount: integer('reviews_count').notNull().default(0),
  fabricType: text('fabric_type').notNull().default('100% Organic Cotton'),
  gsm: integer('gsm').notNull().default(240),
  fitType: text('fit_type').notNull().default('REGULAR'),
  printArea: text('print_area').notNull().default('14" x 16" (Front/Back)'),
  dpi: integer('dpi').notNull().default(300),
  isCustomizable: boolean('is_customizable').notNull().default(true),
  isAiReady: boolean('is_ai_ready').notNull().default(true),
  available: boolean('available').notNull().default(true),
  status: text('status').notNull().default('ACTIVE'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const productImages = pgTable('product_images', {
  id: uuid('id').defaultRandom().primaryKey(),
  productDbId: uuid('product_db_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  imageUrl: text('image_url').notNull(),
  isPrimary: boolean('is_primary').notNull().default(false),
  altText: text('alt_text').notNull().default(''),
  angle: text('angle').notNull().default('front'),
});

export const productVariants = pgTable('product_variants', {
  id: uuid('id').defaultRandom().primaryKey(),
  productDbId: uuid('product_db_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  colorName: text('color_name').notNull(),
  colorHex: text('color_hex').notNull(),
  size: text('size').notNull(),
  sku: text('sku').notNull().unique(),
  stockCount: integer('stock_count').notNull().default(100),
  additionalPrice: numeric('additional_price', { precision: 10, scale: 2 }).notNull().default('0.00'),
});

export const printableAreas = pgTable('printable_areas', {
  id: uuid('id').defaultRandom().primaryKey(),
  productDbId: uuid('product_db_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  surfaceIdentifier: text('surface_identifier').notNull(),
  width: integer('width').notNull().default(3600),
  height: integer('height').notNull().default(4800),
  safeArea: jsonb('safe_area').$type<{ x: number; y: number; width: number; height: number }>().notNull(),
  bleed: jsonb('bleed').$type<{ top: number; bottom: number; left: number; right: number }>().notNull(),
  maxResolutionDpi: integer('max_resolution_dpi').notNull().default(300),
  pricingConfig: jsonb('pricing_config').$type<{ base_print_fee: number }>().notNull(),
});

export const assets = pgTable('assets', {
  id: uuid('id').defaultRandom().primaryKey(),
  ownerUserId: integer('owner_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  assetType: text('asset_type').notNull().default('CUSTOMER_UPLOAD'),
  originalFilename: text('original_filename').notNull(),
  mimeType: text('mime_type').notNull().default('image/png'),
  fileSize: integer('file_size').notNull().default(0),
  width: integer('width'),
  height: integer('height'),
  dataUrl: text('data_url').notNull(),
  status: text('status').notNull().default('READY'),
  accessScope: text('access_scope').notNull().default('PRIVATE'),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const designs = pgTable('designs', {
  id: uuid('id').defaultRandom().primaryKey(),
  ownerUserId: integer('owner_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  productDbId: uuid('product_db_id').references(() => products.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  status: text('status').notNull().default('DRAFT'),
  activeVersion: integer('active_version').notNull().default(1),
  thumbnailUrl: text('thumbnail_url').notNull().default(''),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const designLayers = pgTable('design_layers', {
  id: uuid('id').defaultRandom().primaryKey(),
  designId: uuid('design_id')
    .references(() => designs.id, { onDelete: 'cascade' })
    .notNull(),
  surfaceIdentifier: text('surface_identifier').notNull().default('front'),
  layerType: text('layer_type').notNull().default('IMAGE'),
  name: text('name').notNull(),
  contentUrl: text('content_url').notNull().default(''),
  x: doublePrecision('x').notNull().default(0.5),
  y: doublePrecision('y').notNull().default(0.5),
  width: doublePrecision('width').notNull().default(0.4),
  height: doublePrecision('height').notNull().default(0.4),
  rotation: doublePrecision('rotation').notNull().default(0),
  scaleX: doublePrecision('scale_x').notNull().default(1),
  scaleY: doublePrecision('scale_y').notNull().default(1),
  opacity: doublePrecision('opacity').notNull().default(1),
  zIndex: integer('z_index').notNull().default(1),
  isVisible: boolean('is_visible').notNull().default(true),
  isLocked: boolean('is_locked').notNull().default(false),
  data: jsonb('data').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const aiGenerations = pgTable('ai_generations', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  prompt: text('prompt').notNull(),
  negativePrompt: text('negative_prompt').notNull().default(''),
  style: text('style').notNull().default('style-cyber'),
  aspectRatio: text('aspect_ratio').notNull().default('1:1'),
  modelIdentifier: text('model_identifier').notNull().default('gemini-helium'),
  outputUrl: text('output_url').notNull().default(''),
  status: text('status').notNull().default('COMPLETED'),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const cartItems = pgTable('cart_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  productDbId: uuid('product_db_id').references(() => products.id, { onDelete: 'set null' }),
  productExternalId: text('product_external_id').notNull(),
  designId: uuid('design_id').references(() => designs.id, { onDelete: 'set null' }),
  productName: text('product_name').notNull(),
  designTitle: text('design_title').notNull().default('Custom Artwork'),
  color: text('color').notNull().default('Black'),
  colorHex: text('color_hex').notNull().default('#111827'),
  size: text('size').notNull().default('M'),
  quantity: integer('quantity').notNull().default(1),
  unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull().default('24.99'),
  printFee: numeric('print_fee', { precision: 10, scale: 2 }).notNull().default('5.00'),
  thumbnailUrl: text('thumbnail_url').notNull().default(''),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  status: text('status').notNull().default('PENDING'), // PENDING | PAID | PROCESSING | SHIPPED | DELIVERED | CANCELLED
  subtotal: numeric('subtotal', { precision: 10, scale: 2 }).notNull().default('0.00'),
  tax: numeric('tax', { precision: 10, scale: 2 }).notNull().default('0.00'),
  shippingFee: numeric('shipping_fee', { precision: 10, scale: 2 }).notNull().default('0.00'),
  totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  shippingAddress: jsonb('shipping_address').$type<Record<string, unknown>>().notNull().default({}),
  billingAddress: jsonb('billing_address').$type<Record<string, unknown>>().notNull().default({}),
  carrierName: text('carrier_name').notNull().default(''),
  trackingNumber: text('tracking_number').notNull().default(''),
  paymentStatus: text('payment_status').notNull().default('PENDING'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderId: uuid('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  productDbId: uuid('product_db_id').references(() => products.id, { onDelete: 'set null' }),
  productName: text('product_name').notNull(),
  designTitle: text('design_title').notNull().default('Custom Artwork'),
  color: text('color').notNull().default('Black'),
  colorHex: text('color_hex').notNull().default('#111827'),
  size: text('size').notNull().default('M'),
  quantity: integer('quantity').notNull().default(1),
  unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull().default('24.99'),
  printFee: numeric('print_fee', { precision: 10, scale: 2 }).notNull().default('5.00'),
  totalPrice: numeric('total_price', { precision: 10, scale: 2 }).notNull().default('29.99'),
  thumbnailUrl: text('thumbnail_url').notNull().default(''),
  designSnapshot: jsonb('design_snapshot').$type<Record<string, unknown>>().notNull().default({}),
});

export const productionJobs = pgTable('production_jobs', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderId: uuid('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  orderNumber: text('order_number').notNull(),
  title: text('title').notNull(),
  productName: text('product_name').notNull(),
  customerName: text('customer_name').notNull(),
  shippingMethod: text('shipping_method').notNull().default('Express'),
  variant: text('variant').notNull().default('Black / M'),
  units: integer('units').notNull().default(1),
  status: text('status').notNull().default('new'), // new | verified | batched | printing | qa_cure | pack_dispatch
  stageLabel: text('stage_label').notNull().default('Queued for RIP Preflight'),
  platenSize: text('platen_size').notNull().default('14" x 16" Standard'),
  assignedEngine: text('assigned_engine').notNull().default('DTG-ALPHA-01'),
  dpi: integer('dpi').notNull().default(300),
  printDimensions: text('print_dimensions').notNull().default('12" x 16"'),
  progressPercent: integer('progress_percent').notNull().default(0),
  isPriority: boolean('is_priority').notNull().default(false),
  thumbnailUrl: text('thumbnail_url').notNull().default(''),
  trackingNumber: text('tracking_number').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderId: uuid('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  provider: text('provider').notNull().default('mock'),
  transactionId: text('transaction_id').notNull(),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').notNull().default('USD'),
  status: text('status').notNull().default('PENDING'),
  idempotencyKey: text('idempotency_key'),
  rawResponse: jsonb('raw_response').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const shipments = pgTable('shipments', {
  id: uuid('id').defaultRandom().primaryKey(),
  orderId: uuid('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  carrier: text('carrier').notNull().default('Vairo Express'),
  methodCode: text('method_code').notNull().default('standard'),
  trackingNumber: text('tracking_number').notNull(),
  status: text('status').notNull().default('LABEL_CREATED'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const shippingMethods = pgTable('shipping_methods', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  baseCost: numeric('base_cost', { precision: 10, scale: 2 }).notNull(),
  estimatedDaysMin: integer('estimated_days_min').notNull(),
  estimatedDaysMax: integer('estimated_days_max').notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

export const vendorStorefronts = pgTable('vendor_storefronts', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  brandName: text('brand_name').notNull().default(''),
  tagline: text('tagline').notNull().default(''),
  description: text('description').notNull().default(''),
  logoUrl: text('logo_url').notNull().default(''),
  bannerUrl: text('banner_url').notNull().default(''),
  warehousePincodes: jsonb('warehouse_pincodes').$type<string[]>().notNull().default([]),
  dispatchSlaHours: integer('dispatch_sla_hours').notNull().default(24),
  certifications: jsonb('certifications').$type<string[]>().notNull().default([]),
  contactEmail: text('contact_email').notNull().default(''),
  contactPhone: text('contact_phone').notNull().default(''),
  bankDetails: jsonb('bank_details')
    .$type<{ accountName: string; accountNumber: string; bankName: string; ifscCode: string }>()
    .notNull()
    .default({ accountName: '', accountNumber: '', bankName: '', ifscCode: '' }),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const vendorPayouts = pgTable('vendor_payouts', {
  id: uuid('id').defaultRandom().primaryKey(),
  vendorUserId: integer('vendor_user_id').references(() => users.id, { onDelete: 'set null' }),
  orderId: uuid('order_id').references(() => orders.id, { onDelete: 'set null' }),
  orderNumber: text('order_number').notNull(),
  grossAmount: numeric('gross_amount', { precision: 10, scale: 2 }).notNull(),
  platformFee: numeric('platform_fee', { precision: 10, scale: 2 }).notNull(),
  netPayout: numeric('net_payout', { precision: 10, scale: 2 }).notNull(),
  status: text('status').notNull().default('PENDING_DELIVERY'), // SETTLED | PENDING_DELIVERY | PROCESSING
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
