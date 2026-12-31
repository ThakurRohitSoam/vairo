import {
  ProductItem,
  AuthUser,
  UserAddress,
  AssetType,
  AccessScope,
  BackendAsset,
  UploadUrlResponse,
  BackendDesign,
  BackendDesignLayer,
  AIModel,
  AIJob,
  AIGeneration,
  JobType,
  PrintAuditResult,
  KanbanJob,
  VendorStorefrontProfile,
  VendorPayoutLedgerItem,
} from '../types';

export const API_BASE_URL: string = (
  (import.meta as any).env?.VITE_API_URL || '/api/v1'
).replace(/\/+$/, '');

export const IS_MOCK_MODE: boolean =
  String((import.meta as any).env?.VITE_USE_MOCK || '').toLowerCase() === 'true';

const TOKEN_STORAGE_KEY = 'vairo_auth_token';
const SESSION_KEY_STORAGE = 'vairo_session_key';

export const getAuthToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const setAuthToken = (token: string): void => {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // ignore storage errors
  }
};

export const removeAuthToken = (): void => {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
};

export const getSessionKey = (): string => {
  try {
    let key = localStorage.getItem(SESSION_KEY_STORAGE);
    if (!key) {
      key =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `sess-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(SESSION_KEY_STORAGE, key);
    }
    return key;
  } catch {
    return 'guest-session';
  }
};

function buildHeaders(tokenRequired = false, isJson = true): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Session-Key': getSessionKey(),
  };
  if (isJson) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Token ${token}`;
  } else if (tokenRequired) {
    throw new Error('Please sign in to continue.');
  }
  return headers;
}

async function apiFetch(
  input: string,
  init: RequestInit = {},
  tokenRequired = false
): Promise<Response> {
  const isFormData = init.body instanceof FormData;
  const authHeaders = buildHeaders(tokenRequired, !isFormData);
  const merged = new Headers(authHeaders);
  if (init.headers) {
    new Headers(init.headers).forEach((v, k) => merged.set(k, v));
  }
  return fetch(input, {
    ...init,
    credentials: 'include',
    headers: merged,
  });
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.detail === 'string') return data.detail;
    if (typeof data?.error === 'string') return data.error;
    if (typeof data?.message === 'string') return data.message;
    const firstKey = Object.keys(data || {})[0];
    if (firstKey) {
      const val = data[firstKey];
      if (Array.isArray(val) && val.length > 0) return `${firstKey}: ${val[0]}`;
      if (typeof val === 'string') return `${firstKey}: ${val}`;
    }
  } catch {
    // ignore json parse failure
  }
  return fallback;
}

