import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { and, desc, eq, inArray, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  addresses,
  aiGenerations,
  assets,
  cartItems,
  categories,
  designLayers,
  designs,
  notifications,
  orderItems,
  orders,
  payments,
  printableAreas,
  productImages,
  productVariants,
  productionJobs,
  products,
  shipments,
  shippingMethods,
  users,
  vendorPayouts,
  vendorStorefronts,
} from './src/db/schema.ts';
import { updateDbUserProfile, type DbUser } from './src/db/users.ts';
import { requireAuth, requireVendor, type AuthRequest } from './src/middleware/auth.ts';
import { ai, isGeminiConfigured } from './src/lib/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '10mb' }));

// Helper: validate safe image/media URLs (block javascript:, vbscript:, non-image data URIs)
function isSafeUrl(raw?: string | null): boolean {
  if (!raw) return true;
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatDbUser(u: DbUser) {
  return {
    id: String(u.id),
    uid: u.uid,
    email: u.email,
    role: u.role === 'vendor' || u.role === 'admin' ? u.role : 'customer',
    first_name: u.firstName,
    last_name: u.lastName,
    profile: {
      phone_number: u.phoneNumber,
      avatar: u.avatar,
      bio: u.bio,
      business_name: u.businessName,
    },
  };
}

function isUuid(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function safeErrorMessage(error: unknown, fallback: string): string {
  console.error(fallback, error);
  return fallback;
}

// Helper: load full product DTOs with category, images, variants, printableAreas
async function loadProductsWithRelations(filter?: { categorySlug?: string; search?: string }) {
  const allCategories = await db.select().from(categories).orderBy(categories.ordering);
  const categoryById = new Map(allCategories.map((c) => [c.id, c]));

  const conditions = [eq(products.available, true)];
  if (filter?.categorySlug) {
    const cat = allCategories.find((c) => c.slug.toLowerCase() === filter.categorySlug!.toLowerCase());
    if (!cat) return [];
    conditions.push(eq(products.categoryId, cat.id));
  }
  if (filter?.search && filter.search.trim()) {
    const q = `%${filter.search.trim()}%`;
    conditions.push(or(ilike(products.name, q), ilike(products.description, q))!);
  }

  const prodRows = await db
    .select()
    .from(products)
    .where(and(...conditions))
    .orderBy(desc(products.createdAt));

  if (prodRows.length === 0) return [];
  const dbIds = prodRows.map((p) => p.id);

  const [imgRows, varRows, areaRows] = await Promise.all([
    db.select().from(productImages).where(inArray(productImages.productDbId, dbIds)),
    db.select().from(productVariants).where(inArray(productVariants.productDbId, dbIds)),
    db.select().from(printableAreas).where(inArray(printableAreas.productDbId, dbIds)),
  ]);

  const imagesByProd = new Map<string, typeof imgRows>();
  for (const img of imgRows) {
    const arr = imagesByProd.get(img.productDbId) ?? [];
    arr.push(img);
    imagesByProd.set(img.productDbId, arr);
  }

  const variantsByProd = new Map<string, typeof varRows>();
  for (const v of varRows) {
    const arr = variantsByProd.get(v.productDbId) ?? [];
    arr.push(v);
    variantsByProd.set(v.productDbId, arr);
  }

  const areasByProd = new Map<string, typeof areaRows>();
  for (const a of areaRows) {
    const arr = areasByProd.get(a.productDbId) ?? [];
    arr.push(a);
    areasByProd.set(a.productDbId, arr);
  }

  return prodRows.map((p) => {
    const cat = p.categoryId ? categoryById.get(p.categoryId) : undefined;
    const imgs = imagesByProd.get(p.id) ?? [];
    const vars = variantsByProd.get(p.id) ?? [];
    const areas = areasByProd.get(p.id) ?? [];
    return {
      id: p.id,
      product_id: p.productId,
      name: p.name,
      slug: p.slug,
      description: p.description,
      category: cat ? { id: cat.id, name: cat.name, slug: cat.slug } : { id: '', name: 'Apparel', slug: 'apparel' },
      base_price: p.basePrice,
      print_price: p.printPrice,
      rating: p.rating,
      reviews_count: p.reviewsCount,
      fabric_type: p.fabricType,
      gsm: p.gsm,
      fit_type: p.fitType,
      print_area: p.printArea,
      dpi: p.dpi,
      is_customizable: p.isCustomizable,
      is_ai_ready: p.isAiReady,
      available: p.available,
      status: p.status,
      vendor_user_id: p.vendorUserId,
      images: imgs.map((i) => ({
        id: i.id,
        image_url: i.imageUrl,
        is_primary: i.isPrimary,
        alt_text: i.altText,
        angle: i.angle,
      })),
      variants: vars.map((v) => ({
        id: v.id,
        color_name: v.colorName,
        color_hex: v.colorHex,
        size: v.size,
        sku: v.sku,
        stock_count: v.stockCount,
        additional_price: v.additionalPrice,
      })),
      printable_areas: areas.map((a) => ({
        id: a.id,
        name: a.name,
        surface_identifier: a.surfaceIdentifier,
        width: a.width,
        height: a.height,
        safe_area: a.safeArea,
        bleed: a.bleed,
        max_resolution_dpi: a.maxResolutionDpi,
        pricing_config: a.pricingConfig,
      })),
    };
  });
}

async function loadCartDto(userId: number) {
  const rows = await db
    .select()
    .from(cartItems)
    .where(eq(cartItems.userId, userId))
    .orderBy(desc(cartItems.createdAt));

  const subtotal = rows.reduce(
    (sum, item) => sum + (Number(item.unitPrice) + Number(item.printFee)) * item.quantity,
    0
  );

  return {
    items: rows.map((r) => ({
      id: r.id,
      product: r.productExternalId,
      product_name: r.productName,
      design_title: r.designTitle,
      color: r.color,
      color_hex: r.colorHex,
      size: r.size,
      quantity: r.quantity,
      unit_price: r.unitPrice,
      customization_price: r.printFee,
      print_fee: r.printFee,
      thumbnail_url: r.thumbnailUrl,
      metadata: r.metadata,
    })),
    subtotal: Number(subtotal.toFixed(2)),
    item_count: rows.reduce((sum, item) => sum + item.quantity, 0),
  };
}

// ==========================================
// Health Endpoints
// ==========================================
app.get('/api/v1/health/', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'vairo-api' });
});

app.get('/api/v1/health/ready/', async (_req: Request, res: Response) => {
  try {
    await db.execute(sql`SELECT 1`);
    res.json({ status: 'ready', database: true, service: 'vairo-api' });
  } catch (error) {
    console.error('Readiness check failed:', error);
    res.status(503).json({ status: 'unhealthy', database: false, service: 'vairo-api' });
  }
});

