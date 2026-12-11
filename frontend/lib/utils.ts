import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...v: ClassValue[]) => twMerge(clsx(v));

/** Business timezone date (display/query default only; the backend stays authoritative). */
export const BUSINESS_TZ = "Asia/Kolkata";
export const todayInBusinessTz = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: BUSINESS_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export const formatLongDate = () =>
  new Intl.DateTimeFormat("en-IN", { timeZone: BUSINESS_TZ, weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date());

export const formatDistance = (m: number | null) =>
  m === null ? "—" : m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;

export const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s.trim());
