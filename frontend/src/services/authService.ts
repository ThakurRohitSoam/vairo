/**
 * authService.ts
 *
 * Persistent database authentication & user management service for Vairo AI.
 * Bridges backend Django API authentication with local persistent database storage
 * (localStorage `vairo_users_db`) to guarantee user existence checks on sign-in,
 * user insertion on registration, and session persistence across page reloads.
 */

import { AuthUser } from '../types';
import {
  registerApi,
  loginApi,
  getCurrentUserApi,
  logoutApi,
  setAuthToken,
  removeAuthToken,
  requestOtpApi,
  verifyOtpApi,
  requestPasswordResetOtpApi,
  resetPasswordWithOtpApi,
  updateProfileApi,
} from './api';


export interface StoredUserRecord {
  id: string;
  email: string;
  passwordHash: string; // Stored password credential for database verification
  firstName: string;
  lastName: string;
  role: 'customer' | 'vendor';
  businessName?: string;
  createdAt: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
  role: 'customer' | 'vendor';
  businessName?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

const USERS_DB_KEY = 'vairo_users_db';
const SESSION_USER_KEY = 'vairo_auth_user';

// Seed default development accounts if database table is empty
const DEFAULT_SEEDED_USERS: StoredUserRecord[] = [
  {
    id: 'user-default-customer',
    email: 'customer@vairo.ai',
    passwordHash: 'password123',
    firstName: 'Alex',
    lastName: 'Customer',
    role: 'customer',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'user-default-vendor',
    email: 'vendor@vairo.ai',
    passwordHash: 'password123',
    firstName: 'Sarah',
    lastName: 'Vendor',
    role: 'vendor',
    businessName: 'Studio Craft Co.',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'user-default-admin',
    email: 'admin@vairo.ai',
    passwordHash: 'password123',
    firstName: 'Admin',
    lastName: 'Superuser',
    role: 'vendor',
    businessName: 'Vairo HQ',
    createdAt: new Date().toISOString(),
  },
];

/**
 * Reads all registered users from persistent database storage.
 */
export function getStoredUsers(): StoredUserRecord[] {
  try {
    const raw = localStorage.getItem(USERS_DB_KEY);
    if (!raw) {
      localStorage.setItem(USERS_DB_KEY, JSON.stringify(DEFAULT_SEEDED_USERS));
      return DEFAULT_SEEDED_USERS;
    }
    return JSON.parse(raw) as StoredUserRecord[];
  } catch (error) {
    console.warn('Failed to parse user database, re-seeding:', error);
    localStorage.setItem(USERS_DB_KEY, JSON.stringify(DEFAULT_SEEDED_USERS));
    return DEFAULT_SEEDED_USERS;
  }
}

/**
 * Saves updated user list into persistent database storage.
 * Throws if the write cannot be confirmed.
 */
function saveStoredUsers(users: StoredUserRecord[]): void {
  try {
    const serialized = JSON.stringify(users);
    localStorage.setItem(USERS_DB_KEY, serialized);
    // Verify the write succeeded by reading back
    const readBack = localStorage.getItem(USERS_DB_KEY);
    if (readBack !== serialized) {
      throw new Error('localStorage write verification failed.');
    }
    console.info('[authService] Database write verified. Users stored:', users.length);
  } catch (err) {
    console.error('[authService] Failed to save users to persistent database:', err);
    throw new Error('Unable to save your account. Your browser storage may be full or restricted.');
  }
}

/**
 * Register a new user into the database and initiate session.
 * Throws explicit error if email is already registered.
 */
export async function registerUser(payload: RegisterPayload): Promise<{ token: string; user: AuthUser }> {
  const normalizedEmail = payload.email.trim().toLowerCase();

  if (!normalizedEmail || !payload.password) {
    throw new Error('Email address and password are required.');
  }

  if (payload.password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  // 1. Database Uniqueness Check
  const existingUsers = getStoredUsers();
  const duplicate = existingUsers.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (duplicate) {
    throw new Error('An account with this email address already exists. Please sign in instead.');
  }

  // Split name into first and last
  const nameParts = payload.name.trim().split(' ');
  const firstName = nameParts[0] || normalizedEmail.split('@')[0];
  const lastName = nameParts.slice(1).join(' ') || '';

  // 2. Insert User into Persistent Database
  const newUserRecord: StoredUserRecord = {
    id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    email: normalizedEmail,
    passwordHash: payload.password,
    firstName,
    lastName,
    role: payload.role,
    businessName: payload.businessName?.trim(),
    createdAt: new Date().toISOString(),
  };

  console.info('[authService] Inserting new user record:', normalizedEmail, '| role:', payload.role);
  const updatedUsers = [newUserRecord, ...existingUsers];
  // This throws if the write fails, preventing a false success
  saveStoredUsers(updatedUsers);
  console.info('[authService] User successfully inserted. Total users in database:', updatedUsers.length);

  const authUser: AuthUser = {
    name: payload.role === 'vendor' && payload.businessName?.trim()
      ? payload.businessName.trim()
      : payload.name.trim() || firstName,
    email: normalizedEmail,
    role: payload.role,
  };

  // 3. Attempt Backend Django Registration (Parallel Sync)
  let token = `mock-token-${Date.now()}`;
  try {
    const apiResult = await registerApi({
      email: normalizedEmail,
      password: payload.password,
      first_name: firstName,
      last_name: lastName,
      role: payload.role,
      business_name: payload.businessName,
    });
    if (apiResult?.token) {
      token = apiResult.token;
    }
  } catch (apiError: any) {
    console.info('Backend registration API unavailable; saved to client database store.', apiError?.message);
  }

  // 4. Save Session
  setAuthToken(token);
  localStorage.setItem(SESSION_USER_KEY, JSON.stringify(authUser));

  return { token, user: authUser };
}

/**
 * Authenticate existing user by checking email existence & password in database.
 * Throws explicit errors for non-existent emails and wrong passwords.
 */
export async function loginUser(payload: LoginPayload): Promise<{ token: string; user: AuthUser }> {
  const normalizedEmail = payload.email.trim().toLowerCase();

  if (!normalizedEmail || !payload.password) {
    throw new Error('Please enter both email address and password.');
  }

  // 1. Attempt Backend Authentication if Django API is connected
  try {
    const apiResult = await loginApi({ email: normalizedEmail, password: payload.password });
    if (apiResult?.user && apiResult?.token) {
      localStorage.setItem(SESSION_USER_KEY, JSON.stringify(apiResult.user));
      return apiResult;
    }
  } catch (apiError: any) {
    // If backend explicitly rejected invalid credentials (400 Bad Request), rethrow API error
    if (apiError?.message && !apiError.message.includes('fetch') && !apiError.message.includes('Network')) {
      throw apiError;
    }
    console.info('Backend auth endpoint unreachable; querying persistent client database store.');
  }

  // 2. Query Persistent User Database
  const users = getStoredUsers();
  const matchedUser = users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!matchedUser) {
    throw new Error('We cannot find an account with that email address. Please check your email or create a new account.');
  }

  if (matchedUser.passwordHash !== payload.password) {
    throw new Error('Incorrect password. Please check your password and try again.');
  }

  const displayName = matchedUser.role === 'vendor' && matchedUser.businessName
    ? matchedUser.businessName
    : `${matchedUser.firstName} ${matchedUser.lastName}`.trim() || matchedUser.email;

  const authUser: AuthUser = {
    name: displayName,
    email: matchedUser.email,
    role: matchedUser.role,
  };

  const token = `vairo-token-${Date.now()}`;
  setAuthToken(token);
  localStorage.setItem(SESSION_USER_KEY, JSON.stringify(authUser));

  return { token, user: authUser };
}

// Pending OTP storage for local fallback
const PENDING_OTP_KEY = 'vairo_pending_otp';

/**
 * Request an OTP verification code via Email (Mailpit in Docker or fallback).
 * Does NOT insert user into user database yet.
 */
export async function requestOtp(email: string, role: 'customer' | 'vendor' = 'customer', isLogin: boolean = false): Promise<{ message: string; otp_debug?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    throw new Error('Please enter a valid email address.');
  }