// ==========================================
// Auth & Users Endpoints
// ==========================================
app.get('/api/v1/auth/me/', requireAuth, (req: AuthRequest, res: Response) => {
  res.json(formatDbUser(req.dbUser!));
});

const syncAuthSchema = z.object({
  role: z.enum(['customer', 'vendor']).optional(),
  first_name: z.string().max(120).optional(),
  last_name: z.string().max(120).optional(),
  business_name: z.string().max(200).optional(),
});

app.post('/api/v1/auth/sync/', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = syncAuthSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ detail: 'Invalid auth sync payload' });
    return;
  }
  try {
    const dbUser = req.dbUser!;
    const patch: Parameters<typeof updateDbUserProfile>[1] = {};
    if (parsed.data.role && dbUser.role !== 'admin') {
      patch.role = parsed.data.role;
    }
    if (parsed.data.first_name !== undefined && !dbUser.firstName) {
      patch.firstName = parsed.data.first_name.trim();
    }
    if (parsed.data.last_name !== undefined && !dbUser.lastName) {
      patch.lastName = parsed.data.last_name.trim();
    }
    if (parsed.data.business_name !== undefined && parsed.data.business_name.trim()) {
      patch.businessName = parsed.data.business_name.trim();
    }
    const updated =
      Object.keys(patch).length > 0 ? await updateDbUserProfile(dbUser.uid, patch) : dbUser;
    res.json({ user: formatDbUser(updated ?? dbUser) });
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to sync user account.') });
  }
});

app.post('/api/v1/auth/logout/', (_req: Request, res: Response) => {
  res.json({ message: 'Logged out' });
});

const profileUpdateSchema = z.object({
  first_name: z.string().max(120).optional(),
  last_name: z.string().max(120).optional(),
  phone_number: z.string().max(40).optional(),
  avatar: z.string().max(2_000_000).optional(),
  bio: z.string().max(1000).optional(),
  business_name: z.string().max(200).optional(),
});

app.get('/api/v1/users/profile/', requireAuth, (req: AuthRequest, res: Response) => {
  res.json(formatDbUser(req.dbUser!));
});

app.patch('/api/v1/users/profile/', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ detail: 'Invalid profile fields.' });
    return;
  }
  if (parsed.data.avatar !== undefined && !isSafeUrl(parsed.data.avatar)) {
    res.status(400).json({ detail: 'Invalid avatar URL.' });
    return;
  }
  try {
    const updated = await updateDbUserProfile(req.dbUser!.uid, {
      firstName: parsed.data.first_name,
      lastName: parsed.data.last_name,
      phoneNumber: parsed.data.phone_number,
      avatar: parsed.data.avatar,
      bio: parsed.data.bio,
      businessName: parsed.data.business_name,
    });
    res.json(formatDbUser(updated ?? req.dbUser!));
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to update profile.') });
  }
});

const addressSchema = z.object({
  title: z.string().min(1).max(80),
  full_name: z.string().min(1).max(160),
  street_address: z.string().min(1).max(240),
  apartment_suite: z.string().max(120).optional().default(''),
  city: z.string().min(1).max(120),
  state_province: z.string().min(1).max(120),
  postal_code: z.string().min(1).max(32),
  country: z.string().min(1).max(120).default('United States'),
  is_default: z.boolean().optional().default(false),
});

function formatAddress(a: typeof addresses.$inferSelect) {
  return {
    id: a.id,
    title: a.title,
    full_name: a.fullName,
    street_address: a.streetAddress,
    apartment_suite: a.apartmentSuite,
    city: a.city,
    state_province: a.stateProvince,
    postal_code: a.postalCode,
    country: a.country,
    is_default: a.isDefault,
  };
}

app.get('/api/v1/users/addresses/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, req.dbUser!.id))
      .orderBy(desc(addresses.isDefault), desc(addresses.createdAt));
    res.json(rows.map(formatAddress));
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to load addresses.') });
  }
});

app.post('/api/v1/users/addresses/', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ detail: 'Invalid address fields.' });
    return;
  }
  try {
    const userId = req.dbUser!.id;
    if (parsed.data.is_default) {
      await db.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
    }
    const [created] = await db
      .insert(addresses)
      .values({
        userId,
        title: parsed.data.title,
        fullName: parsed.data.full_name,
        streetAddress: parsed.data.street_address,
        apartmentSuite: parsed.data.apartment_suite,
        city: parsed.data.city,
        stateProvince: parsed.data.state_province,
        postalCode: parsed.data.postal_code,
        country: parsed.data.country,
        isDefault: parsed.data.is_default,
      })
      .returning();
    res.status(201).json(formatAddress(created));
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to create address.') });
  }
});

app.put('/api/v1/users/addresses/:id/', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  if (!isUuid(id)) {
    res.status(400).json({ detail: 'Invalid address ID.' });
    return;
  }
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ detail: 'Invalid address fields.' });
    return;
  }
  try {
    const userId = req.dbUser!.id;
    if (parsed.data.is_default) {
      await db.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, userId));
    }
    const [updated] = await db
      .update(addresses)
      .set({
        title: parsed.data.title,
        fullName: parsed.data.full_name,
        streetAddress: parsed.data.street_address,
        apartmentSuite: parsed.data.apartment_suite,
        city: parsed.data.city,
        stateProvince: parsed.data.state_province,
        postalCode: parsed.data.postal_code,
        country: parsed.data.country,
        isDefault: parsed.data.is_default,
      })
      .where(and(eq(addresses.id, id), eq(addresses.userId, userId)))
      .returning();
    if (!updated) {
      res.status(404).json({ detail: 'Address not found.' });
      return;
    }
    res.json(formatAddress(updated));
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to update address.') });
  }
});

app.delete('/api/v1/users/addresses/:id/', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  if (!isUuid(id)) {
    res.status(400).json({ detail: 'Invalid address ID.' });
    return;
  }
  try {
    const deleted = await db
      .delete(addresses)
      .where(and(eq(addresses.id, id), eq(addresses.userId, req.dbUser!.id)))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ detail: 'Address not found.' });
      return;
    }
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to delete address.') });
  }
});

// ==========================================
// Catalog Endpoints
// ==========================================
app.get('/api/v1/categories/', async (_req: Request, res: Response) => {
  try {
    const rows = await db.select().from(categories).orderBy(categories.ordering);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to fetch categories.') });
  }
});

app.get('/api/v1/products/', async (req: Request, res: Response) => {
  try {
    const categorySlug = typeof req.query.category === 'string' ? req.query.category : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const list = await loadProductsWithRelations({ categorySlug, search });
    res.json(list);
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to fetch products.') });
  }
});

