import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[460px] soft-extruded rounded-[28px] p-8 sm:p-10 text-center">
        <div className="mx-auto mb-5 inline-flex items-center justify-center rounded-full soft-recessed px-5 py-2">
          <span className="font-mono text-[15px] font-semibold tracking-[0.08em] text-primary tabular-nums">
            404
          </span>
        </div>

        <h1 className="font-serif text-[32px] leading-[38px] text-on-surface">
          Page Not Found
        </h1>

        <p className="mt-2.5 text-[14px] leading-[20px] text-on-surface-variant">
          The page you are looking for does not exist or may have been
          removed.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center h-11 px-6 rounded-full soft-button-primary text-[14px] font-semibold active:scale-[0.98] transition-all"
          >
            Back to Dashboard
          </Link>
          <Link
            href="/billing"
            className="inline-flex items-center justify-center h-11 px-5 rounded-full soft-extruded text-on-surface text-[14px] font-semibold hover:text-primary active:scale-[0.98] transition-all"
          >
            View Bills
          </Link>
        </div>
      </div>
    </div>
  );
}