  // 1. Try Backend API first
  try {
    const res = await requestOtpApi({ email: normalizedEmail, role, is_login: isLogin });
    if (res?.message) {
      sessionStorage.setItem(PENDING_OTP_KEY, JSON.stringify({ email: normalizedEmail, otp: res.otp_debug, role }));
      return { message: res.message, otp_debug: res.otp_debug };
    }
  } catch (err: any) {
    console.info('Backend request-otp API unreachable; using client local OTP generator.', err?.message);
  }

  // 2. Fallback local OTP code generator
  const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
  sessionStorage.setItem(PENDING_OTP_KEY, JSON.stringify({ email: normalizedEmail, otp: generatedOtp, role }));

  console.info(`[Mailpit Fallback] Email OTP sent to ${normalizedEmail}: ${generatedOtp}`);
  return {
    message: `Verification code sent to ${normalizedEmail}. Check Mailpit or use code ${generatedOtp}`,
    otp_debug: generatedOtp,
  };
}

/**
 * Verify 6-digit OTP code and ONLY commit user details to database upon success.
 */
export async function verifyOtp(payload: {
  email: string;
  otp: string;
  name?: string;
  password?: string;
  role?: 'customer' | 'vendor';
  businessName?: string;
  isLogin?: boolean;
}): Promise<{ token: string; user: AuthUser; is_new_user?: boolean }> {
  const normalizedEmail = payload.email.trim().toLowerCase();
  const trimmedOtp = payload.otp.trim();

  if (!trimmedOtp || trimmedOtp.length !== 6) {
    throw new Error('Please enter the 6-digit verification code sent to your email.');
  }

  // 1. Try Backend API verification
  try {
    const nameParts = (payload.name || '').trim().split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    const apiResult = await verifyOtpApi({
      email: normalizedEmail,
      otp: trimmedOtp,
      first_name: firstName,
      last_name: lastName,
      password: payload.password,
      role: payload.role || 'customer',
      business_name: payload.businessName,
      is_login: payload.isLogin,
    });

    if (apiResult?.user && apiResult?.token) {
      localStorage.setItem(SESSION_USER_KEY, JSON.stringify(apiResult.user));
      sessionStorage.removeItem(PENDING_OTP_KEY);
      return apiResult;
    }
  } catch (apiError: any) {
    if (apiError?.message && !apiError.message.includes('fetch') && !apiError.message.includes('Network')) {
      throw apiError;
    }
    console.info('Backend verify-otp endpoint unreachable; verifying client local OTP code.');
  }

  // 2. Client Local Fallback Verification
  const pendingRaw = sessionStorage.getItem(PENDING_OTP_KEY);
  let pendingObj: any = null;
  if (pendingRaw) {
    try { pendingObj = JSON.parse(pendingRaw); } catch {}
  }

  if (pendingObj && pendingObj.email === normalizedEmail && pendingObj.otp && pendingObj.otp !== trimmedOtp) {
    throw new Error('Invalid verification code. Please check your email or Mailpit (http://localhost:8025) and try again.');
  }

  // Check if user already exists in database, or insert NOW after valid OTP
  const existingUsers = getStoredUsers();
  let matchedUser = existingUsers.find((u) => u.email.toLowerCase() === normalizedEmail);
  let isNew = false;

  const role = payload.role || pendingObj?.role || 'customer';
  const nameParts = (payload.name || '').trim().split(' ');
  const firstName = nameParts[0] || normalizedEmail.split('@')[0];
  const lastName = nameParts.slice(1).join(' ') || '';

  if (!matchedUser) {
    if (payload.isLogin) {
      throw new Error('No account found with this email address. Please register first.');
    }
    isNew = true;
    matchedUser = {
      id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      email: normalizedEmail,
      passwordHash: payload.password || 'password123',
      firstName,
      lastName,
      role,
      businessName: payload.businessName?.trim(),
      createdAt: new Date().toISOString(),
    };

    saveStoredUsers([matchedUser, ...existingUsers]);
  }

  const displayName = role === 'vendor' && matchedUser.businessName
    ? matchedUser.businessName
    : `${matchedUser.firstName} ${matchedUser.lastName}`.trim() || matchedUser.email;

  const authUser: AuthUser = {
    id: matchedUser.id,
    name: displayName,
    email: matchedUser.email,
    role: matchedUser.role,
    firstName: matchedUser.firstName,
    lastName: matchedUser.lastName,
    businessName: matchedUser.businessName,
  };

  const token = `vairo-otp-token-${Date.now()}`;
  setAuthToken(token);
  localStorage.setItem(SESSION_USER_KEY, JSON.stringify(authUser));
  sessionStorage.removeItem(PENDING_OTP_KEY);

  return { token, user: authUser, is_new_user: isNew };
}

