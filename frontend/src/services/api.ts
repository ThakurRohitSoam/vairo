import {
  ProductItem,
  AuthUser,
  UserAddress,
  SavedDesign,
  DesignLayer,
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
  PrintAuditResult
} from '../types';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || '/api/v1';
const BACKEND_ENABLED = Boolean(
  (import.meta as any).env?.VITE_API_URL ||
  (import.meta as any).env?.VITE_HAS_API_PROXY === true ||
  (import.meta as any).env?.VITE_HAS_API_PROXY === 'true'
);

async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  if (!BACKEND_ENABLED) {
    throw new Error('Failed to fetch: backend offline');
  }
  const res = await fetch(input, init);
  const ct = res.headers.get('content-type') || '';
  if (res.status !== 204 && !ct.includes('application/json')) {
    throw new Error('Failed to fetch: backend returned non-JSON response');
  }
  return res;
}

// Token Management
export const getAuthToken = (): string | null => localStorage.getItem('vairo_auth_token') || localStorage.getItem('customcraft_auth_token');
export const setAuthToken = (token: string): void => localStorage.setItem('vairo_auth_token', token);
export const removeAuthToken = (): void => {
  localStorage.removeItem('vairo_auth_token');
  localStorage.removeItem('customcraft_auth_token');
};

const getHeaders = (tokenRequired = false): Record<string, string> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = getAuthToken();
  if (token && (tokenRequired || token !== '')) {
    headers['Authorization'] = `Token ${token}`;
  }
  return headers;
};

// ==========================================
// PHASE 00 — Health Check API
// ==========================================
export async function checkBackendHealth(): Promise<{ status: string; service: string } | null> {
  try {
    const res = await apiFetch(`${API_BASE_URL}/health/`, { headers: getHeaders() });
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    console.warn('Backend health check failed:', error);
    return null;
  }
}

// ==========================================
// PHASE 03 — Accounts & Authentication API
// ==========================================
export async function requestOtpApi(data: {
  email: string;
  role?: 'customer' | 'vendor';
  is_login?: boolean;
}): Promise<{ message: string; email: string; otp_debug?: string }> {
  const res = await apiFetch(`${API_BASE_URL}/auth/request-otp/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.email?.[0] || err.detail || 'Failed to send verification email');
  }

  return await res.json();
}

export async function verifyOtpApi(data: {
  email: string;
  otp: string;
  first_name?: string;
  last_name?: string;
  password?: string;
  role?: 'customer' | 'vendor';
  business_name?: string;
  is_login?: boolean;
}): Promise<{ token: string; user: AuthUser; is_new_user?: boolean }> {
  const res = await apiFetch(`${API_BASE_URL}/auth/verify-otp/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || err.otp?.[0] || 'Verification code invalid or expired');
  }

  const result = await res.json();
  setAuthToken(result.token);
  const u = result.user;
  const authUser: AuthUser = {
    id: u.id,
    name: `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email,
    email: u.email,
    role: u.role === 'vendor' ? 'vendor' : 'customer',
    firstName: u.first_name || '',
    lastName: u.last_name || '',
    phoneNumber: u.profile?.phone_number || '',
    avatar: u.profile?.avatar || '',
    bio: u.profile?.bio || '',
    businessName: u.profile?.business_name || '',
  };

  return {
    token: result.token,
    user: authUser,
    is_new_user: result.is_new_user,
  };
}

export async function requestPasswordResetOtpApi(email: string): Promise<{ message: string; email: string; otp_debug?: string }> {
  const res = await apiFetch(`${API_BASE_URL}/auth/request-password-reset-otp/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ email }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.email?.[0] || err.detail || 'Failed to send password reset email');
  }

  return await res.json();
}

