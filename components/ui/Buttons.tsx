"use client";

import { useBooking } from "@/components/booking/BookingContext";
import type { FounderId } from "@/content/site";

type Size = "sm" | "md" | "lg";
const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-6 text-[0.95rem]",
  lg: "h-14 px-8 text-base",
};

/** Gold-outlined primary CTA with foil sheen. Opens the booking flow. */
export function LetsTalkButton({
  size = "md",
  label = "Let's talk",
  className = "",
  founder,
}: {
  size?: Size;
  label?: string;
  className?: string;
  founder?: FounderId;
}) {
  const { open } = useBooking();
  return (
    <button
      type="button"
      onClick={() => open(founder)}
      className={`sheen group inline-flex items-center gap-2 rounded-full border border-gold/60 bg-ink/40 font-medium text-gold-light transition-colors duration-300 hover:border-gold-light hover:bg-gold/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${sizes[size]} ${className}`}
    >
      {label}
      <span
        aria-hidden
        className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
      >
        ↗
      </span>
    </button>
  );
}

/** Solid foil button, for the single most important action on a screen. */
export function FoilButton({
  children,
  size = "md",
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { size?: Size }) {
  return (
    <button
      {...rest}
      className={`sheen bg-foil inline-flex items-center justify-center gap-2 rounded-full font-semibold text-ink shadow-[0_8px_30px_-10px_rgba(212,169,79,0.6)] transition-[filter,transform] duration-300 hover:brightness-110 active:scale-[0.98] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
}
