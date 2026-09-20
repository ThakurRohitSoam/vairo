import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  Mail,
  Phone,
  Building,
  MapPin,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Save,
  Check,
  Lock,
  Bell,
  Camera,
  Home,
  Briefcase,
  Globe,
  Loader2,
  X,
  Crop
} from 'lucide-react';
import Cropper, { Point, Area } from 'react-easy-crop';
import { AuthUser, UserAddress } from '../types';
import { updateUserProfile } from '../services/authService';
import { getAddressesApi, createAddressApi, updateAddressApi, deleteAddressApi, assetApi } from '../services/api';

interface ProfileViewProps {
  user: AuthUser;
  onUpdateUser: (updated: AuthUser) => void;
  onGoToDashboard: () => void;
}

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  onUpdateUser,
  onGoToDashboard,
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'addresses' | 'security'>('profile');

  // Form State
  const nameParts = user.name ? user.name.split(' ') : [];
  const initialFirstName = user.firstName || nameParts[0] || '';
  const initialLastName = user.lastName || nameParts.slice(1).join(' ') || '';
  const initialPhone = user.phoneNumber || '+1 (555) 234-5678';
  const initialAvatar = user.avatar || '';
  const initialBusiness = user.businessName || '';
  const initialBio = user.bio || 'Passionate about custom print-on-demand streetwear & AI design.';

  const [firstName, setFirstName] = useState(initialFirstName);
  const [lastName, setLastName] = useState(initialLastName);
  const [phoneNumber, setPhoneNumber] = useState(initialPhone);
  const [avatar, setAvatar] = useState(initialAvatar);
  const [customAvatarUrl, setCustomAvatarUrl] = useState('');
  const [businessName, setBusinessName] = useState(initialBusiness);
  const [bio, setBio] = useState(initialBio);

  const isDirty = 
    firstName !== initialFirstName ||
    lastName !== initialLastName ||
    phoneNumber !== initialPhone ||
    (customAvatarUrl && customAvatarUrl !== initialAvatar) ||
    (!customAvatarUrl && avatar !== initialAvatar) ||
    businessName !== initialBusiness ||
    bio !== initialBio;

  // Cropper State
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [cropImage, setCropImage] = useState<string>('');
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  // Address State
  const [addresses, setAddresses] = useState<UserAddress[]>([]);

  // Modal / Form state for Add/Edit Address
  const [isAddAddressOpen, setIsAddAddressOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [newAddrTitle, setNewAddrTitle] = useState('Home');
  const [newAddrFullName, setNewAddrFullName] = useState(user.name || '');
  const [newAddrStreet, setNewAddrStreet] = useState('');
  const [newAddrApt, setNewAddrApt] = useState('');
  const [newAddrCity, setNewAddrCity] = useState('');
  const [newAddrState, setNewAddrState] = useState('');
  const [newAddrZip, setNewAddrZip] = useState('');
  const [newAddrCountry, setNewAddrCountry] = useState('United States');
  const [newAddrIsDefault, setNewAddrIsDefault] = useState(false);

  // Status State
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Read file as data URL to pass to cropper
    const reader = new FileReader();
    reader.onload = () => {
      setCropImage(reader.result as string);
      setIsCropperOpen(true);
    };
    reader.readAsDataURL(file);
    
    // Reset input so same file can be uploaded again if needed
    e.target.value = '';
  };

  const getCroppedImg = async (imageSrc: string, pixelCrop: Area): Promise<string> => {
    const image = new Image();
    image.src = imageSrc;
    await new Promise((resolve) => (image.onload = resolve));
    const canvas = document.createElement('canvas');
    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No 2d context');
    ctx.drawImage(
      image,
      pixelCrop.x,
      pixelCrop.y,
      pixelCrop.width,
      pixelCrop.height,
      0,
      0,
      pixelCrop.width,
      pixelCrop.height
    );
    return canvas.toDataURL('image/jpeg');
  };

  const handleConfirmCrop = async () => {
    if (!croppedAreaPixels) return;
    try {
      const croppedBase64 = await getCroppedImg(cropImage, croppedAreaPixels);
      setCustomAvatarUrl(croppedBase64);
      setAvatar(croppedBase64);
      setIsCropperOpen(false);
    } catch (e) {
      console.error(e);
      alert('Error cropping image');
    }
  };

  // Fetch backend addresses on mount
  useEffect(() => {
    async function loadAddresses() {
      try {
        const fetched = await getAddressesApi();
        if (fetched && fetched.length > 0) {
          setAddresses(fetched);
        }
      } catch (err) {
        console.warn('Backend address fetch fallback to local addresses:', err);
      }
    }
    loadAddresses();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    setErrorMessage('');

    const finalAvatar = customAvatarUrl.trim() || avatar;
    const combinedName = `${firstName.trim()} ${lastName.trim()}`.trim() || user.name || user.email;

    try {
      const updated = await updateUserProfile({
        name: combinedName,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phoneNumber: phoneNumber.trim(),
        avatar: finalAvatar,
        businessName: businessName.trim(),
        bio: bio.trim(),
      });

      onUpdateUser(updated);
      
      // Sync local state to match the server's processed values
      setFirstName(updated.firstName || '');
      setLastName(updated.lastName || '');
      setPhoneNumber(updated.phoneNumber || '');
      setBusinessName(updated.businessName || '');
      setBio(updated.bio || '');
      setAvatar(updated.avatar || '');
      setCustomAvatarUrl('');

      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddrStreet || !newAddrCity || !newAddrState || !newAddrZip) {
      alert('Please fill in street, city, state, and ZIP code.');
      return;
    }

    const newAddrObj: UserAddress = {
      id: `addr-${Date.now()}`,
      title: newAddrTitle,
      fullName: newAddrFullName || user.name,
      streetAddress: newAddrStreet,
      apartmentSuite: newAddrApt,
      city: newAddrCity,
      stateProvince: newAddrState,
      postalCode: newAddrZip,
      country: newAddrCountry,
      isDefault: newAddrIsDefault,
    };

    try {
      if (editingAddressId) {
        // Edit mode
        const updated = await updateAddressApi(editingAddressId, newAddrObj);
        setAddresses(prev => prev.map(a => a.id === editingAddressId ? updated : (newAddrIsDefault ? { ...a, isDefault: false } : a)));
      } else {
        // Create mode
        const created = await createAddressApi(newAddrObj);
        if (newAddrIsDefault) {
          setAddresses(prev => [...prev.map(a => ({ ...a, isDefault: false })), created]);
        } else {
          setAddresses(prev => [...prev, created]);
        }
      }
    } catch (err: any) {
      alert(err.message || 'Failed to save address');
      return;
    }

    // Reset address form
    setNewAddrStreet('');
    setNewAddrApt('');
    setNewAddrCity('');
    setNewAddrState('');
    setNewAddrZip('');
    setIsAddAddressOpen(false);
    setEditingAddressId(null);
  };

  const handleOpenEditAddress = (addr: UserAddress) => {
    setEditingAddressId(addr.id || null);
    setNewAddrTitle(addr.title);
    setNewAddrFullName(addr.fullName);
    setNewAddrStreet(addr.streetAddress);
    setNewAddrApt(addr.apartmentSuite || '');
    setNewAddrCity(addr.city);
    setNewAddrState(addr.stateProvince);
    setNewAddrZip(addr.postalCode);
    setNewAddrCountry(addr.country);
    setNewAddrIsDefault(addr.isDefault || false);
    setIsAddAddressOpen(true);
  };

  const handleCloseAddressModal = () => {
    setIsAddAddressOpen(false);
    setEditingAddressId(null);
    setNewAddrStreet('');
    setNewAddrApt('');
    setNewAddrCity('');
    setNewAddrState('');
    setNewAddrZip('');
  };

  const handleDeleteAddress = async (id: string) => {
    if (!confirm('Are you sure you want to delete this address?')) return;
    try {
      await deleteAddressApi(id);
      setAddresses(prev => prev.filter(a => a.id !== id));
    } catch (err: any) {
      alert(err.message || 'Failed to delete address');
    }
  };

  const handleSetDefaultAddress = (id: string) => {
    setAddresses(prev => prev.map(a => ({ ...a, isDefault: a.id === id })));
  };

  const initials = user.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : user.email.slice(0, 2).toUpperCase();

  return (
    <div className="h-full w-full overflow-y-auto bg-slate-900 text-slate-100 flex flex-col">
      {/* ── TOP HERO BANNER ────────────────────────────────────────────────── */}
      <div className="shrink-0 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 border-b border-slate-800 relative overflow-hidden px-6 lg:px-12 py-8">
        <div className="absolute -right-12 -top-12 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">

          {/* Left: User Profile Header */}
          <div className="flex items-center space-x-5">
            <div className="relative group">
              {avatar ? (
                <img
                  src={avatar}
                  alt={user.name}
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-blue-500/50 shadow-lg shadow-blue-500/20"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-blue-600 text-white font-bold text-2xl flex items-center justify-center border-2 border-blue-400 shadow-lg">
                  {initials}
                </div>
              )}
              <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center text-slate-950 title='Email Verified'">
                <Check className="w-3.5 h-3.5 font-bold" />
              </span>
            </div>

            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-white">{user.name}</h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Email Verified
                </span>
                <span className="uppercase text-[10px] font-mono font-bold tracking-wider px-2 py-0.5 rounded bg-blue-900/60 text-blue-300 border border-blue-700/60">
                  {user.role === 'vendor' ? 'Vendor Portal' : 'Customer Account'}
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-1 flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-500" />
                <span>{user.email}</span>
                <span className="text-slate-600">•</span>
                <Phone className="w-3.5 h-3.5 text-slate-500" />
                <span>{phoneNumber}</span>
              </p>
            </div>
          </div>

          {/* Right: Go to Dashboard CTA */}
          <div className="flex items-center gap-3">
            <button
              onClick={onGoToDashboard}
              className="px-5 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50 transition-all flex items-center gap-2 group"
            >
              <span>Go to Dashboard</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT AREA ──────────────────────────────────────────────── */}
      <div className="max-w-6xl w-full mx-auto px-6 lg:px-12 py-8 flex-1">
        
        {/* Navigation Tabs */}
        <div className="flex items-center border-b border-slate-800 mb-8 space-x-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-5 py-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-blue-500 text-blue-400 bg-slate-800/40 rounded-t-lg'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>Personal Profile</span>
          </button>
          <button
            onClick={() => setActiveTab('addresses')}
            className={`px-5 py-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'addresses'
                ? 'border-blue-500 text-blue-400 bg-slate-800/40 rounded-t-lg'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Saved Addresses</span>
            <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">
              {addresses.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('security')}
            className={`px-5 py-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all whitespace-nowrap ${
              activeTab === 'security'
                ? 'border-blue-500 text-blue-400 bg-slate-800/40 rounded-t-lg'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>Account Security</span>
          </button>
        </div>

        {/* Feedback alerts */}
        {savedSuccess && (
          <div className="mb-6 p-4 bg-emerald-900/40 border border-emerald-700/60 rounded-xl flex items-center gap-3 text-emerald-200 text-sm animate-fadeIn">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>Profile details updated successfully!</span>
          </div>
        )}

        {errorMessage && (
          <div className="mb-6 p-4 bg-red-900/40 border border-red-700/60 rounded-xl flex items-center gap-3 text-red-200 text-sm">
            <span>{errorMessage}</span>
          </div>
        )}

        {/* ── TAB 1: PERSONAL PROFILE FORM ────────────────────────────────────── */}
        {activeTab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="space-y-8">

            {/* Avatar Selector Section */}
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-6">
              <h3 className="text-base font-semibold text-white mb-2 flex items-center gap-2">
                <Camera className="w-4 h-4 text-blue-400" />
                Profile Avatar
              </h3>
              <p className="text-xs text-slate-400 mb-4">Upload a custom image to use as your avatar.</p>

              <div className="flex items-center gap-4">
                <div className="relative group">
                  {avatar || customAvatarUrl ? (
                    <img
                      src={customAvatarUrl || avatar}
                      alt="Avatar Preview"
                      className="w-16 h-16 rounded-xl object-cover border-2 border-slate-700"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-slate-800 border-2 border-slate-700 flex items-center justify-center text-slate-500">
                      <UserIcon className="w-6 h-6" />
                    </div>
                  )}
                  {isUploading && (
                    <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center rounded-xl">
                      <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
                    </div>
                  )}
                </div>

                <div className="flex-1">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    disabled={isUploading}
                    className="block w-full max-w-sm text-sm text-slate-400
                      file:mr-4 file:py-2 file:px-4
                      file:rounded-full file:border-0
                      file:text-xs file:font-semibold
                      file:bg-blue-600/20 file:text-blue-400
                      hover:file:bg-blue-600/30
                      cursor-pointer disabled:opacity-50"
                  />
                </div>
              </div>
            </div>

            {/* Cropper Modal */}
            {isCropperOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl flex flex-col overflow-hidden">
                  <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                    <h4 className="text-white font-semibold flex items-center gap-2">
                      <Crop className="w-4 h-4 text-blue-400" />
                      Crop Avatar
                    </h4>
                    <button type="button" onClick={() => setIsCropperOpen(false)} className="text-slate-400 hover:text-white">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="relative w-full h-80 bg-black">
                    <Cropper
                      image={cropImage}
                      crop={crop}
                      zoom={zoom}
                      aspect={1}
                      cropShape="round"
                      showGrid={false}
                      onCropChange={setCrop}
                      onCropComplete={(croppedArea, croppedAreaPixels) => setCroppedAreaPixels(croppedAreaPixels)}
                      onZoomChange={setZoom}
                    />
                  </div>
                  <div className="p-4 bg-slate-900 flex items-center gap-4 border-t border-slate-800">
                    <input
                      type="range"
                      value={zoom}
                      min={1}
                      max={3}
                      step={0.1}
                      aria-labelledby="Zoom"
                      onChange={(e) => setZoom(Number(e.target.value))}
                      className="flex-1 accent-blue-500"
                    />
                    <button
                      type="button"
                      onClick={handleConfirmCrop}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg text-sm"
                    >
                      Apply Crop
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Basic Information Grid */}
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-6 space-y-6">
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-blue-400" />
                Personal Details
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">First Name</label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Alex"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Last Name</label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Customer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center justify-between">
                    <span>Email Address</span>
                    <span className="text-[10px] text-emerald-400 font-normal">Verified via OTP ✓</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={user.email}
                      disabled
                      className="w-full pl-9 pr-3.5 py-2.5 bg-slate-900/60 border border-slate-800 rounded-xl text-sm text-slate-400 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Mobile / Phone Number</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+1 (555) 234-5678"
                      className="w-full pl-9 pr-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {user.role === 'vendor' && (
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">Business / Studio Name</label>
                    <div className="relative">
                      <Building className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Studio Craft Co."
                        className="w-full pl-9 pr-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                )}

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Bio / Description</label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell us a little about your design interests..."
                    className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Submit Action */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="submit"
                disabled={!isDirty || saving}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold text-sm rounded-xl shadow-lg transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /><span>Saving Changes...</span></>
                ) : (
                  <><Save className="w-4 h-4" /><span>Save Profile Details</span></>
                )}
              </button>

              <button
                type="button"
                onClick={onGoToDashboard}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold rounded-xl border border-slate-700 transition-all flex items-center gap-2"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4 text-blue-400" />
              </button>
            </div>
          </form>
        )}

        {/* ── TAB 2: SAVED ADDRESSES ─────────────────────────────────────────── */}
        {activeTab === 'addresses' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">Your Address Book</h3>
                <p className="text-xs text-slate-400">Manage your shipping and billing delivery addresses.</p>
              </div>

              <button
                type="button"
                onClick={() => setIsAddAddressOpen(true)}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl shadow transition-all flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Address</span>
              </button>
            </div>

            {/* Address Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className={`bg-slate-800/60 border rounded-2xl p-5 flex flex-col justify-between transition-all ${
                    addr.isDefault ? 'border-blue-500 shadow-md shadow-blue-500/10' : 'border-slate-700/70'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {addr.title.toLowerCase().includes('work') ? (
                          <Briefcase className="w-4 h-4 text-blue-400" />
                        ) : (
                          <Home className="w-4 h-4 text-blue-400" />
                        )}
                        <span className="font-semibold text-white text-sm">{addr.title}</span>
                      </div>

                      {addr.isDefault ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-500/20 text-blue-300 border border-blue-500/40">
                          DEFAULT ADDRESS
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSetDefaultAddress(addr.id!)}
                          className="text-[11px] text-slate-400 hover:text-blue-400 underline"
                        >
                          Make Default
                        </button>
                      )}
                    </div>

                    <div className="text-xs text-slate-300 space-y-1">
                      <p className="font-medium text-white">{addr.fullName}</p>
                      <p>{addr.streetAddress}{addr.apartmentSuite ? `, ${addr.apartmentSuite}` : ''}</p>
                      <p>{addr.city}, {addr.stateProvince} {addr.postalCode}</p>
                      <p className="text-slate-400">{addr.country}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-700/50 mt-4">
                    <button
                      onClick={() => handleOpenEditAddress(addr)}
                      className="px-3 py-1.5 text-xs text-blue-400 hover:text-blue-300 hover:bg-blue-950/40 rounded-lg transition-colors flex items-center gap-1"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => handleDeleteAddress(addr.id!)}
                      className="px-3 py-1.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded-lg transition-colors flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Add/Edit Address Modal / Drawer */}
            {isAddAddressOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
                  <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
                    <h4 className="text-base font-bold text-white flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-blue-400" />
                      {editingAddressId ? 'Edit Address' : 'Add New Address'}
                    </h4>
                    <button onClick={handleCloseAddressModal} className="text-slate-400 hover:text-white">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleCreateAddress} className="space-y-4 text-xs">
                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Address Label</label>
                      <select
                        value={newAddrTitle}
                        onChange={(e) => setNewAddrTitle(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none"
                      >
                        <option value="Home">Home</option>
                        <option value="Work / Studio">Work / Studio</option>
                        <option value="Billing Address">Billing Address</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Recipient Full Name</label>
                      <input
                        type="text"
                        value={newAddrFullName}
                        onChange={(e) => setNewAddrFullName(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Street Address</label>
                      <input
                        type="text"
                        value={newAddrStreet}
                        onChange={(e) => setNewAddrStreet(e.target.value)}
                        placeholder="123 Main St"
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Apartment / Suite / Building (Optional)</label>
                      <input
                        type="text"
                        value={newAddrApt}
                        onChange={(e) => setNewAddrApt(e.target.value)}
                        placeholder="Apt 4B"
                        className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-300 font-medium mb-1">City</label>
                        <input
                          type="text"
                          value={newAddrCity}
                          onChange={(e) => setNewAddrCity(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-medium mb-1">State / Province</label>
                        <input
                          type="text"
                          value={newAddrState}
                          onChange={(e) => setNewAddrState(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-300 font-medium mb-1">Postal / Zip Code</label>
                        <input
                          type="text"
                          value={newAddrZip}
                          onChange={(e) => setNewAddrZip(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 font-medium mb-1">Country</label>
                        <input
                          type="text"
                          value={newAddrCountry}
                          onChange={(e) => setNewAddrCountry(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none"
                          required
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <input
                        type="checkbox"
                        id="set_default"
                        checked={newAddrIsDefault}
                        onChange={(e) => setNewAddrIsDefault(e.target.checked)}
                        className="rounded border-slate-700 text-blue-600 focus:ring-0"
                      />
                      <label htmlFor="set_default" className="text-slate-300 text-xs cursor-pointer">
                        Set as default shipping address
                      </label>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                      <button
                        type="button"
                        onClick={() => setIsAddAddressOpen(false)}
                        className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-medium"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl"
                      >
                        Save Address
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: SECURITY & PREFERENCES ───────────────────────────────────── */}
        {activeTab === 'security' && (
          <div className="space-y-6">
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Account Security Status
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-900 border border-slate-700/80 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-white">Email Authentication</p>
                    <p className="text-[11px] text-slate-400">Validated via 6-digit Email OTP</p>
                  </div>
                  <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 text-[10px] font-bold rounded-full border border-emerald-500/30">
                    VERIFIED
                  </span>
                </div>

                <div className="p-4 bg-slate-900 border border-slate-700/80 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-white">Account Role</p>
                    <p className="text-[11px] text-slate-400">Permissions tier: {user.role}</p>
                  </div>
                  <span className="px-2.5 py-1 bg-blue-500/20 text-blue-300 text-[10px] font-bold uppercase rounded-full border border-blue-500/30">
                    {user.role}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-semibold text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-blue-400" />
                Notification Preferences
              </h3>

              <div className="space-y-3 text-xs">
                <label className="flex items-center justify-between p-3 bg-slate-900 rounded-xl border border-slate-700/60 cursor-pointer">
                  <span>Receive email alerts for order status & shipping tracking</span>
                  <input type="checkbox" defaultChecked className="rounded border-slate-700 text-blue-600" />
                </label>

                <label className="flex items-center justify-between p-3 bg-slate-900 rounded-xl border border-slate-700/60 cursor-pointer">
                  <span>Receive notifications when AI artwork finishes rendering</span>
                  <input type="checkbox" defaultChecked className="rounded border-slate-700 text-blue-600" />
                </label>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
