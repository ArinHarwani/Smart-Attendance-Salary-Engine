"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Users,
  CalendarOff,
  BarChart3,
  ClipboardList,
  Activity,
  PenLine,
  Settings,
  ShieldCheck,
  Network,
} from "lucide-react";

const navItems = [
  { href: "/admin", icon: Home, label: "Dashboard" },
  { href: "/admin/staff", icon: Users, label: "Staff" },
  { href: "/admin/teams", icon: Network, label: "Teams" },
  { href: "/admin/leaves", icon: CalendarOff, label: "Leaves" },
  { href: "/admin/payroll", icon: BarChart3, label: "Payroll" },
  { href: "/admin/reports", icon: ClipboardList, label: "Reports" },
  { href: "/admin/activity", icon: Activity, label: "Activity" },
  { href: "/admin/override", icon: PenLine, label: "Override" },
  { href: "/admin/settings", icon: Settings, label: "Settings" },
];

export default function AdminNav() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-56 bg-slate-900/80 backdrop-blur-xl border-r border-white/5 flex-col z-50">
        {/* Brand */}
        <div className="px-5 py-6 flex items-center space-x-3 border-b border-white/5">
          <div className="p-2 bg-purple-500/20 rounded-xl">
            <ShieldCheck className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight">FEVER</h1>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest">Admin Panel</p>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center space-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive(item.href)
                  ? "bg-blue-500/15 text-blue-400 border border-blue-500/20"
                  : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
              }`}
            >
              <item.icon className="w-4.5 h-4.5" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-white/5">
          <Link
            href="/kiosk"
            className="text-xs text-slate-600 hover:text-slate-400 transition"
          >
            → Open Kiosk View
          </Link>
        </div>
      </aside>

      {/* Mobile Bottom Navigation — Scrollable to show all items */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 backdrop-blur-xl bg-slate-900/90 border-t border-white/5 md:hidden">
        <div className="flex items-center overflow-x-auto hide-scrollbar py-2 px-3 gap-2 snap-x">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-shrink-0 flex flex-col items-center py-1.5 px-3 rounded-xl transition-all snap-start min-w-[72px] ${
                isActive(item.href)
                  ? "text-blue-400 bg-blue-500/10"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] mt-1 font-medium">{item.label}</span>
            </Link>
          ))}
          
          <div className="w-[1px] h-8 bg-white/10 flex-shrink-0 mx-1" />

          {/* Kiosk link appended to the horizontal mobile bar */}
          <Link
            href="/kiosk"
            className="flex-shrink-0 flex flex-col items-center py-1.5 px-3 rounded-xl transition-all snap-start min-w-[72px] text-purple-400 bg-purple-500/10 border border-purple-500/20"
          >
            <ShieldCheck className="w-5 h-5" />
            <span className="text-[10px] mt-1 font-medium">Kiosk</span>
          </Link>
        </div>
      </nav>
    </>
  );
}