app.get('/api/v1/products/:id/', async (req: Request, res: Response) => {
  try {
    const rawId = String(req.params.id);
    const list = await loadProductsWithRelations();
    const match = list.find((p) => p.id === rawId || p.product_id === rawId || p.slug === rawId);
    if (!match) {
      res.status(404).json({ detail: 'Product not found.' });
      return;
    }
    res.json(match);
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to fetch product.') });
  }
});

const createProductSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional().default(''),
  category: z.string().max(80).optional().default('apparel'),
  base_price: z.coerce.number().min(0).max(100000),
  print_price: z.coerce.number().min(0).max(10000).optional().default(5),
  fabric_type: z.string().max(120).optional().default('100% Organic Cotton'),
  gsm: z.coerce.number().int().min(0).max(2000).optional().default(240),
  fit_type: z.enum(['OVERSIZED', 'REGULAR', 'SLIM']).optional().default('REGULAR'),
  image_url: z.string().max(5_000_000).optional().default(''),
  images: z
    .array(
      z.object({
        angle: z.string().max(40),
        data_url: z.string().max(5_000_000),
      })
    )
    .optional(),
});

app.post('/api/v1/products/', requireAuth, requireVendor, async (req: AuthRequest, res: Response) => {
  const parsed = createProductSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ detail: 'Invalid product data.' });
    return;
  }
  if (!isSafeUrl(parsed.data.image_url)) {
    res.status(400).json({ detail: 'Invalid image URL.' });
    return;
  }
  if (parsed.data.images?.some((i) => !isSafeUrl(i.data_url))) {
    res.status(400).json({ detail: 'Invalid product image data.' });
    return;
  }

  try {
    const catSlug = slugify(parsed.data.category || 'apparel') || 'apparel';
    const [cat] = await db.select().from(categories).where(eq(categories.slug, catSlug)).limit(1);
    const suffix = crypto.randomBytes(3).toString('hex');
    const productId = `prod-${slugify(parsed.data.name).slice(0, 20) || 'item'}-${suffix}`;
    const slug = `${slugify(parsed.data.name) || 'product'}-${suffix}`;

    const [created] = await db
      .insert(products)
      .values({
        productId,
        vendorUserId: req.dbUser!.id,
        categoryId: cat?.id ?? null,
        name: parsed.data.name.trim(),
        slug,
        description: parsed.data.description.trim(),
        basePrice: parsed.data.base_price.toFixed(2),
        printPrice: parsed.data.print_price.toFixed(2),
        fabricType: parsed.data.fabric_type,
        gsm: parsed.data.gsm,
        fitType: parsed.data.fit_type,
        isCustomizable: true,
        isAiReady: true,
        available: true,
        status: 'ACTIVE',
      })
      .returning();

    const imgs = parsed.data.images?.length
      ? parsed.data.images
      : parsed.data.image_url
        ? [{ angle: 'front', data_url: parsed.data.image_url }]
        : [];

    for (let idx = 0; idx < imgs.length; idx++) {
      await db.insert(productImages).values({
        productDbId: created.id,
        imageUrl: imgs[idx].data_url,
        isPrimary: idx === 0,
        altText: created.name,
        angle: imgs[idx].angle,
      });
    }

    await db.insert(productVariants).values([
      {
        productDbId: created.id,
        colorName: 'Pitch Black',
        colorHex: '#111827',
        size: 'M',
        sku: `${productId.toUpperCase()}-BLK-M`,
        stockCount: 100,
      },
      {
        productDbId: created.id,
        colorName: 'Raw Off-White',
        colorHex: '#F8FAFC',
        size: 'L',
        sku: `${productId.toUpperCase()}-WHT-L`,
        stockCount: 100,
      },
    ]);

    await db.insert(printableAreas).values({
      productDbId: created.id,
      name: 'Front',
      surfaceIdentifier: 'front',
      width: 3600,
      height: 4800,
      safeArea: { x: 300, y: 400, width: 3000, height: 4000 },
      bleed: { top: 5, bottom: 5, left: 5, right: 5 },
      maxResolutionDpi: 300,
      pricingConfig: { base_print_fee: parsed.data.print_price },
    });

    const list = await loadProductsWithRelations();
    const dto = list.find((p) => p.id === created.id);
    res.status(201).json(dto);
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to create product.') });
  }
});

app.delete('/api/v1/products/:id/', requireAuth, requireVendor, async (req: AuthRequest, res: Response) => {
  const rawId = String(req.params.id);
  try {
    const match = isUuid(rawId)
      ? await db.select().from(products).where(eq(products.id, rawId)).limit(1)
      : await db.select().from(products).where(eq(products.productId, rawId)).limit(1);

    if (!match[0]) {
      res.status(404).json({ detail: 'Product not found.' });
      return;
    }
    // Ownership guard: vendor can delete their own products (or admin any)
    if (
      req.dbUser!.role !== 'admin' &&
      match[0].vendorUserId !== null &&
      match[0].vendorUserId !== req.dbUser!.id
    ) {
      res.status(403).json({ detail: 'You do not have permission to delete this product.' });
      return;
    }
    await db.delete(products).where(eq(products.id, match[0].id));
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to delete product.') });
  }
});

app.get('/api/v1/printable-areas/', async (_req: Request, res: Response) => {
  try {
    const rows = await db.select().from(printableAreas);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to fetch printable areas.') });
  }
});

// ==========================================
// Assets Endpoints
// ==========================================
const uploadAssetSchema = z.object({
  original_filename: z.string().min(1).max(200),
  asset_type: z.string().max(40).optional().default('CUSTOMER_UPLOAD'),
  mime_type: z.string().max(80).optional().default('image/png'),
  file_size: z.coerce.number().int().min(0).max(10_000_000).optional().default(0),
  data_url: z.string().max(6_000_000),
  width: z.coerce.number().int().optional(),
  height: z.coerce.number().int().optional(),
});

app.get('/api/v1/assets/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(assets)
      .where(eq(assets.ownerUserId, req.dbUser!.id))
      .orderBy(desc(assets.createdAt));
    res.json(
      rows.map((a) => ({
        id: a.id,
        asset_type: a.assetType,
        original_filename: a.originalFilename,
        mime_type: a.mimeType,
        file_size: a.fileSize,
        width: a.width,
        height: a.height,
        status: a.status,
        access_scope: a.accessScope,
        metadata: a.metadata,
        download_url: a.dataUrl,
        created_at: a.createdAt,
      }))
    );
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to load assets.') });
  }
});

