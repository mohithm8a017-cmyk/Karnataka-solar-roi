import { Calculator, FlaskConical, Info, Leaf, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  short: string;
  description: string;
  icon: LucideIcon;
  isActive: (pathname: string) => boolean;
}

export const NAV: NavItem[] = [
  {
    href: "/",
    label: "Calculator",
    short: "Calculator",
    description: "Estimate rooftop solar size, subsidy, payback and 25-year returns.",
    icon: Calculator,
    isActive: (p) => p === "/" || p.startsWith("/results"),
  },
  {
    href: "/methodology",
    label: "Methodology",
    short: "Method",
    description: "Tariffs, export rates, subsidy slabs and every assumption behind the numbers.",
    icon: FlaskConical,
    isActive: (p) => p.startsWith("/methodology"),
  },
  {
    href: "/impact",
    label: "Impact",
    short: "Impact",
    description: "Cumulative modelled capacity, clean energy and CO₂ avoided.",
    icon: Leaf,
    isActive: (p) => p.startsWith("/impact"),
  },
  {
    href: "/information",
    label: "Information",
    short: "Info",
    description: "District guides, privacy notice and disclaimer.",
    icon: Info,
    isActive: (p) => p.startsWith("/information") || p.startsWith("/privacy") || p.startsWith("/disclaimer") || p.startsWith("/solar"),
  },
];