function mapUserDto(u: any): AuthUser {
  const roleStr = String(u?.role || '').toLowerCase();
  return {
    id: String(u.id),
    name: `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.profile?.business_name || u.email,
    email: u.email,
    role: roleStr === 'vendor' || roleStr === 'admin' || roleStr === 'staff' ? 'vendor' : 'customer',
    firstName: u.first_name || '',
    lastName: u.last_name || '',
    phoneNumber: u.profile?.phone_number || '',
    avatar: u.profile?.avatar || '',
    bio: u.profile?.bio || '',
    businessName: u.profile?.business_name || '',
  };
}

// ==========================================
// Health Check API
// ==========================================
export async function checkBackendHealth(): Promise<{ status: string; service: string } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/health/`, { credentials: 'include' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// ==========================================
// Accounts & Authentication API (Django Token + OTP)
// ==========================================
export async function requestOtpApi(
  email: string,
  isLogin = false
): Promise<{ message: string; email: string; otp_debug?: string }> {
  const res = await apiFetch(`${API_BASE_URL}/auth/request-otp/`, {
    method: 'POST',
    body: JSON.stringify({ email, is_login: isLogin }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to send verification code.'));
  }
  return await res.json();
}

export async function verifyOtpApi(payload: {
  email: string;
  otp: string;
  is_login?: boolean;
  first_name?: string;
  last_name?: string;
  password?: string;
  role?: 'customer' | 'vendor';
  business_name?: string;
}): Promise<{ token: string; user: AuthUser; is_new_user?: boolean; message?: string }> {
  const res = await apiFetch(`${API_BASE_URL}/auth/verify-otp/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Invalid or expired verification code.'));
  }
  const data = await res.json();
  if (data.token) setAuthToken(data.token);
  return {
    token: data.token,
    user: mapUserDto(data.user),
    is_new_user: data.is_new_user,
    message: data.message,
  };
}

export async function registerApi(payload: {
  email: string;
  password: string;
  password_confirm?: string;
  first_name?: string;
  last_name?: string;
  role?: 'customer' | 'vendor';
  business_name?: string;
}): Promise<{ token: string; user: AuthUser }> {
  const res = await apiFetch(`${API_BASE_URL}/auth/register/`, {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      password_confirm: payload.password_confirm ?? payload.password,
    }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Registration failed.'));
  }
  const data = await res.json();
  if (data.token) setAuthToken(data.token);
  return { token: data.token, user: mapUserDto(data.user) };
}

export async function loginApi(email: string, password: string): Promise<{ token: string; user: AuthUser }> {
  const res = await apiFetch(`${API_BASE_URL}/auth/login/`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Invalid email or password.'));
  }
  const data = await res.json();
  if (data.token) setAuthToken(data.token);
  return { token: data.token, user: mapUserDto(data.user) };
}

export async function requestPasswordResetOtpApi(
  email: string
): Promise<{ message: string; email: string; otp_debug?: string }> {
  const res = await apiFetch(`${API_BASE_URL}/auth/request-password-reset-otp/`, {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to request password reset code.'));
  }
  return await res.json();
}

export async function resetPasswordWithOtpApi(payload: {
  email: string;
  otp: string;
  new_password: string;
}): Promise<{ message: string }> {
  const res = await apiFetch(`${API_BASE_URL}/auth/reset-password-with-otp/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to reset password.'));
  }
  return await res.json();
}

export async function getCurrentUserApi(): Promise<AuthUser | null> {
  const token = getAuthToken();
  if (!token) return null;
  try {
    const res = await apiFetch(`${API_BASE_URL}/auth/me/`, {}, true);
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) removeAuthToken();
      return null;
    }
    return mapUserDto(await res.json());
  } catch {
    return null;
  }
}

export async function logoutApi(): Promise<void> {
  try {
    if (getAuthToken()) {
      await apiFetch(`${API_BASE_URL}/auth/logout/`, { method: 'POST' }, true);
    }
  } catch {
    // ignore network errors on logout
  } finally {
    removeAuthToken();
  }
}

export async function updateProfileApi(data: {
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  avatar?: string;
  bio?: string;
  business_name?: string;
}): Promise<AuthUser> {
  const res = await apiFetch(
    `${API_BASE_URL}/users/profile/`,
    {
      method: 'PATCH',
      body: JSON.stringify(data),
    },
    true
  );
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to update profile.'));
  }
  return mapUserDto(await res.json());
}

export async function getAddressesApi(): Promise<UserAddress[]> {
  try {
    const res = await apiFetch(`${API_BASE_URL}/users/addresses/`, {}, true);
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data) ? data : data.results || [];
    return list.map((a: any) => ({
      id: a.id,
      title: a.title,
      fullName: a.full_name,
      streetAddress: a.street_address,
      apartmentSuite: a.apartment_suite,
      city: a.city,
      stateProvince: a.state_province,
      postalCode: a.postal_code,
      country: a.country,
      isDefault: a.is_default,
    }));
  } catch {
    return [];
  }
}

export async function createAddressApi(addr: UserAddress): Promise<UserAddress> {
  const res = await apiFetch(
    `${API_BASE_URL}/users/addresses/`,
    {
      method: 'POST',
      body: JSON.stringify({
        title: addr.title,
        full_name: addr.fullName,
        street_address: addr.streetAddress,
        apartment_suite: addr.apartmentSuite || '',
        city: addr.city,
        state_province: addr.stateProvince,
        postal_code: addr.postalCode,
        country: addr.country,
        is_default: addr.isDefault || false,
      }),
    },
    true
  );
  if (!res.ok) throw new Error(await parseErrorMessage(res, 'Failed to create address.'));
  const a = await res.json();
  return {
    id: a.id,
    title: a.title,
    fullName: a.full_name,
    streetAddress: a.street_address,
    apartmentSuite: a.apartment_suite,
    city: a.city,
    stateProvince: a.state_province,
    postalCode: a.postal_code,
    country: a.country,
    isDefault: a.is_default,
  };
}

export async function updateAddressApi(id: string, addr: UserAddress): Promise<UserAddress> {
  const res = await apiFetch(
    `${API_BASE_URL}/users/addresses/${id}/`,
    {
      method: 'PUT',
      body: JSON.stringify({
        title: addr.title,
        full_name: addr.fullName,
        street_address: addr.streetAddress,
        apartment_suite: addr.apartmentSuite || '',
        city: addr.city,
        state_province: addr.stateProvince,
        postal_code: addr.postalCode,
        country: addr.country,
        is_default: addr.isDefault || false,
      }),
    },
    true
  );
  if (!res.ok) throw new Error(await parseErrorMessage(res, 'Failed to update address.'));
  const a = await res.json();
  return {
    id: a.id,
    title: a.title,
    fullName: a.full_name,
    streetAddress: a.street_address,
    apartmentSuite: a.apartment_suite,
    city: a.city,
    stateProvince: a.state_province,
    postalCode: a.postal_code,
    country: a.country,
    isDefault: a.is_default,
  };
}

export async function deleteAddressApi(id: string): Promise<void> {
  const res = await apiFetch(`${API_BASE_URL}/users/addresses/${id}/`, { method: 'DELETE' }, true);
  if (!res.ok) throw new Error(await parseErrorMessage(res, 'Failed to delete address.'));
}

// ==========================================
// Catalog & Printable Areas API
// ==========================================
export async function fetchCategoriesApi(): Promise<{ id: string; name: string; slug: string }[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/categories/`, { credentials: 'include' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : data.results || [];
  } catch {
    return [];
  }
}

export async function fetchProductsApi(params?: {
  category?: string;
  search?: string;
  pincode?: string;
}): Promise<ProductItem[]> {
  try {
    const query = new URLSearchParams();
    if (params?.category) query.append('category', params.category);
    if (params?.search) query.append('search', params.search);
    if (params?.pincode) query.append('pincode', params.pincode);
    const res = await fetch(`${API_BASE_URL}/products/?${query.toString()}`, {
      credentials: 'include',
    });
    if (!res.ok) return [];
    const data = await res.json();
    const rawProducts = Array.isArray(data) ? data : data.results || [];
    return rawProducts.map((p: any) => mapProductToFrontend(p));
  } catch {
    return [];
  }
}

/**
 * Create a catalog product via multipart FormData matching Django ProductViewSet.create.
 * File entries must be appended under `asset_<angle>` keys (e.g. `asset_front`).
 */
export async function createProductApi(formData: FormData): Promise<ProductItem> {
  const res = await apiFetch(
    `${API_BASE_URL}/products/`,
    {
      method: 'POST',
      body: formData,
    },
    true
  );
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to create product.'));
  }
  return mapProductToFrontend(await res.json());
}

export async function deleteProductApi(id: string): Promise<void> {
  const res = await apiFetch(`${API_BASE_URL}/products/${id}/`, { method: 'DELETE' }, true);
  if (!res.ok && res.status !== 204 && res.status !== 404) {
    throw new Error(await parseErrorMessage(res, 'Failed to delete product.'));
  }
}

export async function fetchProductDetailApi(slugOrId: string): Promise<ProductItem | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/products/${slugOrId}/`, { credentials: 'include' });
    if (!res.ok) return null;
    return mapProductToFrontend(await res.json());
  } catch {
    return null;
  }
}

