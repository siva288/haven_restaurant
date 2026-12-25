import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/login/LoginForm";
import { getRestaurantProfile } from "@/lib/settings";

async function LoginCardHeader() {
  const profile = await getRestaurantProfile();

  return (
    <div className="flex flex-col items-center text-center mb-7">
      <div className="w-16 h-16 rounded-full soft-extruded flex items-center justify-center mb-5 overflow-hidden">
        {profile.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.logoUrl}
            alt={profile.restaurantName}
            className="w-full h-full object-cover"
          />
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 32 32"
            fill="none"
            className="w-8 h-8 text-primary"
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
            <path
              d="M9.5 15.5C7.8 15.1 6.5 16 6.2 17.5C7.9 18 9.4 17.1 9.5 15.5ZM22.5 15.5C24.2 15.1 25.5 16 25.8 17.5C24.1 18 22.6 17.1 22.5 15.5ZM11.2 20.8C9.7 20.5 8.5 21.3 8.2 22.7C9.8 23.1 11 22.3 11.2 20.8ZM20.8 20.8C22.3 20.5 23.5 21.3 23.8 22.7C22.2 23.1 21 22.3 20.8 20.8Z"
              fill="currentColor"
              fillOpacity="0.2"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>

      <h1
        id="login-heading"
        className="font-serif text-[34px] leading-[40px] tracking-[-0.25px] text-on-surface font-normal"
      >
        {profile.restaurantName}
      </h1>
      <p className="mt-2 text-[14px] leading-[20px] text-on-surface-variant max-w-[290px]">
        Sign in to manage dining room tables, menus, and kitchen service.
      </p>
    </div>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getRestaurantProfile();
  return { title: profile.restaurantName };
}

export default function LoginPage() {
  return (
    <main className="relative min-h-screen w-full flex items-center justify-center px-4 py-8 overflow-hidden bg-surface">
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-cover bg-center select-none pointer-events-none"
        style={{ backgroundImage: "url('/images/login-bg.png')" }}
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#E7EEFC]/35 pointer-events-none"
      />

      <section
        aria-labelledby="login-heading"
        className="relative z-10 w-full max-w-[420px] soft-extruded rounded-[32px] px-7 py-9 sm:px-9 sm:py-10"
      >
        <Suspense
          fallback={
            <div className="flex flex-col items-center text-center mb-7">
              <div className="w-16 h-16 rounded-full soft-extruded mb-5" />
              <h1
                id="login-heading"
                className="font-serif text-[34px] leading-[40px] tracking-[-0.25px] text-on-surface font-normal"
              >
                Haven Restaurant
              </h1>
              <p className="mt-2 text-[14px] leading-[20px] text-on-surface-variant max-w-[290px]">
                Sign in to manage dining room tables, menus, and kitchen
                service.
              </p>
            </div>
          }
        >
          <LoginCardHeader />
        </Suspense>

        <LoginForm />
      </section>
    </main>
  );
}
