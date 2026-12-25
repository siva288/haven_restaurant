"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SoftButton } from "@/components/ui/SoftButton";
import { useToast } from "@/components/ui/Toaster";

export function LoginForm() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      showToast({
        variant: "error",
        title: "Missing Credentials",
        description: "Please enter both your staff email and password.",
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      showToast({
        variant: "error",
        title: "Invalid Email",
        description: "Please enter a valid staff email address.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({
          variant: "error",
          title: "Sign In Failed",
          description:
            typeof data.error === "string"
              ? data.error
              : "Invalid staff email or password.",
        });
        return;
      }

      showToast({
        variant: "success",
        title: "Signed In",
        description: data.user?.fullName
          ? `Welcome back, ${data.user.fullName}.`
          : "Welcome to Haven Restaurant service.",
      });
      router.push("/");
      router.refresh();
    } catch {
      showToast({
        variant: "error",
        title: "Connection Error",
        description: "Unable to reach the server. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div>
        <label
          htmlFor="staff-email"
          className="block text-[14px] font-semibold leading-[20px] tracking-[0.1px] text-on-surface mb-2"
        >
          Staff Email
        </label>
        <div className="soft-recessed rounded-full flex items-center gap-3 px-4 h-12 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow duration-150">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-[18px] h-[18px] text-outline shrink-0"
          >
            <rect width="20" height="16" x="2" y="4" rx="2" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
          <input
            id="staff-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="marco.rossi@havenrestaurant.com"
            className="w-full bg-transparent text-[14px] leading-[20px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="staff-password"
          className="block text-[14px] font-semibold leading-[20px] tracking-[0.1px] text-on-surface mb-2"
        >
          Password
        </label>
        <div className="soft-recessed rounded-full flex items-center gap-3 px-4 h-12 focus-within:ring-2 focus-within:ring-primary/25 transition-shadow duration-150">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-[18px] h-[18px] text-outline shrink-0"
          >
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <input
            id="staff-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            className="w-full bg-transparent text-[14px] leading-[20px] text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="text-outline hover:text-on-surface transition-colors duration-150 p-1 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 cursor-pointer"
          >
            {showPassword ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-[18px] h-[18px]"
              >
                <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                <line x1="2" x2="22" y1="2" y2="22" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-[18px] h-[18px]"
              >
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <SoftButton
        type="submit"
        fullWidth
        loading={isSubmitting}
        loadingText="Signing In..."
        className="mt-2"
        icon={
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-[18px] h-[18px]"
          >
            <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
            <polyline points="10 17 15 12 10 7" />
            <line x1="15" x2="3" y1="12" y2="12" />
          </svg>
        }
      >
        Sign In to Service
      </SoftButton>
    </form>
  );
}