export async function fetchPrintableAreasApi(): Promise<any[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/printable-areas/`, { credentials: 'include' });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : data.results || [];
  } catch {
    return [];
  }
}

function mapProductToFrontend(p: any): ProductItem {
  const primaryImg =
    p.images?.find((img: any) => img.is_primary)?.image_url ||
    p.images?.[0]?.image_url ||
    '';

  const colorsMap = new Map<string, { name: string; hex: string; bgClass: string }>();
  const sizesSet = new Set<string>();
  if (Array.isArray(p.variants)) {
    p.variants.forEach((v: any) => {
      if (v.color_name && !colorsMap.has(v.color_name)) {
        colorsMap.set(v.color_name, {
          name: v.color_name,
          hex: v.color_hex || '#111827',
          bgClass: 'bg-slate-900',
        });
      }
      if (v.size) sizesSet.add(v.size);
    });
  }
  const colors = Array.from(colorsMap.values());
  if (colors.length === 0) {
    colors.push({ name: 'Pitch Black', hex: '#111827', bgClass: 'bg-slate-900' });
    colors.push({ name: 'Raw Off-White', hex: '#FFFFFF', bgClass: 'bg-white' });
  }
  const sizes = Array.from(sizesSet);
  if (sizes.length === 0) sizes.push('S', 'M', 'L', 'XL');

  return {
    id: p.product_id || p.id,
    name: p.name,
    category: (p.category?.name || 'Apparel') as ProductItem['category'],
    basePrice: Number(p.base_price) || 24.99,
    printPrice: Number(p.print_price) || 5.0,
    rating: Number(p.rating) || 4.9,
    reviewsCount: Number(p.reviews_count) || 0,
    image: primaryImg,
    mockup3D: primaryImg,
    colors,
    sizes,
    printArea: p.print_area || '14" x 16" (Front/Back)',
    dpi: Number(p.dpi) || 300,
    description: p.description || '',
    isCustomizable: p.is_customizable ?? true,
    isAiReady: p.is_ai_ready ?? true,
    surfaces:
      Array.isArray(p.printable_areas) && p.printable_areas.length
        ? p.printable_areas.map((a: any) => a.name)
        : ['Front', 'Back'],
    fabricType: p.fabric_type,
    gsm: p.gsm,
    fitType: p.fit_type,
    vendorName: p.vendor?.business_name,
    vendorType: p.vendor?.vendor_type,
  };
}

// ==========================================
// Cart API (Supports Auth Token + Guest X-Session-Key)
// ==========================================
export const cartApi = {
  async getCart(): Promise<any> {
    try {
      const res = await apiFetch(`${API_BASE_URL}/cart/`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  async addItem(data: {
    product_id: string;
    variant_id?: string;
    design_id?: string;
    quantity?: number;
    options?: Record<string, any>;
    metadata?: Record<string, any>;
  }): Promise<any> {
    const res = await apiFetch(`${API_BASE_URL}/cart/items/`, {
      method: 'POST',
      body: JSON.stringify({
        product_id: data.product_id,
        variant_id: data.variant_id,
        design_id: data.design_id,
        quantity: data.quantity ?? 1,
        metadata: data.metadata ?? data.options ?? {},
      }),
    });
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Failed to add item to cart.'));
    }
    return await res.json();
  },

  async updateQuantity(itemId: string, quantity: number): Promise<any> {
    const res = await apiFetch(`${API_BASE_URL}/cart/items/${itemId}/`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Failed to update cart item.'));
    return await res.json();
  },

  async removeItem(itemId: string): Promise<any> {
    const res = await apiFetch(`${API_BASE_URL}/cart/items/${itemId}/`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) {
      throw new Error(await parseErrorMessage(res, 'Failed to remove cart item.'));
    }
    return res.status === 204 ? null : await res.json();
  },

  async clearCart(): Promise<any> {
    const res = await apiFetch(`${API_BASE_URL}/cart/clear/`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) {
      throw new Error(await parseErrorMessage(res, 'Failed to clear cart.'));
    }
    return res.status === 204 ? null : await res.json();
  },
};

// ==========================================
// Asset Management API (Django Multipart / Presigned S3-MinIO)
// ==========================================
export const assetApi = {
  async requestUploadUrl(data: {
    original_filename: string;
    asset_type?: AssetType;
    mime_type?: string;
    file_size: number;
    access_scope?: AccessScope;
  }): Promise<UploadUrlResponse> {
    const res = await apiFetch(
      `${API_BASE_URL}/assets/upload-url/`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      true
    );
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Failed to request upload URL.'));
    }
    return await res.json();
  },

  async confirmUpload(data: {
    asset_id: string;
    file_size?: number;
    width?: number;
    height?: number;
    checksum?: string;
  }): Promise<BackendAsset> {
    const res = await apiFetch(
      `${API_BASE_URL}/assets/confirm-upload/`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      true
    );
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Failed to confirm upload.'));
    }
    return await res.json();
  },

  async directUpload(file: File, assetType: AssetType = 'CUSTOMER_UPLOAD'): Promise<BackendAsset> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('asset_type', assetType);
    const res = await apiFetch(
      `${API_BASE_URL}/assets/direct-upload/`,
      {
        method: 'POST',
        body: formData,
      },
      true
    );
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Asset upload failed.'));
    }
    return await res.json();
  },

  async listAssets(): Promise<BackendAsset[]> {
    try {
      const res = await apiFetch(`${API_BASE_URL}/assets/`, {}, true);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : data.results || [];
    } catch {
      return [];
    }
  },

  async analyzePrintQuality(assetId: string, printableAreaId?: string): Promise<PrintAuditResult> {
    const res = await apiFetch(
      `${API_BASE_URL}/assets/${assetId}/analyze-print/`,
      {
        method: 'POST',
        body: JSON.stringify(printableAreaId ? { printable_area_id: printableAreaId } : {}),
      },
      true
    );
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Print quality analysis failed.'));
    }
    return await res.json();
  },

  async deleteAsset(assetId: string): Promise<void> {
    const res = await apiFetch(`${API_BASE_URL}/assets/${assetId}/`, { method: 'DELETE' }, true);
    if (!res.ok && res.status !== 204) {
      throw new Error(await parseErrorMessage(res, 'Failed to delete asset.'));
    }
  },
};

// ==========================================
// Designs API
// ==========================================
export const designApi = {
  async createDesign(data: {
    name: string;
    product_id?: string;
    template_id?: string;
    thumbnail_url?: string;
    surfaces_data?: any[];
    layers?: any[];
    metadata?: Record<string, any>;
  }): Promise<BackendDesign> {
    const res = await apiFetch(
      `${API_BASE_URL}/designs/`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      true
    );
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Failed to create design.'));
    }
    return await res.json();
  },

  async listDesigns(): Promise<BackendDesign[]> {
    try {
      const res = await apiFetch(`${API_BASE_URL}/designs/`, {}, true);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : data.results || [];
    } catch {
      return [];
    }
  },

  async deleteDesign(designId: string): Promise<void> {
    const res = await apiFetch(`${API_BASE_URL}/designs/${designId}/`, { method: 'DELETE' }, true);
    if (!res.ok && res.status !== 204) {
      throw new Error(await parseErrorMessage(res, 'Failed to delete design.'));
    }
  },

  async addLayer(surfaceId: string, layerData: any): Promise<BackendDesignLayer> {
    const res = await apiFetch(
      `${API_BASE_URL}/design-layers/`,
      {
        method: 'POST',
        body: JSON.stringify({ ...layerData, surface: surfaceId }),
      },
      true
    );
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Failed to add design layer.'));
    }
    return await res.json();
  },

  async deleteLayer(layerId: string): Promise<void> {
    const res = await apiFetch(`${API_BASE_URL}/design-layers/${layerId}/`, { method: 'DELETE' }, true);
    if (!res.ok && res.status !== 204) {
      throw new Error(await parseErrorMessage(res, 'Failed to delete design layer.'));
    }
  },
};

// ==========================================
// AI Studio API (Django Celery + Server-Side Gemini)
// ==========================================
export const aiApi = {
  async listModels(): Promise<AIModel[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/models/`, { credentials: 'include' });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : data.results || [];
    } catch {
      return [];
    }
  },

  async enhancePrompt(prompt: string, style: string): Promise<{
    enhancedPrompt: string;
    negativePrompt: string;
    recommendedStyleNotes: string;
  }> {
    const res = await apiFetch(
      `${API_BASE_URL}/ai/enhance-prompt/`,
      {
        method: 'POST',
        body: JSON.stringify({ prompt, style }),
      },
      true
    );
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Failed to enhance prompt.'));
    }
    return await res.json();
  },

  async createJob(data: {
    job_type: JobType;
    model_id?: string;
    input_asset_ids?: string[];
    parameters?: Record<string, any>;
  }): Promise<AIJob> {
    const res = await apiFetch(
      `${API_BASE_URL}/ai/jobs/`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      true
    );
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Failed to create AI job.'));
    }
    return await res.json();
  },

  async createGeneration(data: {
    prompt: string;
    negative_prompt?: string;
    style?: string;
    aspect_ratio?: string;
    seed?: number;
    input_asset_id?: string;
    model_id?: string;
  }): Promise<AIGeneration> {
    const res = await apiFetch(
      `${API_BASE_URL}/ai/generations/`,
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      true
    );
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Failed to submit AI generation request.'));
    }
    return await res.json();
  },

  async listGenerations(): Promise<AIGeneration[]> {
    try {
      const res = await apiFetch(`${API_BASE_URL}/ai/generations/`, {}, true);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : data.results || [];
    } catch {
      return [];
    }
  },
};

