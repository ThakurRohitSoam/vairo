import { AuthUser } from '../types';
import {
  getCurrentUserApi,
  loginApi,
  logoutApi,
  registerApi,
  requestOtpApi,
  verifyOtpApi,
  requestPasswordResetOtpApi,
  resetPasswordWithOtpApi,
  updateProfileApi,
} from './api';

export async function loginWithPassword(email: string, password: string): Promise<AuthUser> {
  const { user } = await loginApi(email, password);
  return user;
}

export async function registerWithPassword(payload: {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  role: 'customer' | 'vendor';
  businessName?: string;
}): Promise<AuthUser> {
  const { user } = await registerApi({
    email: payload.email,
    password: payload.password,
    password_confirm: payload.password,
    first_name: payload.firstName,
    last_name: payload.lastName,
    role: payload.role,
    business_name: payload.businessName,
  });
  return user;
}

export async function requestEmailOtp(email: string, isLogin: boolean) {
  return await requestOtpApi(email, isLogin);
}

export async function verifyEmailOtp(payload: {
  email: string;
  otp: string;
  isLogin: boolean;
  firstName?: string;
  lastName?: string;
  password?: string;
  role: 'customer' | 'vendor';
  businessName?: string;
}): Promise<AuthUser> {
  const { user } = await verifyOtpApi({
    email: payload.email,
    otp: payload.otp,
    is_login: payload.isLogin,
    first_name: payload.firstName,
    last_name: payload.lastName,
    password: payload.password,
    role: payload.role,
    business_name: payload.businessName,
  });
  return user;
}

export async function requestPasswordReset(email: string) {
  return await requestPasswordResetOtpApi(email);
}

export async function confirmPasswordReset(email: string, otp: string, newPassword: string) {
  return await resetPasswordWithOtpApi({ email, otp, new_password: newPassword });
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  return await getCurrentUserApi();
}

export async function updateUserProfile(updates: Partial<AuthUser>): Promise<AuthUser> {
  return await updateProfileApi({
    first_name: updates.firstName,
    last_name: updates.lastName,
    phone_number: updates.phoneNumber,
    avatar: updates.avatar,
    bio: updates.bio,
    business_name: updates.businessName,
  });
}

export async function logoutUser(): Promise<void> {
  await logoutApi();
}
