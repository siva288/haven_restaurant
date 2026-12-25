"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { SoftButton } from "@/components/ui/SoftButton";
import { useToast } from "@/components/ui/Toaster";

export interface RestaurantSettingsData {
  restaurantName: string;
  logoUrl: string | null;
  phone: string;
  email: string;
  gstin: string;
  address: string;
}

export function SettingsClient() {
  const router = useRouter();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [loadingSettings, setLoadingSettings] = useState(true);
  const [restaurantName, setRestaurantName] = useState("Haven Restaurant");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [gstin, setGstin] = useState("");
  const [address, setAddress] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadSettings() {
      try {
        const res = await fetch("/api/settings");
        if (!res.ok) return;
        const data = await res.json().catch(() => null);
        if (cancelled || !data?.settings) return;
        setRestaurantName(data.settings.restaurantName || "Haven Restaurant");
        setLogoUrl(data.settings.logoUrl ?? null);
        setPhone(data.settings.phone ?? "");
        setEmail(data.settings.email ?? "");
        setGstin(data.settings.gstin ?? "");
        setAddress(data.settings.address ?? "");
      } finally {
        if (!cancelled) setLoadingSettings(false);
      }
    }
    loadSettings();
    return () => {
      cancelled = true;
    };
  }, []);

  function handleLogoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      showToast({
        variant: "error",
        title: "Unsupported File",
        description: "Please choose a PNG, JPG, or WebP image.",
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast({
        variant: "error",
        title: "Image Too Large",
        description: "Please upload a logo smaller than 2 MB.",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveSettings(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedName = restaurantName.trim();
    const trimmedGstin = gstin.trim().toUpperCase();

    if (!trimmedName) {
      showToast({
        variant: "error",
        title: "Update Failed",
        description: "Restaurant name is required.",
      });
      return;
    }

    if (trimmedGstin && !/^[0-9A-Z]{15}$/.test(trimmedGstin)) {
      showToast({
        variant: "error",
        title: "Update Failed",
        description: "Please enter a valid 15-character GSTIN.",
      });
      return;
    }

    setSavingSettings(true);
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantName: trimmedName,
          logoUrl,
          phone: phone.trim(),
          email: email.trim(),
          gstin: trimmedGstin,
          address: address.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({
          variant: "error",
          title: "Update Failed",
          description:
            typeof data.error === "string"
              ? data.error
              : "Unable to save restaurant settings.",
        });
        return;
      }

      setGstin(trimmedGstin);
      const updatedName = data.settings?.restaurantName ?? trimmedName;
      const updatedLogoUrl = data.settings?.logoUrl ?? logoUrl;
      document.title = `${updatedName}`;
      window.dispatchEvent(
        new CustomEvent("restaurant-settings-updated", {
          detail: {
            restaurantName: updatedName,
            logoUrl: updatedLogoUrl,
          },
        })
      );
      const faviconHref = updatedLogoUrl || `/api/favicon?v=${Date.now()}`;
      document
        .querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="shortcut icon"]')
        .forEach((link) => {
          link.href = faviconHref;
        });
      showToast({
        variant: "success",
        title: "Settings Saved",
        description: "Restaurant profile, contact details, and GSTIN updated.",
      });
      router.refresh();
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to save settings right now.",
      });
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleUpdatePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast({
        variant: "error",
        title: "Update Failed",
        description: "Please fill in all password fields.",
      });
      return;
    }

    if (newPassword.length < 8) {
      showToast({
        variant: "error",
        title: "Update Failed",
        description: "New password must be at least 8 characters.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast({
        variant: "error",
        title: "Update Failed",
        description: "New password and confirmation do not match.",
      });
      return;
    }

    setUpdatingPassword(true);
    try {
      const response = await fetch("/api/auth/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({
          variant: "error",
          title: "Update Failed",
          description:
            typeof data.error === "string"
              ? data.error
              : "Unable to update password.",
        });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast({
        variant: "success",
        title: "Password Updated",
        description: "Your manager sign-in password has been changed.",
      });
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to update password right now.",
      });
    } finally {
      setUpdatingPassword(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section
        aria-labelledby="profile-heading"
        className="lg:col-span-6 soft-extruded rounded-[32px] p-6 sm:p-8"
      >
        <div className="mb-6">
          <h2
            id="profile-heading"
            className="text-[18px] font-semibold leading-[26px] text-on-surface"
          >
            Restaurant Profile
          </h2>
          <p className="mt-1 text-[13px] leading-[18px] text-on-surface-variant">
            Displayed on receipts, QR menus, and the staff header.
          </p>
        </div>

        {loadingSettings ? (
          <div className="space-y-4 py-2">
            <div className="h-20 rounded-[24px] soft-recessed opacity-60 animate-pulse" />
            <div className="h-12 rounded-full soft-recessed opacity-50 animate-pulse" />
            <div className="h-12 rounded-full soft-recessed opacity-40 animate-pulse" />
            <div className="h-24 rounded-[20px] soft-recessed opacity-40 animate-pulse" />
          </div>
        ) : (
          <form onSubmit={handleSaveSettings} noValidate className="space-y-5">
            <div className="flex flex-wrap items-center gap-4">
              <div className="w-20 h-20 rounded-full soft-extruded flex items-center justify-center overflow-hidden shrink-0">
                {logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoUrl}
                    alt="Restaurant logo preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 32 32"
                    fill="none"
                    className="w-9 h-9 text-primary"
                  >
                    <path
                      d="M16 26C16 18.5 11.5 12.5 6.5 9.5M16 26C16 18.5 20.5 12.5 25.5 9.5M16 26V7"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M16 7C14.3 7 13 8.3 13 10C13 11.7 14.3 13 16 13C17.7 13 19 11.7 19 10C19 8.3 17.7 7 16 7Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                  </svg>
                )}
              </div>

              <div className="space-y-2">
                <div>
                  <p className="text-[14px] font-semibold text-on-surface">
                    Restaurant Logo
                  </p>
                  <p className="text-[12px] text-on-surface-variant">
                    Square PNG or JPG, at least 400x400px.
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  id="restaurant-logo-input"
                  name="logo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoChange}
                  className="hidden"
                />

                <SoftButton
                  variant="secondary"
                  onClick={() => fileInputRef.current?.click()}
                  className="!h-10 !px-4 !text-[13px]"
                  icon={
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-4 h-4"
                    >
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="17 8 12 3 7 8" />
                      <line x1="12" x2="12" y1="3" y2="15" />
                    </svg>
                  }
                >
                  Upload New Logo
                </SoftButton>
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-name"
                className="block text-[14px] font-semibold text-on-surface mb-2"
              >
                Restaurant Name
              </label>
              <div className="soft-recessed rounded-full flex items-center px-5 h-12 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
                <input
                  id="settings-name"
                  type="text"
                  maxLength={150}
                  value={restaurantName}
                  onChange={(e) => setRestaurantName(e.target.value)}
                  placeholder="Haven Restaurant"
                  className="w-full bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-phone"
                className="block text-[14px] font-semibold text-on-surface mb-2"
              >
                Phone Number
              </label>
              <div className="soft-recessed rounded-full flex items-center gap-3 px-4 h-12 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-[18px] h-[18px] text-outline shrink-0"
                >
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <input
                  id="settings-phone"
                  type="tel"
                  maxLength={40}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-transparent font-mono tabular-nums text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-email"
                className="block text-[14px] font-semibold text-on-surface mb-2"
              >
                Email
              </label>
              <div className="soft-recessed rounded-full flex items-center gap-3 px-4 h-12 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-[18px] h-[18px] text-outline shrink-0"
                >
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <input
                  id="settings-email"
                  type="email"
                  maxLength={255}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="hello@havenrestaurant.com"
                  className="w-full bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-gstin"
                className="block text-[14px] font-semibold text-on-surface mb-2"
              >
                GSTIN
              </label>
              <div className="soft-recessed rounded-full flex items-center gap-3 px-4 h-12 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-[18px] h-[18px] text-outline shrink-0"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" x2="8" y1="13" y2="13" />
                  <line x1="16" x2="8" y1="17" y2="17" />
                </svg>
                <input
                  id="settings-gstin"
                  type="text"
                  maxLength={15}
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="27AABCU9603R1ZM"
                  className="w-full bg-transparent font-mono uppercase text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-address"
                className="block text-[14px] font-semibold text-on-surface mb-2"
              >
                Address
              </label>
              <div className="soft-recessed rounded-[20px] p-4 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
                <textarea
                  id="settings-address"
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="418 MG Road, Indiranagar, Bengaluru 560038"
                  className="w-full bg-transparent text-[14px] leading-[22px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none resize-y"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <SoftButton
                type="submit"
                variant="primary"
                loading={savingSettings}
                loadingText="Saving..."
                icon={
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-4 h-4"
                  >
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                    <polyline points="17 21 17 13 7 13 7 21" />
                    <polyline points="7 3 7 8 15 8" />
                  </svg>
                }
              >
                Save Restaurant Settings
              </SoftButton>
            </div>
          </form>
        )}
      </section>

      <section
        aria-labelledby="security-heading"
        className="lg:col-span-6 soft-extruded rounded-[32px] p-6 sm:p-8"
      >
        <div className="mb-6">
          <h2
            id="security-heading"
            className="text-[18px] font-semibold leading-[26px] text-on-surface"
          >
            Security &amp; Password
          </h2>
          <p className="mt-1 text-[13px] leading-[18px] text-on-surface-variant">
            Change the manager login password for this location.
          </p>
        </div>

        <form onSubmit={handleUpdatePassword} noValidate className="space-y-5">
          <input
            type="text"
            name="username"
            autoComplete="username"
            value={email || restaurantName}
            readOnly
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
          />
          <div>
            <label
              htmlFor="current-password"
              className="block text-[14px] font-semibold text-on-surface mb-2"
            >
              Current Password
            </label>
            <div className="soft-recessed rounded-full flex items-center gap-3 px-4 h-12 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-[18px] h-[18px] text-outline shrink-0"
              >
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <input
                id="current-password"
                type={showCurrentPassword ? "text" : "password"}
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword((p) => !p)}
                aria-label={
                  showCurrentPassword
                    ? "Hide current password"
                    : "Show current password"
                }
                className="text-outline hover:text-on-surface p-1 rounded-full cursor-pointer"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-[18px] h-[18px]"
                >
                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-password"
              className="block text-[14px] font-semibold text-on-surface mb-2"
            >
              New Password
            </label>
            <div className="soft-recessed rounded-full flex items-center gap-3 px-4 h-12 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-[18px] h-[18px] text-outline shrink-0"
              >
                <circle cx="7.5" cy="15.5" r="5.5" />
                <path d="m21 2-9.6 9.6" />
                <path d="m15.5 7.5 3 3L22 7l-3-3" />
              </svg>
              <input
                id="new-password"
                type={showNewPassword ? "text" : "password"}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((p) => !p)}
                aria-label={
                  showNewPassword ? "Hide new password" : "Show new password"
                }
                className="text-outline hover:text-on-surface p-1 rounded-full cursor-pointer"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-[18px] h-[18px]"
                >
                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="block text-[14px] font-semibold text-on-surface mb-2"
            >
              Confirm New Password
            </label>
            <div className="soft-recessed rounded-full flex items-center gap-3 px-4 h-12 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-[18px] h-[18px] text-outline shrink-0"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full bg-transparent text-[14px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <SoftButton
              type="submit"
              variant="secondary"
              loading={updatingPassword}
              loadingText="Updating..."
              icon={
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                >
                  <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                  <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                  <path d="M16 16h5v5" />
                </svg>
              }
            >
              Update Password
            </SoftButton>
          </div>
        </form>
      </section>
    </div>
  );
}