// ==========================================
// Orders, Production, Payments & Shipping API
// ==========================================
const DJANGO_TO_KANBAN_STATUS: Record<string, KanbanJob['status']> = {
  PENDING: 'new',
  VALIDATING: 'new',
  VALIDATED: 'verified',
  FILE_GENERATION: 'verified',
  READY: 'batched',
  QUEUED: 'batched',
  IN_PRODUCTION: 'printing',
  QUALITY_CHECK: 'qa_cure',
  COMPLETED: 'pack_dispatch',
};

const KANBAN_TO_DJANGO_STATUS: Record<KanbanJob['status'], string> = {
  new: 'PENDING',
  verified: 'VALIDATED',
  batched: 'READY',
  printing: 'IN_PRODUCTION',
  qa_cure: 'QUALITY_CHECK',
  pack_dispatch: 'COMPLETED',
};

function mapProductionJobToKanban(j: any): KanbanJob {
  const status = DJANGO_TO_KANBAN_STATUS[j.status] || 'new';
  return {
    id: String(j.id),
    orderNumber: j.order_number || j.order || String(j.id).slice(0, 8),
    title: j.product_name || j.design_name || 'Custom Print Job',
    productName: j.product_name || 'Custom Product',
    customerName: j.customer_email || 'Customer',
    shippingMethod: j.shipping_method || 'Standard',
    variant: j.variant_label || 'Standard',
    units: Number(j.quantity || 1),
    status,
    stageLabel: j.notes || j.status || 'Pending',
    platenSize: j.platen_size || '14" × 16"',
    assignedEngine: j.print_method || 'DTG',
    dpi: Number(j.dpi || 300),
    printDimensions: j.print_dimensions || '12" × 16"',
    isPriority: Number(j.priority || 1) > 1,
    thumbnailUrl: j.thumbnail_url || '',
  };
}