export async function resetPasswordWithOtpApi(data: {
  email: string;
  otp: string;
  new_password: string;
}): Promise<{ message: string }> {
  const res = await apiFetch(`${API_BASE_URL}/auth/reset-password-with-otp/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || err.otp?.[0] || err.new_password?.[0] || 'Failed to reset password');
  }

  return await res.json();
}

export async function updateProfileApi(data: {
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  avatar?: string;
  bio?: string;
  business_name?: string;
}): Promise<AuthUser> {
  const res = await apiFetch(`${API_BASE_URL}/users/profile/`, {
    method: 'PATCH',
    headers: getHeaders(true),
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to update profile');
  }

  const u = await res.json();
  return {
    id: u.id,
    name: `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.email,
    email: u.email,
    role: u.role === 'vendor' ? 'vendor' : 'customer',
    firstName: u.first_name || '',
    lastName: u.last_name || '',
    phoneNumber: u.profile?.phone_number || '',
    avatar: u.profile?.avatar || '',
    bio: u.profile?.bio || '',
    businessName: u.profile?.business_name || '',
  };
}

export async function getAddressesApi(): Promise<UserAddress[]> {
  try {
    const res = await apiFetch(`${API_BASE_URL}/users/addresses/`, {
      headers: getHeaders(true),
    });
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
  const res = await apiFetch(`${API_BASE_URL}/users/addresses/`, {
    method: 'POST',
    headers: getHeaders(true),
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
  });
  if (!res.ok) {
    throw new Error('Failed to create address');
  }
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
  const res = await apiFetch(`${API_BASE_URL}/users/addresses/${id}/`, {
    method: 'PUT',
    headers: getHeaders(true),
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
  });
  if (!res.ok) {
    throw new Error('Failed to update address');
  }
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
  const res = await apiFetch(`${API_BASE_URL}/users/addresses/${id}/`, {
    method: 'DELETE',
    headers: getHeaders(true),
  });
  if (!res.ok) {
    throw new Error('Failed to delete address');
  }
}


// ==========================================
// PHASE 03 — Accounts & Authentication API
// ==========================================
export async function registerApi(data: {
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  role?: 'customer' | 'vendor';
  business_name?: string;
}): Promise<{ token: string; user: AuthUser }> {
  const res = await apiFetch(`${API_BASE_URL}/auth/register/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.email?.[0] || err.password?.[0] || err.message || 'Registration failed');
  }

  const result = await res.json();
  setAuthToken(result.token);
  return {
    token: result.token,
    user: {
      id: result.user.id,
      name: `${result.user.first_name || ''} ${result.user.last_name || ''}`.trim() || result.user.email,
      email: result.user.email,
      role: result.user.role === 'vendor' ? 'vendor' : 'customer',
      firstName: result.user.first_name || '',
      lastName: result.user.last_name || '',
      phoneNumber: result.user.profile?.phone_number || '',
      avatar: result.user.profile?.avatar || '',
      bio: result.user.profile?.bio || '',
      businessName: result.user.profile?.business_name || '',
    },
  };
}

export async function loginApi(data: {
  email: string;
  password: string;
}): Promise<{ token: string; user: AuthUser }> {
  const res = await apiFetch(`${API_BASE_URL}/auth/login/`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.non_field_errors?.[0] || err.email?.[0] || 'Invalid email or password');
  }

  const result = await res.json();
  setAuthToken(result.token);
  return {
    token: result.token,
    user: {
      id: result.user.id,
      name: `${result.user.first_name || ''} ${result.user.last_name || ''}`.trim() || result.user.email,
      email: result.user.email,
      role: result.user.role === 'vendor' ? 'vendor' : 'customer',
      firstName: result.user.first_name || '',
      lastName: result.user.last_name || '',
      phoneNumber: result.user.profile?.phone_number || '',
      avatar: result.user.profile?.avatar || '',
      bio: result.user.profile?.bio || '',
      businessName: result.user.profile?.business_name || '',
    },
  };
}

export async function logoutApi(): Promise<void> {
  try {
    await apiFetch(`${API_BASE_URL}/auth/logout/`, {
      method: 'POST',
      headers: getHeaders(true),
    });
  } catch (error) {
    console.warn('Logout API error:', error);
  } finally {
    removeAuthToken();
  }
}

export async function getCurrentUserApi(): Promise<AuthUser | null> {
  const token = getAuthToken();
  if (!token) return null;

  try {
    const res = await apiFetch(`${API_BASE_URL}/auth/me/`, {
      headers: getHeaders(true),
    });
    if (!res.ok) {
      removeAuthToken();
      return null;
    }
    const user = await res.json();
    return {
      id: user.id,
      name: `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email,
      email: user.email,
      role: user.role === 'vendor' ? 'vendor' : 'customer',
      firstName: user.first_name || '',
      lastName: user.last_name || '',
      phoneNumber: user.profile?.phone_number || '',
      avatar: user.profile?.avatar || '',
      bio: user.profile?.bio || '',
      businessName: user.profile?.business_name || '',
    };
  } catch (error) {
    console.warn('Failed to fetch current user:', error);
    return null;
  }
}