app.post('/api/v1/assets/direct-upload/', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = uploadAssetSchema.safeParse(req.body);
  if (!parsed.success || !isSafeUrl(parsed.data.data_url)) {
    res.status(400).json({ detail: 'Invalid asset payload.' });
    return;
  }
  try {
    const [created] = await db
      .insert(assets)
      .values({
        ownerUserId: req.dbUser!.id,
        assetType: parsed.data.asset_type,
        originalFilename: parsed.data.original_filename,
        mimeType: parsed.data.mime_type,
        fileSize: parsed.data.file_size,
        width: parsed.data.width ?? null,
        height: parsed.data.height ?? null,
        dataUrl: parsed.data.data_url,
        status: 'READY',
        accessScope: 'PRIVATE',
      })
      .returning();
    res.status(201).json({
      id: created.id,
      asset_type: created.assetType,
      original_filename: created.originalFilename,
      mime_type: created.mimeType,
      file_size: created.fileSize,
      width: created.width,
      height: created.height,
      status: created.status,
      download_url: created.dataUrl,
      created_at: created.createdAt,
    });
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to upload asset.') });
  }
});

app.delete('/api/v1/assets/:id/', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  if (!isUuid(id)) {
    res.status(400).json({ detail: 'Invalid asset ID.' });
    return;
  }
  try {
    await db.delete(assets).where(and(eq(assets.id, id), eq(assets.ownerUserId, req.dbUser!.id)));
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to delete asset.') });
  }
});

// ==========================================
// Designs Endpoints
// ==========================================
const createDesignSchema = z.object({
  name: z.string().min(1).max(200),
  product_id: z.string().max(120).optional(),
  thumbnail_url: z.string().max(5_000_000).optional().default(''),
  metadata: z.record(z.string(), z.unknown()).optional().default({}),
  layers: z
    .array(
      z.object({
        name: z.string().max(160),
        layer_type: z.enum(['IMAGE', 'TEXT', 'SVG', 'SHAPE', 'AI_ARTWORK']).optional().default('IMAGE'),
        content_url: z.string().max(5_000_000).optional().default(''),
        surface_identifier: z.string().max(40).optional().default('front'),
        x: z.number().optional().default(0.5),
        y: z.number().optional().default(0.5),
        width: z.number().optional().default(0.4),
        height: z.number().optional().default(0.4),
        rotation: z.number().optional().default(0),
        scale_x: z.number().optional().default(1),
        scale_y: z.number().optional().default(1),
        opacity: z.number().optional().default(1),
        z_index: z.number().int().optional().default(1),
        data: z.record(z.string(), z.unknown()).optional().default({}),
      })
    )
    .optional(),
});

app.get('/api/v1/designs/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(designs)
      .where(eq(designs.ownerUserId, req.dbUser!.id))
      .orderBy(desc(designs.updatedAt));
    res.json(
      rows.map((d) => ({
        id: d.id,
        name: d.name,
        status: d.status,
        active_version: d.activeVersion,
        thumbnail_url: d.thumbnailUrl,
        product: d.productDbId,
        metadata: d.metadata,
        created_at: d.createdAt,
        updated_at: d.updatedAt,
      }))
    );
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to fetch designs.') });
  }
});

app.post('/api/v1/designs/', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = createDesignSchema.safeParse(req.body);
  if (!parsed.success || !isSafeUrl(parsed.data.thumbnail_url)) {
    res.status(400).json({ detail: 'Invalid design payload.' });
    return;
  }
  try {
    let productDbId: string | null = null;
    if (parsed.data.product_id) {
      const pMatch = isUuid(parsed.data.product_id)
        ? await db.select().from(products).where(eq(products.id, parsed.data.product_id)).limit(1)
        : await db.select().from(products).where(eq(products.productId, parsed.data.product_id)).limit(1);
      productDbId = pMatch[0]?.id ?? null;
    }

    const [created] = await db
      .insert(designs)
      .values({
        ownerUserId: req.dbUser!.id,
        productDbId,
        name: parsed.data.name.trim(),
        thumbnailUrl: parsed.data.thumbnail_url,
        metadata: parsed.data.metadata,
      })
      .returning();

    if (parsed.data.layers?.length) {
      for (const layer of parsed.data.layers) {
        if (!isSafeUrl(layer.content_url)) continue;
        await db.insert(designLayers).values({
          designId: created.id,
          surfaceIdentifier: layer.surface_identifier,
          layerType: layer.layer_type,
          name: layer.name,
          contentUrl: layer.content_url,
          x: layer.x,
          y: layer.y,
          width: layer.width,
          height: layer.height,
          rotation: layer.rotation,
          scaleX: layer.scale_x,
          scaleY: layer.scale_y,
          opacity: layer.opacity,
          zIndex: layer.z_index,
          data: layer.data,
        });
      }
    }

    res.status(201).json({
      id: created.id,
      name: created.name,
      status: created.status,
      active_version: created.activeVersion,
      thumbnail_url: created.thumbnailUrl,
      product: created.productDbId,
      metadata: created.metadata,
      created_at: created.createdAt,
      updated_at: created.updatedAt,
    });
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to save design.') });
  }
});

app.delete('/api/v1/designs/:id/', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  if (!isUuid(id)) {
    res.status(400).json({ detail: 'Invalid design ID.' });
    return;
  }
  try {
    const deleted = await db
      .delete(designs)
      .where(and(eq(designs.id, id), eq(designs.ownerUserId, req.dbUser!.id)))
      .returning();
    if (deleted.length === 0) {
      res.status(404).json({ detail: 'Design not found.' });
      return;
    }
    res.status(204).end();
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to delete design.') });
  }
});

// ==========================================
// AI Endpoints (Server-Side Gemini API)
// ==========================================
app.get('/api/v1/ai/models/', (_req: Request, res: Response) => {
  res.json([
    {
      id: 'gemini-helium',
      provider: 'GEMINI',
      model_identifier: 'gemini-helium',
      display_name: 'Gemini Helium (Prompt Architect)',
      capabilities: ['PROMPT_ENHANCE', 'DESIGN_BRIEF'],
      is_active: isGeminiConfigured(),
      config_metadata: {},
    },
  ]);
});

const enhancePromptSchema = z.object({
  prompt: z.string().min(3).max(2000),
  style: z.string().max(100).optional().default('Cyberpunk Neon'),
});