export const orderApi = {
  checkout: async (payload: {
    shipping_address: Record<string, any>;
    billing_address?: Record<string, any>;
    shipping_method_code?: string;
    shipping_fee?: number;
  }) => {
    const res = await apiFetch(`${API_BASE_URL}/orders/checkout/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Checkout failed.'));
    }
    return await res.json();
  },

  getOrders: async () => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/orders/`, {}, true);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : data.results || [];
    } catch {
      return [];
    }
  },

  updateOrderStatus: async (orderId: string, statusValue: string) => {
    const res = await apiFetch(
      `${API_BASE_URL}/orders/${orderId}/status/`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status: statusValue }),
      },
      true
    );
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Failed to update order status.'));
    }
    return await res.json();
  },

  getOrderMetrics: async () => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/orders/dashboard-metrics/`, {}, true);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },
};

export const productionApi = {
  listJobs: async (): Promise<KanbanJob[]> => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/production/jobs/`, {}, true);
      if (!res.ok) return [];
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.results || [];
      return list.map(mapProductionJobToKanban);
    } catch {
      return [];
    }
  },

  updateJobStage: async (
    jobId: string,
    status: KanbanJob['status'],
    notes: string
  ): Promise<KanbanJob> => {
    const djangoStatus = KANBAN_TO_DJANGO_STATUS[status] || 'IN_PRODUCTION';
    const res = await apiFetch(
      `${API_BASE_URL}/production/jobs/${jobId}/transition-status/`,
      {
        method: 'POST',
        body: JSON.stringify({ status: djangoStatus, notes }),
      },
      true
    );
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Failed to update production stage.'));
    }
    return mapProductionJobToKanban(await res.json());
  },
};