/**
 * Request an OTP for password reset.
 */
export async function requestPasswordResetOtp(email: string): Promise<{ message: string; otp_debug?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    throw new Error('Please enter a valid email address.');
  }

  // 1. Try Backend API first
  try {
    const res = await requestPasswordResetOtpApi(normalizedEmail);
    if (res?.message) {
      sessionStorage.setItem(PENDING_OTP_KEY, JSON.stringify({ email: normalizedEmail, otp: res.otp_debug }));
      return { message: res.message, otp_debug: res.otp_debug };
    }
  } catch (err: any) {
    console.info('Backend request-password-reset-otp API unreachable; using client local OTP generator.', err?.message);
    if (err?.message && !err.message.includes('fetch') && !err.message.includes('Network')) {
      throw err;
    }
  }

  // 2. Client Local Fallback
  const users = getStoredUsers();
  if (!users.find(u => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('No account found with this email address.');
  }

  const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
  sessionStorage.setItem(PENDING_OTP_KEY, JSON.stringify({ email: normalizedEmail, otp: generatedOtp }));

  console.info(`[Mailpit Fallback] Password Reset OTP sent to ${normalizedEmail}: ${generatedOtp}`);
  return {
    message: `Verification code sent to ${normalizedEmail}. Check Mailpit or use code ${generatedOtp}`,
    otp_debug: generatedOtp,
  };
}