app.post('/api/v1/ai/enhance-prompt/', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = enhancePromptSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ detail: 'Please provide a prompt between 3 and 2000 characters.' });
    return;
  }
  if (!isGeminiConfigured()) {
    res.status(503).json({
      detail: 'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a print-on-demand apparel art director. Enhance the user prompt for crisp DTG garment printing with clean isolated backgrounds, strong contrast, and print-safe color palettes. Return JSON matching the schema.',
      input: `Style: ${parsed.data.style}\nUser Prompt: ${parsed.data.prompt}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            enhancedPrompt: { type: 'string' },
            negativePrompt: { type: 'string' },
            recommendedStyleNotes: { type: 'string' },
          },
          required: ['enhancedPrompt', 'negativePrompt', 'recommendedStyleNotes'],
        },
      },
    });
    const text = interaction.output_text?.trim() || '{}';
    const result = JSON.parse(text);
    res.json(result);
  } catch (error) {
    console.error('Gemini prompt enhancement failed:', error);
    res.status(502).json({ detail: 'AI prompt enhancement failed. Please check your API key and try again.' });
  }
});

app.get('/api/v1/ai/generations/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(aiGenerations)
      .where(eq(aiGenerations.userId, req.dbUser!.id))
      .orderBy(desc(aiGenerations.createdAt))
      .limit(50);
    res.json(
      rows.map((g) => ({
        id: g.id,
        prompt: g.prompt,
        negative_prompt: g.negativePrompt,
        style: g.style,
        aspect_ratio: g.aspectRatio,
        status: g.status,
        output_asset_detail: g.outputUrl ? { download_url: g.outputUrl } : null,
        metadata: g.metadata,
        created_at: g.createdAt,
      }))
    );
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to fetch AI generations.') });
  }
});

const createGenerationSchema = z.object({
  prompt: z.string().min(3).max(2000),
  negative_prompt: z.string().max(1000).optional().default(''),
  style: z.string().max(100).optional().default('style-cyber'),
  aspect_ratio: z.string().max(20).optional().default('1:1'),
});

app.post('/api/v1/ai/generations/', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = createGenerationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ detail: 'Invalid generation request.' });
    return;
  }
  try {
    let enhancedPrompt = parsed.data.prompt;
    let printNotes = '';

    if (isGeminiConfigured()) {
      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          system_instruction:
            'Rewrite the user idea as a single concise, production-ready apparel artwork prompt (max 2 sentences).',
          input: `Style: ${parsed.data.style}\nConcept: ${parsed.data.prompt}`,
          store: false,
        });
        if (interaction.output_text?.trim()) {
          enhancedPrompt = interaction.output_text.trim();
          printNotes = 'Prompt optimized with Gemini Helium for DTG printing.';
        }
      } catch (aiErr) {
        console.warn('Gemini prompt polish skipped:', aiErr);
      }
    }

    const [created] = await db
      .insert(aiGenerations)
      .values({
        userId: req.dbUser!.id,
        prompt: enhancedPrompt,
        negativePrompt: parsed.data.negative_prompt,
        style: parsed.data.style,
        aspectRatio: parsed.data.aspect_ratio,
        modelIdentifier: 'gemini-helium',
        status: 'QUEUED',
        metadata: {
          originalPrompt: parsed.data.prompt,
          printNotes,
          note: 'Saved to PostgreSQL. Select a paid image model key to enable direct raster image rendering.',
        },
      })
      .returning();

    res.status(201).json({
      id: created.id,
      prompt: created.prompt,
      negative_prompt: created.negativePrompt,
      style: created.style,
      aspect_ratio: created.aspectRatio,
      status: created.status,
      metadata: created.metadata,
      created_at: created.createdAt,
    });
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to save AI generation job.') });
  }
});

// ==========================================
// Cart Endpoints
// ==========================================
app.get('/api/v1/cart/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    res.json(await loadCartDto(req.dbUser!.id));
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to fetch cart.') });
  }
});

const addCartItemSchema = z.object({
  product_id: z.string().min(1).max(120),
  quantity: z.coerce.number().int().min(1).max(500).optional().default(1),
  options: z
    .object({
      color: z.string().max(80).optional(),
      colorHex: z.string().max(20).optional(),
      size: z.string().max(20).optional(),
      designTitle: z.string().max(200).optional(),
      thumbnailUrl: z.string().max(5_000_000).optional(),
    })
    .optional(),
});

app.post('/api/v1/cart/items/', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = addCartItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ detail: 'Invalid cart item payload.' });
    return;
  }
  const thumb = parsed.data.options?.thumbnailUrl ?? '';
  if (!isSafeUrl(thumb)) {
    res.status(400).json({ detail: 'Invalid thumbnail URL.' });
    return;
  }

  try {
    const userId = req.dbUser!.id;
    const rawPid = parsed.data.product_id;
    const prodMatch = isUuid(rawPid)
      ? await db.select().from(products).where(eq(products.id, rawPid)).limit(1)
      : await db.select().from(products).where(eq(products.productId, rawPid)).limit(1);

    const product = prodMatch[0];
    const color = parsed.data.options?.color || 'Pitch Black';
    const colorHex = parsed.data.options?.colorHex || '#111827';
    const size = parsed.data.options?.size || 'M';
    const designTitle = parsed.data.options?.designTitle || 'Custom Artwork';

    await db.insert(cartItems).values({
      userId,
      productDbId: product?.id ?? null,
      productExternalId: product?.productId ?? rawPid,
      productName: product?.name ?? 'Standard Customizable Tee',
      designTitle,
      color,
      colorHex,
      size,
      quantity: parsed.data.quantity,
      unitPrice: product ? product.basePrice : '24.99',
      printFee: product ? product.printPrice : '5.00',
      thumbnailUrl: thumb,
      metadata: { platenSize: product?.printArea ?? 'Standard' },
    });

    res.status(201).json(await loadCartDto(userId));
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to add item to cart.') });
  }
});

app.patch('/api/v1/cart/items/:id/', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  const qty = Number(req.body?.quantity);
  if (!isUuid(id) || !Number.isInteger(qty) || qty < 1 || qty > 500) {
    res.status(400).json({ detail: 'Invalid quantity update.' });
    return;
  }
  try {
    await db
      .update(cartItems)
      .set({ quantity: qty })
      .where(and(eq(cartItems.id, id), eq(cartItems.userId, req.dbUser!.id)));
    res.json(await loadCartDto(req.dbUser!.id));
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to update cart item.') });
  }
});

app.delete('/api/v1/cart/items/:id/', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  if (!isUuid(id)) {
    res.status(400).json({ detail: 'Invalid cart item ID.' });
    return;
  }
  try {
    await db
      .delete(cartItems)
      .where(and(eq(cartItems.id, id), eq(cartItems.userId, req.dbUser!.id)));
    res.json(await loadCartDto(req.dbUser!.id));
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to remove cart item.') });
  }
});

app.delete('/api/v1/cart/clear/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await db.delete(cartItems).where(eq(cartItems.userId, req.dbUser!.id));
    res.json(await loadCartDto(req.dbUser!.id));
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to clear cart.') });
  }
});

// ==========================================
// Orders, Production Jobs, Payments & Shipping
// ==========================================
const checkoutSchema = z.object({
  shipping_address: z.record(z.string(), z.unknown()),
  billing_address: z.record(z.string(), z.unknown()).optional(),
  shipping_method_code: z.string().max(32).optional(),
  shipping_fee: z.coerce.number().min(0).max(500).optional(),
});

app.post('/api/v1/orders/checkout/', requireAuth, async (req: AuthRequest, res: Response) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ detail: 'Invalid checkout payload.' });
    return;
  }
  try {
    const userId = req.dbUser!.id;
    const result = await db.transaction(async (tx) => {
      const items = await tx.select().from(cartItems).where(eq(cartItems.userId, userId));
      if (items.length === 0) {
        return null;
      }

      // Compute totals and shipping fee authoritatively on the server
      const subtotal = items.reduce(
        (sum, item) => sum + (Number(item.unitPrice) + Number(item.printFee)) * item.quantity,
        0
      );
      const activeMethods = await tx
        .select()
        .from(shippingMethods)
        .where(eq(shippingMethods.isActive, true));
      let selectedMethod = parsed.data.shipping_method_code
        ? activeMethods.find((m) => m.code.toLowerCase() === parsed.data.shipping_method_code!.toLowerCase())
        : undefined;
      if (!selectedMethod && parsed.data.shipping_fee !== undefined) {
        selectedMethod = activeMethods.find(
          (m) => Math.abs(Number(m.baseCost) - Number(parsed.data.shipping_fee)) < 0.01
        );
      }
      if (!selectedMethod) {
        selectedMethod = activeMethods.find((m) => m.code.toLowerCase() === 'standard') ?? activeMethods[0];
      }
      const shippingFee = selectedMethod ? Number(selectedMethod.baseCost) : 9.99;
      const tax = Number((subtotal * 0.08).toFixed(2));
      const totalAmount = Number((subtotal + shippingFee + tax).toFixed(2));
      const orderNumber = `#VR-${crypto.randomInt(10000, 99999)}`;

      const [order] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId,
          status: 'PENDING',
          subtotal: subtotal.toFixed(2),
          tax: tax.toFixed(2),
          shippingFee: shippingFee.toFixed(2),
          totalAmount: totalAmount.toFixed(2),
          shippingAddress: parsed.data.shipping_address,
          billingAddress: parsed.data.billing_address ?? parsed.data.shipping_address,
          paymentStatus: 'PENDING',
        })
        .returning();

      const customerName =
        `${String(parsed.data.shipping_address.first_name ?? '')} ${String(parsed.data.shipping_address.last_name ?? '')}`.trim() ||
        req.dbUser!.email;

      for (const item of items) {
        const lineTotal = (Number(item.unitPrice) + Number(item.printFee)) * item.quantity;
        await tx.insert(orderItems).values({
          orderId: order.id,
          productDbId: item.productDbId,
          productName: item.productName,
          designTitle: item.designTitle,
          color: item.color,
          colorHex: item.colorHex,
          size: item.size,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          printFee: item.printFee,
          totalPrice: lineTotal.toFixed(2),
          thumbnailUrl: item.thumbnailUrl,
          designSnapshot: item.metadata,
        });

        await tx.insert(productionJobs).values({
          orderId: order.id,
          orderNumber,
          title: item.designTitle,
          productName: item.productName,
          customerName,
          shippingMethod: shippingFee >= 19 ? 'Overnight' : shippingFee >= 9 ? 'Express' : 'Standard',
          variant: `${item.color} / ${item.size}`,
          units: item.quantity,
          status: 'new',
          stageLabel: 'Queued for RIP Preflight',
          platenSize: '14" x 16" Standard',
          assignedEngine: 'DTG-ALPHA-01',
          dpi: 300,
          printDimensions: '12" x 16"',
          progressPercent: 10,
          isPriority: shippingFee >= 19,
          thumbnailUrl: item.thumbnailUrl,
        });

        // Look up vendor owner if present for escrow payout ledger
        let vendorUserId: number | null = null;
        if (item.productDbId) {
          const [prod] = await tx
            .select({ vendorUserId: products.vendorUserId })
            .from(products)
            .where(eq(products.id, item.productDbId))
            .limit(1);
          vendorUserId = prod?.vendorUserId ?? null;
        }
        const platformFee = Number((lineTotal * 0.15).toFixed(2));
        const netPayout = Number((lineTotal - platformFee).toFixed(2));
        await tx.insert(vendorPayouts).values({
          vendorUserId,
          orderId: order.id,
          orderNumber,
          grossAmount: lineTotal.toFixed(2),
          platformFee: platformFee.toFixed(2),
          netPayout: netPayout.toFixed(2),
          status: 'PENDING_DELIVERY',
        });
      }

      await tx.insert(notifications).values({
        userId,
        title: `Order ${orderNumber} placed`,
        message: `Your custom order of ${items.length} item(s) is queued for preflight production.`,
      });

      await tx.delete(cartItems).where(eq(cartItems.userId, userId));
      return order;
    });

    if (!result) {
      res.status(400).json({ detail: 'Your cart is empty.' });
      return;
    }

    res.status(201).json({
      id: result.id,
      order_number: result.orderNumber,
      status: result.status,
      subtotal: result.subtotal,
      tax: result.tax,
      shipping_fee: result.shippingFee,
      total_amount: result.totalAmount,
      created_at: result.createdAt,
    });
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Checkout failed.') });
  }
});