// ==========================================
// PHASE 04 & 05 — Product Catalog & Printable Areas API
// ==========================================
export async function fetchCategoriesApi(): Promise<{ id: string; name: string; slug: string }[]> {
  try {
    const res = await apiFetch(`${API_BASE_URL}/categories/`, { headers: getHeaders() });
    if (!res.ok) return [];
    const data = await res.json();
    return data.results || data;
  } catch (error) {
    console.warn('Categories API fetch failed:', error);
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

    const url = `${API_BASE_URL}/products/?${query.toString()}`;
    const res = await apiFetch(url, { headers: getHeaders() });
    if (!res.ok) return [];

    const data = await res.json();
    const rawProducts = data.results || data;

    return rawProducts.map((p: any) => mapDjangoProductToFrontend(p));
  } catch (error) {
    console.warn('Products API fetch failed:', error);
    return [];
  }
}

export async function createProductApi(formData: FormData): Promise<ProductItem> {
  const res = await apiFetch(`${API_BASE_URL}/products/`, {
    method: 'POST',
    // Don't set Content-Type header; let the browser set it for multipart/form-data with boundary
    headers: (() => {
      const h = getHeaders(true);
      delete h['Content-Type'];
      return h;
    })(),
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to create product');
  }

  const rawProduct = await res.json();
  return mapDjangoProductToFrontend(rawProduct);
}

export async function deleteProductApi(id: string): Promise<void> {
  const res = await apiFetch(`${API_BASE_URL}/products/${id}/`, {
    method: 'DELETE',
    headers: getHeaders(true),
  });
  if (!res.ok && res.status !== 204 && res.status !== 404) {
    throw new Error('Failed to delete product');
  }
}

export async function fetchProductDetailApi(slugOrId: string): Promise<ProductItem | null> {
  try {
    const res = await apiFetch(`${API_BASE_URL}/products/${slugOrId}/`, { headers: getHeaders() });
    if (!res.ok) return null;
    const rawProduct = await res.json();
    return mapDjangoProductToFrontend(rawProduct);
  } catch (error) {
    console.warn('Product detail API fetch failed:', error);
    return null;
  }
}

export async function fetchPrintableAreasApi(): Promise<any[]> {
  try {
    const res = await apiFetch(`${API_BASE_URL}/printable-areas/`, { headers: getHeaders() });
    if (!res.ok) return [];
    const data = await res.json();
    return data.results || data;
  } catch (error) {
    console.warn('Printable areas API fetch failed:', error);
    return [];
  }
}

// ==========================================
// PHASE 12 — Cart & Pricing API
// ==========================================
export const cartApi = {
  async getCart(): Promise<any> {
    try {
      const res = await apiFetch(`${API_BASE_URL}/cart/`, { headers: getHeaders(true) });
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
  }): Promise<any> {
    const res = await apiFetch(`${API_BASE_URL}/cart/items/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Failed to add item to cart');
    }
    return await res.json();
  },

  async updateQuantity(itemId: string, quantity: number): Promise<any> {
    const res = await apiFetch(`${API_BASE_URL}/cart/items/${itemId}/`, {
      method: 'PATCH',
      headers: getHeaders(true),
      body: JSON.stringify({ quantity }),
    });
    if (!res.ok) throw new Error('Failed to update cart item quantity');
    return await res.json();
  },

  async removeItem(itemId: string): Promise<any> {
    const res = await apiFetch(`${API_BASE_URL}/cart/items/${itemId}/`, {
      method: 'DELETE',
      headers: getHeaders(true),
    });
    if (!res.ok) throw new Error('Failed to remove cart item');
    return await res.json();
  },

  async clearCart(): Promise<any> {
    const res = await apiFetch(`${API_BASE_URL}/cart/clear/`, {
      method: 'DELETE',
      headers: getHeaders(true),
    });
    if (!res.ok) throw new Error('Failed to clear cart');
    return await res.json();
  },
};

// ==========================================
// PHASE 06 — Asset Management API
// ==========================================
export const assetApi = {
  async requestUploadUrl(data: {
    original_filename: string;
    asset_type?: AssetType;
    mime_type?: string;
    file_size: number;
    access_scope?: AccessScope;
  }): Promise<UploadUrlResponse> {
    const res = await apiFetch(`${API_BASE_URL}/assets/upload-url/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Failed to request upload URL');
    }
    return await res.json();
  },

  async confirmUpload(data: {
    asset_id: string;
    file_size?: number;
    width?: number;
    height?: number;
  }): Promise<BackendAsset> {
    const res = await apiFetch(`${API_BASE_URL}/assets/confirm-upload/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to confirm asset upload');
    return await res.json();
  },

  async directUpload(file: File, assetType: AssetType = 'CUSTOMER_UPLOAD'): Promise<BackendAsset> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('asset_type', assetType);

    const token = getAuthToken();
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Token ${token}`;

    const res = await apiFetch(`${API_BASE_URL}/assets/direct-upload/`, {
      method: 'POST',
      headers: headers,
      body: formData,
    });
    if (!res.ok) throw new Error('Direct asset upload failed');
    return await res.json();
  },

  async listAssets(): Promise<BackendAsset[]> {
    try {
      const res = await apiFetch(`${API_BASE_URL}/assets/`, { headers: getHeaders(true) });
      if (!res.ok) return [];
      const data = await res.json();
      return data.results || data;
    } catch {
      return [];
    }
  },

  async analyzePrintQuality(assetId: string, printableAreaId?: string): Promise<PrintAuditResult> {
    const res = await apiFetch(`${API_BASE_URL}/assets/${assetId}/analyze-print/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ printable_area_id: printableAreaId }),
    });
    if (!res.ok) throw new Error('Failed to analyze print quality');
    return await res.json();
  },

  async deleteAsset(assetId: string): Promise<void> {
    try {
      await apiFetch(`${API_BASE_URL}/assets/${assetId}/`, {
        method: 'DELETE',
        headers: getHeaders(true),
      });
    } catch {
      // Offline fallback
    }
  },
};

// ==========================================
// PHASE 07 — Customization Engine API
// ==========================================
export const designApi = {
  async createDesign(data: {
    name: string;
    product_id?: string;
    template_id?: string;
    surfaces_data?: any[];
  }): Promise<BackendDesign> {
    const res = await apiFetch(`${API_BASE_URL}/designs/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Failed to create design');
    }
    return await res.json();
  },

  async listDesigns(): Promise<BackendDesign[]> {
    try {
      const res = await apiFetch(`${API_BASE_URL}/designs/`, { headers: getHeaders(true) });
      if (!res.ok) return [];
      const data = await res.json();
      return data.results || data;
    } catch {
      return [];
    }
  },

  async getDesign(designId: string): Promise<BackendDesign> {
    const res = await apiFetch(`${API_BASE_URL}/designs/${designId}/`, { headers: getHeaders(true) });
    if (!res.ok) throw new Error('Failed to fetch design');
    return await res.json();
  },

  async deleteDesign(designId: string): Promise<void> {
    const res = await apiFetch(`${API_BASE_URL}/designs/${designId}/`, { 
      method: 'DELETE',
      headers: getHeaders(true) 
    });
    if (!res.ok) throw new Error('Failed to delete design');
  },

  async getCanonicalSnapshot(designId: string): Promise<any> {
    const res = await apiFetch(`${API_BASE_URL}/designs/${designId}/canonical/`, { headers: getHeaders(true) });
    if (!res.ok) throw new Error('Failed to fetch canonical design JSON');
    return await res.json();
  },

  async addLayer(surfaceId: string, layerData: any): Promise<BackendDesignLayer> {
    const res = await apiFetch(`${API_BASE_URL}/design-surfaces/${surfaceId}/layers/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(layerData),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Failed to add layer to surface');
    }
    return await res.json();
  },

  async updateLayer(layerId: string, layerData: Partial<BackendDesignLayer>): Promise<BackendDesignLayer> {
    const res = await apiFetch(`${API_BASE_URL}/design-layers/${layerId}/`, {
      method: 'PATCH',
      headers: getHeaders(true),
      body: JSON.stringify(layerData),
    });
    if (!res.ok) throw new Error('Failed to update layer');
    return await res.json();
  },

  async deleteLayer(layerId: string): Promise<void> {
    try {
      await apiFetch(`${API_BASE_URL}/design-layers/${layerId}/`, {
        method: 'DELETE',
        headers: getHeaders(true),
      });
    } catch {
      // Offline fallback
    }
  },

  async createVersion(designId: string): Promise<any> {
    const res = await apiFetch(`${API_BASE_URL}/designs/${designId}/versions/`, {
      method: 'POST',
      headers: getHeaders(true),
    });
    if (!res.ok) throw new Error('Failed to create version snapshot');
    return await res.json();
  },

  async restoreVersion(designId: string, versionNumber: number): Promise<BackendDesign> {
    const res = await apiFetch(`${API_BASE_URL}/designs/${designId}/versions/${versionNumber}/restore/`, {
      method: 'POST',
      headers: getHeaders(true),
    });
    if (!res.ok) throw new Error('Failed to restore design version');
    return await res.json();
  },
};

// ==========================================
// PHASES 08 & 10 — AI Infrastructure & Design Studio API
// ==========================================
export const aiApi = {
  async listModels(): Promise<AIModel[]> {
    try {
      const res = await apiFetch(`${API_BASE_URL}/ai/models/`, { headers: getHeaders() });
      if (!res.ok) return [];
      const data = await res.json();
      return data.results || data;
    } catch (error) {
      console.warn('Failed to fetch AI models:', error);
      return [];
    }
  },

  async createJob(data: {
    job_type: JobType;
    model_id?: string;
    input_asset_ids?: string[];
    parameters?: Record<string, any>;
  }): Promise<AIJob> {
    const res = await apiFetch(`${API_BASE_URL}/ai/jobs/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to submit AI job');
    return await res.json();
  },

  async getJobStatus(jobId: string): Promise<AIJob> {
    const res = await apiFetch(`${API_BASE_URL}/ai/jobs/${jobId}/`, { headers: getHeaders(true) });
    if (!res.ok) throw new Error('Failed to fetch job status');
    return await res.json();
  },

  async cancelJob(jobId: string): Promise<AIJob> {
    const res = await apiFetch(`${API_BASE_URL}/ai/jobs/${jobId}/cancel/`, {
      method: 'POST',
      headers: getHeaders(true),
    });
    if (!res.ok) throw new Error('Failed to cancel job');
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
    const res = await apiFetch(`${API_BASE_URL}/ai/generations/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Failed to submit AI generation request');
    }
    return await res.json();
  },

  async listGenerations(): Promise<AIGeneration[]> {
    try {
      const res = await apiFetch(`${API_BASE_URL}/ai/generations/`, { headers: getHeaders(true) });
      if (!res.ok) return [];
      const data = await res.json();
      return data.results || data;
    } catch {
      return [];
    }
  },

  async createVariation(generationId: string): Promise<AIGeneration> {
    const res = await apiFetch(`${API_BASE_URL}/ai/generations/${generationId}/variations/`, {
      method: 'POST',
      headers: getHeaders(true),
    });
    if (!res.ok) throw new Error('Failed to create variation');
    return await res.json();
  },

  async addToDesign(generationId: string, data: {
    design_id: string;
    surface_identifier?: string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
  }): Promise<{ message: string; design_id: string; surface_id: string; layer_id: string }> {
    const res = await apiFetch(`${API_BASE_URL}/ai/generations/${generationId}/add-to-design/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Failed to add AI output asset to design');
    }
    return await res.json();
  },
};

// Helper: Maps Django DRF Product object to frontend ProductItem model
function mapDjangoProductToFrontend(p: any): ProductItem {
  const primaryImg = p.images?.find((img: any) => img.is_primary)?.image_url || p.images?.[0]?.image_url || 'https://lh3.googleusercontent.com/aida-public/AKbWuh6hFp-0mK6v3x1f5y_tee.jpg';

  // Extract unique colors & sizes from variants
  const colorsMap = new Map<string, { name: string; hex: string; bgClass: string }>();
  const sizesSet = new Set<string>();

  if (p.variants && Array.isArray(p.variants)) {
    p.variants.forEach((v: any) => {
      if (v.color_name && !colorsMap.has(v.color_name)) {
        colorsMap.set(v.color_name, {
          name: v.color_name,
          hex: v.color_hex || '#000000',
          bgClass: `bg-[${v.color_hex || '#000000'}]`,
        });
      }
      if (v.size) sizesSet.add(v.size);
    });
  }

  const colors = Array.from(colorsMap.values());
  if (colors.length === 0) {
    colors.push({ name: 'Black', hex: '#111827', bgClass: 'bg-slate-900' });
    colors.push({ name: 'White', hex: '#FFFFFF', bgClass: 'bg-white' });
  }

  const sizes = Array.from(sizesSet);
  if (sizes.length === 0) {
    sizes.push('S', 'M', 'L', 'XL');
  }

  return {
    id: p.product_id || p.id,
    name: p.name,
    category: p.category?.name || 'Apparel',
    basePrice: Number(p.base_price) || 24.99,
    printPrice: Number(p.print_price) || 5.00,
    rating: Number(p.rating) || 4.9,
    reviewsCount: Number(p.reviews_count) || 100,
    image: primaryImg,
    mockup3D: primaryImg,
    colors: colors,
    sizes: sizes,
    printArea: 'Standard Printable Surface',
    dpi: 300,
    description: p.description || '',
    isCustomizable: p.is_customizable ?? true,
    isAiReady: p.is_ai_ready ?? true,
    surfaces: ['Front', 'Back'],
  };
}

// ==========================================
// PHASE 11 — Mockups & Visualization API
// ==========================================
export const visualizationApi = {
  generateMockup: async (data: {
    product_id: string;
    color_hex?: string;
    view_angle?: string;
    design_id?: string;
    artwork_url?: string;
  }) => {
    const res = await apiFetch(`${API_BASE_URL}/visualization/generate-mockup/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to generate composite mockup');
    return await res.json();
  },
};

// ==========================================
// PHASE 13 — Orders & Checkout API
// ==========================================
export const orderApi = {
  checkout: async (payload: {
    shipping_address: Record<string, any>;
    billing_address?: Record<string, any>;
    shipping_fee?: number;
  }) => {
    const res = await apiFetch(`${API_BASE_URL}/orders/checkout/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || err.detail || 'Checkout failed');
    }
    return await res.json();
  },

  getOrders: async () => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/orders/`, {
        headers: getHeaders(true),
      });
      if (!res.ok) return [];
      const data = await res.json();
      return data.results || data;
    } catch {
      return [];
    }
  },

  getOrderMetrics: async () => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/orders/dashboard-metrics/`, {
        headers: getHeaders(true),
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },
};

// ==========================================
// PHASE 14 — Payments API
// ==========================================
export const paymentApi = {
  createIntent: async (orderId: string, provider: string = 'mock', idempotencyKey?: string) => {
    const res = await apiFetch(`${API_BASE_URL}/payments/create-intent/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({
        order_id: orderId,
        provider,
        idempotency_key: idempotencyKey,
      }),
    });
    if (!res.ok) throw new Error('Failed to create payment intent');
    return await res.json();
  },

  confirmPayment: async (paymentId: string, payload?: Record<string, any>) => {
    const res = await apiFetch(`${API_BASE_URL}/payments/confirm/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({
        payment_id: paymentId,
        payload: payload || {},
      }),
    });
    if (!res.ok) throw new Error('Payment confirmation failed');
    return await res.json();
  },
};

// ==========================================
// PHASE 15 — Shipping API
// ==========================================
export const shippingApi = {
  getShippingMethods: async () => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/shipping-methods/`, {
        headers: getHeaders(),
      });
      if (!res.ok) return [];
      const data = await res.json();
      return data.results || data;
    } catch {
      return [];
    }
  },

  createShipment: async (orderId: string, methodCode: string = 'standard') => {
    const res = await apiFetch(`${API_BASE_URL}/shipments/create-shipment/`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({
        order_id: orderId,
        method_code: methodCode,
      }),
    });
    if (!res.ok) throw new Error('Failed to create shipment');
    return await res.json();
  },
};