/**
 * Verify OTP and set new password.
 */
export async function resetPasswordWithOtp(email: string, otp: string, newPassword: string): Promise<{ message: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const trimmedOtp = otp.trim();

  if (!trimmedOtp || trimmedOtp.length !== 6) {
    throw new Error('Please enter the 6-digit verification code sent to your email.');
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  // 1. Try Backend API first
  try {
    const res = await resetPasswordWithOtpApi({ email: normalizedEmail, otp: trimmedOtp, new_password: newPassword });
    if (res?.message) {
      sessionStorage.removeItem(PENDING_OTP_KEY);
      return res;
    }
  } catch (err: any) {
    if (err?.message && !err.message.includes('fetch') && !err.message.includes('Network')) {
      throw err;
    }
    console.info('Backend reset-password-with-otp API unreachable; falling back to local.', err?.message);
  }

  // 2. Client Local Fallback
  const pendingRaw = sessionStorage.getItem(PENDING_OTP_KEY);
  let pendingObj: any = null;
  if (pendingRaw) {
    try { pendingObj = JSON.parse(pendingRaw); } catch {}
  }

  if (pendingObj && pendingObj.email === normalizedEmail && pendingObj.otp && pendingObj.otp !== trimmedOtp) {
    throw new Error('Invalid verification code. Please check your email or Mailpit and try again.');
  }

  const users = getStoredUsers();
  const matchedUserIdx = users.findIndex(u => u.email.toLowerCase() === normalizedEmail);
  
  if (matchedUserIdx === -1) {
    throw new Error('No account found with this email address.');
  }

  users[matchedUserIdx].passwordHash = newPassword;
  saveStoredUsers(users);
  sessionStorage.removeItem(PENDING_OTP_KEY);

  return { message: 'Password has been successfully reset.' };
}

/**
 * Update current user profile details in session & database.
 */
export async function updateUserProfile(updates: Partial<AuthUser>): Promise<AuthUser> {
  const currentUser = await getCurrentUser();
  if (!currentUser) throw new Error('Not logged in');

  let updatedUser: AuthUser = { ...currentUser, ...updates };

  // Try backend update
  try {
    const backendResult = await updateProfileApi({
      first_name: updates.firstName,
      last_name: updates.lastName,
      phone_number: updates.phoneNumber,
      avatar: updates.avatar,
      bio: updates.bio,
      business_name: updates.businessName,
    });
    if (backendResult) {
      updatedUser = { ...updatedUser, ...backendResult };
    }
  } catch (err) {
    console.info('Backend profile update offline, saving locally:', err);
  }

  // Update local session
  localStorage.setItem(SESSION_USER_KEY, JSON.stringify(updatedUser));

  // Update stored user table
  try {
    const users = getStoredUsers();
    const idx = users.findIndex(u => u.email.toLowerCase() === updatedUser.email.toLowerCase());
    if (idx !== -1) {
      if (updates.firstName) users[idx].firstName = updates.firstName;
      if (updates.lastName) users[idx].lastName = updates.lastName;
      if (updates.businessName) users[idx].businessName = updates.businessName;
      saveStoredUsers(users);
    }
  } catch (err) {
    console.warn('Failed to update local stored user:', err);
  }

  return updatedUser;
}

/**
 * Retrieve currently logged in user session on app launch.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  // Try backend first
  try {
    const backendUser = await getCurrentUserApi();
    if (backendUser) {
      localStorage.setItem(SESSION_USER_KEY, JSON.stringify(backendUser));
      return backendUser;
    }
  } catch {
    // Fall back to local session
  }

  try {
    const raw = localStorage.getItem(SESSION_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

/**
 * Revoke user authentication session.
 */
export async function logoutUser(): Promise<void> {
  try {
    await logoutApi();
  } catch {
    // Ignore network error during logout
  } finally {
    removeAuthToken();
    localStorage.removeItem(SESSION_USER_KEY);
  }
}

