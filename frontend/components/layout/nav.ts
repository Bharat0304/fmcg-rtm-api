import { ClipboardList, LayoutDashboard, MapPinned, Package, Route, Store, type LucideIcon } from "lucide-react";

export const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/beat-planner", label: "Beat Planner", icon: Route },
  { href: "/check-in", label: "Store Check-in", icon: MapPinned },
  { href: "/orders", label: "Orders", icon: ClipboardList },
  { href: "/products", label: "Products", icon: Package },
  { href: "/outlets", label: "Outlets", icon: Store },
];