export const paymentApi = {
  createIntent: async (orderId: string, provider: string = 'mock', idempotencyKey?: string) => {
    const res = await apiFetch(
      `${API_BASE_URL}/payments/create-intent/`,
      {
        method: 'POST',
        body: JSON.stringify({ order_id: orderId, provider, idempotency_key: idempotencyKey }),
      },
      true
    );
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Failed to create payment intent.'));
    return await res.json();
  },

  confirmPayment: async (paymentId: string, payload?: Record<string, any>) => {
    const res = await apiFetch(
      `${API_BASE_URL}/payments/confirm/`,
      {
        method: 'POST',
        body: JSON.stringify({ payment_id: paymentId, payload: payload || {} }),
      },
      true
    );
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Payment confirmation failed.'));
    return await res.json();
  },
};

export const shippingApi = {
  getShippingMethods: async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/shipping-methods/`, { credentials: 'include' });
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : data.results || [];
    } catch {
      return [];
    }
  },

  createShipment: async (orderId: string, methodCode: string = 'standard') => {
    const res = await apiFetch(
      `${API_BASE_URL}/shipments/create-shipment/`,
      {
        method: 'POST',
        body: JSON.stringify({ order_id: orderId, method_code: methodCode }),
      },
      true
    );
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Failed to create shipment.'));
    return await res.json();
  },
};

export const vendorApi = {
  getStorefront: async (): Promise<VendorStorefrontProfile | null> => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/vendor/storefront/`, {}, true);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  saveStorefront: async (profile: VendorStorefrontProfile): Promise<void> => {
    const res = await apiFetch(
      `${API_BASE_URL}/vendor/storefront/`,
      {
        method: 'PUT',
        body: JSON.stringify(profile),
      },
      true
    );
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Failed to save storefront profile.'));
  },

  getFinancials: async (): Promise<VendorPayoutLedgerItem[]> => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/vendor/financials/`, {}, true);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : data.results || [];
    } catch {
      return [];
    }
  },

  requestPayout: async (): Promise<{ count: number; totalRequested: number }> => {
    const res = await apiFetch(`${API_BASE_URL}/vendor/payouts/request/`, { method: 'POST' }, true);
    if (!res.ok) throw new Error(await parseErrorMessage(res, 'Failed to request payout.'));
    return await res.json();
  },
};

export const notificationApi = {
  list: async () => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/notifications/`, {}, true);
      if (!res.ok) return [];
      const data = await res.json();
      return Array.isArray(data) ? data : data.results || [];
    } catch {
      return [];
    }
  },

  markRead: async (id: string) => {
    await apiFetch(`${API_BASE_URL}/notifications/${id}/mark-read/`, { method: 'POST' }, true);
  },

  markAllRead: async () => {
    await apiFetch(`${API_BASE_URL}/notifications/mark-all-read/`, { method: 'POST' }, true);
  },

  unreadCount: async (): Promise<number> => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/notifications/unread-count/`, {}, true);
      if (!res.ok) return 0;
      const data = await res.json();
      return Number(data?.unread_count || 0);
    } catch {
      return 0;
    }
  },
};