app.get('/api/v1/orders/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    let orderRows: (typeof orders.$inferSelect)[] = [];
    if (req.dbUser!.role === 'admin') {
      orderRows = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(100);
    } else if (req.dbUser!.role === 'vendor') {
      const vendorProducts = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.vendorUserId, req.dbUser!.id));
      const vendorProdIds = vendorProducts.map((p) => p.id);
      const relatedOrderIds = new Set<string>();
      if (vendorProdIds.length > 0) {
        const matchedItems = await db
          .select({ orderId: orderItems.orderId })
          .from(orderItems)
          .where(inArray(orderItems.productDbId, vendorProdIds));
        matchedItems.forEach((mi) => relatedOrderIds.add(mi.orderId));
      }
      const ownOrders = await db
        .select()
        .from(orders)
        .where(eq(orders.userId, req.dbUser!.id))
        .orderBy(desc(orders.createdAt))
        .limit(100);
      if (relatedOrderIds.size > 0) {
        const vendorOrders = await db
          .select()
          .from(orders)
          .where(inArray(orders.id, Array.from(relatedOrderIds)))
          .orderBy(desc(orders.createdAt))
          .limit(100);
        const byId = new Map<string, typeof orders.$inferSelect>();
        [...vendorOrders, ...ownOrders].forEach((o) => byId.set(o.id, o));
        orderRows = Array.from(byId.values()).sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
        );
      } else {
        orderRows = ownOrders;
      }
    } else {
      orderRows = await db
        .select()
        .from(orders)
        .where(eq(orders.userId, req.dbUser!.id))
        .orderBy(desc(orders.createdAt))
        .limit(100);
    }

    if (orderRows.length === 0) {
      res.json([]);
      return;
    }
    const orderIds = orderRows.map((o) => o.id);
    const itemsRows = await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds));
    const itemsByOrder = new Map<string, typeof itemsRows>();
    for (const item of itemsRows) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    res.json(
      orderRows.map((o) => ({
        id: o.id,
        order_number: o.orderNumber,
        status: o.status,
        subtotal: o.subtotal,
        tax: o.tax,
        shipping_fee: o.shippingFee,
        total_amount: o.totalAmount,
        shipping_address: o.shippingAddress,
        carrier_name: o.carrierName,
        tracking_number: o.trackingNumber,
        created_at: o.createdAt,
        items: (itemsByOrder.get(o.id) ?? []).map((i) => ({
          id: i.id,
          product_name: i.productName,
          design_title: i.designTitle,
          color: i.color,
          size: i.size,
          quantity: i.quantity,
          unit_price: i.unitPrice,
          print_fee: i.printFee,
          total_price: i.totalPrice,
          thumbnail_url: i.thumbnailUrl,
        })),
      }))
    );
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to fetch orders.') });
  }
});

