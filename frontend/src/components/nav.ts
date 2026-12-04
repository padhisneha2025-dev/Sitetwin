import {
  AlertTriangle,
  Bell,
  Building2,
  CalendarRange,
  Calculator,
  CloudSun,
  LayoutDashboard,
  MessageSquare,
  ScanLine,
  Settings,
  ShieldAlert,
} from "lucide-react";

export type NavKey =
  | "dashboard"
  | "planner"
  | "valuation"
  | "weather"
  | "crack"
  | "safety"
  | "daily"
  | "chat"
  | "gantt"
  | "risk"
  | "settings";

export const NAV_ITEMS: { key: NavKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "planner", label: "Construction Planner", icon: Calculator },
  { key: "valuation", label: "Property Valuation", icon: Building2 },
  { key: "weather", label: "Weather Advisory", icon: CloudSun },
  { key: "crack", label: "Crack Observation", icon: ScanLine },
  { key: "safety", label: "Safety Check", icon: ShieldAlert },
  { key: "daily", label: "Daily Site Assistant", icon: AlertTriangle },
  { key: "gantt", label: "Schedule (Gantt)", icon: CalendarRange },
  { key: "chat", label: "Construction Chatbot", icon: MessageSquare },
  { key: "risk", label: "Risk Register", icon: Bell },
  { key: "settings", label: "Settings", icon: Settings },
];