app.get('/api/v1/orders/dashboard-metrics/', requireAuth, requireVendor, async (_req: AuthRequest, res: Response) => {
  try {
    const allJobs = await db.select().from(productionJobs);
    const activeJobs = allJobs.filter((j) => j.status !== 'pack_dispatch').length;
    const totalCompleted = allJobs.filter((j) => j.status === 'pack_dispatch').length;
    const total = allJobs.length;
    const successRate = total > 0 ? `${Math.round((totalCompleted / total) * 100)}%` : '100%';
    res.json({
      activeJobs,
      totalCompleted,
      successRate,
      avgProcessingTime: total > 0 ? '26 hrs' : '-',
    });
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to load order metrics.') });
  }
});

app.get('/api/v1/production/jobs/', requireAuth, requireVendor, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(productionJobs).orderBy(desc(productionJobs.createdAt)).limit(200);
    res.json(
      rows.map((j) => ({
        id: j.id,
        orderNumber: j.orderNumber,
        title: j.title,
        productName: j.productName,
        customerName: j.customerName,
        shippingMethod: j.shippingMethod,
        variant: j.variant,
        units: j.units,
        status: j.status,
        stageLabel: j.stageLabel,
        platenSize: j.platenSize,
        assignedEngine: j.assignedEngine,
        dpi: j.dpi,
        printDimensions: j.printDimensions,
        progressPercent: j.progressPercent,
        isPriority: j.isPriority,
        thumbnailUrl: j.thumbnailUrl,
        trackingNumber: j.trackingNumber,
      }))
    );
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to load production jobs.') });
  }
});

const advanceJobSchema = z.object({
  status: z.enum(['new', 'verified', 'batched', 'printing', 'qa_cure', 'pack_dispatch']),
  stageLabel: z.string().max(120).optional(),
});

app.patch('/api/v1/production/jobs/:id/', requireAuth, requireVendor, async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  if (!isUuid(id)) {
    res.status(400).json({ detail: 'Invalid job ID.' });
    return;
  }
  const parsed = advanceJobSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ detail: 'Invalid stage update.' });
    return;
  }
  const progressMap: Record<string, number> = {
    new: 10,
    verified: 25,
    batched: 45,
    printing: 65,
    qa_cure: 85,
    pack_dispatch: 100,
  };
  try {
    const [updated] = await db
      .update(productionJobs)
      .set({
        status: parsed.data.status,
        stageLabel: parsed.data.stageLabel ?? parsed.data.status.toUpperCase(),
        progressPercent: progressMap[parsed.data.status] ?? 50,
        updatedAt: new Date(),
      })
      .where(eq(productionJobs.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ detail: 'Job not found.' });
      return;
    }

    if (parsed.data.status === 'pack_dispatch') {
      await db
        .update(orders)
        .set({ status: 'SHIPPED', updatedAt: new Date() })
        .where(eq(orders.id, updated.orderId));
      await db
        .update(vendorPayouts)
        .set({ status: 'SETTLED' })
        .where(eq(vendorPayouts.orderId, updated.orderId));
    } else if (parsed.data.status === 'printing') {
      await db
        .update(orders)
        .set({ status: 'PROCESSING', updatedAt: new Date() })
        .where(eq(orders.id, updated.orderId));
    }

    res.json(updated);
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to update job stage.') });
  }
});

// Payments
app.post('/api/v1/payments/create-intent/', requireAuth, async (req: AuthRequest, res: Response) => {
  const orderId = String(req.body?.order_id ?? '');
  const provider = String(req.body?.provider ?? 'mock').slice(0, 40);
  if (!isUuid(orderId)) {
    res.status(400).json({ detail: 'Invalid order ID.' });
    return;
  }
  try {
    const [order] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.userId, req.dbUser!.id)))
      .limit(1);
    if (!order) {
      res.status(404).json({ detail: 'Order not found.' });
      return;
    }
    const [created] = await db
      .insert(payments)
      .values({
        orderId: order.id,
        userId: req.dbUser!.id,
        provider,
        transactionId: `TXN-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
        amount: order.totalAmount,
        currency: 'USD',
        status: 'PENDING',
        idempotencyKey: typeof req.body?.idempotency_key === 'string' ? req.body.idempotency_key : null,
      })
      .returning();
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to create payment intent.') });
  }
});

app.post('/api/v1/payments/confirm/', requireAuth, async (req: AuthRequest, res: Response) => {
  const paymentId = String(req.body?.payment_id ?? '');
  if (!isUuid(paymentId)) {
    res.status(400).json({ detail: 'Invalid payment ID.' });
    return;
  }
  try {
    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(payments)
        .set({ status: 'COMPLETED' })
        .where(
          and(
            eq(payments.id, paymentId),
            eq(payments.userId, req.dbUser!.id),
            eq(payments.status, 'PENDING')
          )
        )
        .returning();
      if (!row) return null;
      await tx
        .update(orders)
        .set({ status: 'PAID', paymentStatus: 'COMPLETED', updatedAt: new Date() })
        .where(eq(orders.id, row.orderId));
      return row;
    });
    if (!updated) {
      res.status(404).json({ detail: 'Pending payment not found.' });
      return;
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Payment confirmation failed.') });
  }
});

// Shipping
app.get('/api/v1/shipping-methods/', async (_req: Request, res: Response) => {
  try {
    const rows = await db.select().from(shippingMethods).where(eq(shippingMethods.isActive, true));
    res.json(rows);
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to fetch shipping methods.') });
  }
});

app.post('/api/v1/shipments/create-shipment/', requireAuth, async (req: AuthRequest, res: Response) => {
  const orderId = String(req.body?.order_id ?? '');
  const methodCode = String(req.body?.method_code ?? 'standard').slice(0, 32);
  if (!isUuid(orderId)) {
    res.status(400).json({ detail: 'Invalid order ID.' });
    return;
  }
  try {
    const [order] = await db
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.userId, req.dbUser!.id)))
      .limit(1);
    if (!order) {
      res.status(404).json({ detail: 'Order not found.' });
      return;
    }
    const trackingNumber = `VAIRO${crypto.randomInt(10000000, 99999999)}`;
    const carrier = methodCode === 'overnight' ? 'Vairo Priority Air' : 'Vairo Express';
    const [shipment] = await db
      .insert(shipments)
      .values({
        orderId: order.id,
        carrier,
        methodCode,
        trackingNumber,
        status: 'LABEL_CREATED',
      })
      .returning();

    await db
      .update(orders)
      .set({ carrierName: carrier, trackingNumber, updatedAt: new Date() })
      .where(eq(orders.id, order.id));
    await db
      .update(productionJobs)
      .set({ trackingNumber })
      .where(eq(productionJobs.orderId, order.id));

    res.status(201).json(shipment);
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to create shipment.') });
  }
});

// ==========================================
// Vendor Storefront, Financials & Notifications
// ==========================================
app.get('/api/v1/vendor/storefront/', requireAuth, requireVendor, async (req: AuthRequest, res: Response) => {
  try {
    const [row] = await db
      .select()
      .from(vendorStorefronts)
      .where(eq(vendorStorefronts.userId, req.dbUser!.id))
      .limit(1);
    if (!row) {
      res.json(null);
      return;
    }
    res.json({
      brandName: row.brandName,
      tagline: row.tagline,
      description: row.description,
      logoUrl: row.logoUrl,
      bannerUrl: row.bannerUrl,
      warehousePincodes: row.warehousePincodes,
      dispatchSlaHours: row.dispatchSlaHours,
      certifications: row.certifications,
      contactEmail: row.contactEmail,
      contactPhone: row.contactPhone,
      bankDetails: row.bankDetails,
    });
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to fetch storefront.') });
  }
});

const storefrontSchema = z.object({
  brandName: z.string().max(160).default(''),
  tagline: z.string().max(240).default(''),
  description: z.string().max(2000).default(''),
  logoUrl: z.string().max(2_000_000).default(''),
  bannerUrl: z.string().max(2_000_000).default(''),
  warehousePincodes: z.array(z.string().max(20)).max(50).default([]),
  dispatchSlaHours: z.coerce.number().int().min(1).max(720).default(24),
  certifications: z.array(z.string().max(80)).max(30).default([]),
  contactEmail: z.string().max(160).default(''),
  contactPhone: z.string().max(40).default(''),
  bankDetails: z
    .object({
      accountName: z.string().max(160).default(''),
      accountNumber: z.string().max(60).default(''),
      bankName: z.string().max(160).default(''),
      ifscCode: z.string().max(40).default(''),
    })
    .default({ accountName: '', accountNumber: '', bankName: '', ifscCode: '' }),
});

app.put('/api/v1/vendor/storefront/', requireAuth, requireVendor, async (req: AuthRequest, res: Response) => {
  const parsed = storefrontSchema.safeParse(req.body);
  if (!parsed.success || !isSafeUrl(parsed.data.logoUrl) || !isSafeUrl(parsed.data.bannerUrl)) {
    res.status(400).json({ detail: 'Invalid storefront profile.' });
    return;
  }
  try {
    const userId = req.dbUser!.id;
    const [saved] = await db
      .insert(vendorStorefronts)
      .values({ userId, ...parsed.data, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: vendorStorefronts.userId,
        set: { ...parsed.data, updatedAt: new Date() },
      })
      .returning();
    res.json(saved);
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to save storefront.') });
  }
});

app.get('/api/v1/vendor/financials/', requireAuth, requireVendor, async (req: AuthRequest, res: Response) => {
  try {
    const rows =
      req.dbUser!.role === 'admin'
        ? await db.select().from(vendorPayouts).orderBy(desc(vendorPayouts.createdAt)).limit(200)
        : await db
            .select()
            .from(vendorPayouts)
            .where(eq(vendorPayouts.vendorUserId, req.dbUser!.id))
            .orderBy(desc(vendorPayouts.createdAt))
            .limit(200);
    res.json(
      rows.map((r) => ({
        id: r.id,
        orderId: r.orderNumber,
        date: r.createdAt.toISOString().slice(0, 10),
        grossAmount: Number(r.grossAmount),
        platformFee: Number(r.platformFee),
        netPayout: Number(r.netPayout),
        status: r.status,
      }))
    );
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to load financials.') });
  }
});

app.post('/api/v1/vendor/payouts/request/', requireAuth, requireVendor, async (req: AuthRequest, res: Response) => {
  try {
    const updated = await db
      .update(vendorPayouts)
      .set({ status: 'PROCESSING' })
      .where(
        req.dbUser!.role === 'admin'
          ? eq(vendorPayouts.status, 'SETTLED')
          : and(eq(vendorPayouts.status, 'SETTLED'), eq(vendorPayouts.vendorUserId, req.dbUser!.id))
      )
      .returning();
    const total = updated.reduce((s, r) => s + Number(r.netPayout), 0);
    res.json({ count: updated.length, totalRequested: Number(total.toFixed(2)) });
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to request payout.') });
  }
});

app.get('/api/v1/notifications/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, req.dbUser!.id))
      .orderBy(desc(notifications.createdAt))
      .limit(30);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to fetch notifications.') });
  }
});

app.patch('/api/v1/notifications/:id/read/', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = String(req.params.id);
  if (!isUuid(id)) {
    res.status(400).json({ detail: 'Invalid notification ID.' });
    return;
  }
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, req.dbUser!.id)));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ detail: safeErrorMessage(error, 'Failed to update notification.') });
  }
});

// Unknown API route handler
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ detail: 'API endpoint not found.' });
});

// Global error handler
app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof SyntaxError && (err.status === 400 || err.type === 'entity.parse.failed')) {
    res.status(400).json({ detail: 'Invalid JSON request body.' });
    return;
  }
  console.error('Unhandled server error:', err);
  res.status(500).json({ detail: 'Internal server error.' });
});

// ==========================================
// Frontend Mounting (Vite dev / static prod)
// ==========================================
const PORT = Number(process.env['PORT'] || 3000);
const frontendRoot = path.resolve(__dirname, 'frontend');

async function start() {
  if (process.env['NODE_ENV'] === 'production') {
    const distPath = path.join(frontendRoot, 'dist');
    app.use(express.static(distPath));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: frontendRoot,
      configFile: path.join(frontendRoot, 'vite.config.ts'),
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vairo full-stack server listening on http://0.0.0.0:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
