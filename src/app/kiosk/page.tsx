"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Users, Clock, AlertCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Staff = {
  id: string;
  name: string;
  is_active: boolean;
};

export default function KioskHome() {
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    async function fetchStaff() {
      try {
        const { data, error } = await supabase
          .from("staff")
          .select("id, name, is_active")
          .eq("is_active", true)
          .order("name");

        if (error) throw error;
        setStaffList(data || []);
      } catch (err: any) {
        console.error(err);
        setError("Could not load staff list. Please check your connection.");
      } finally {
        setLoading(false);
      }
    }

    fetchStaff();
  }, []);

  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen flex flex-col p-6 md:p-10 select-none">
      {/* Header */}
      <header className="flex justify-between items-center mb-10">
        <div className="flex items-center space-x-4">
          <div className="p-3 bg-blue-500/20 rounded-xl">
            <Users className="text-blue-400 w-8 h-8" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">
              FEVER <span className="text-blue-400">Kiosk</span>
            </h1>
            <p className="text-slate-400">Tap your name to punch in/out</p>
          </div>
        </div>

        <div className="text-right glass-panel px-6 py-3 rounded-2xl flex items-center space-x-3">
          <Clock className="w-6 h-6 text-slate-300" />
          <div suppressHydrationWarning>
            {mounted ? (
              <>
                <div className="text-2xl font-bold text-white tracking-wider">
                  {currentTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true })}
                </div>
                <div className="text-xs text-slate-400 uppercase tracking-widest font-semibold">
                  {currentTime.toLocaleDateString(undefined, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="text-2xl font-bold text-white tracking-wider">&nbsp;</div>
                <div className="text-xs text-slate-400 uppercase tracking-widest font-semibold">&nbsp;</div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
      ) : error ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="glass-panel p-8 rounded-2xl text-center max-w-md space-y-3">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto" />
            <p className="text-red-400">{error}</p>
          </div>
        </div>
      ) : staffList.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="glass-panel p-10 rounded-3xl text-center max-w-md space-y-4">
            <Users className="w-16 h-16 text-slate-600 mx-auto" />
            <h2 className="text-xl font-bold text-white">No Staff Added Yet</h2>
            <p className="text-slate-400 text-sm">
              Ask the admin to add staff members from the Admin Dashboard before using this kiosk.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex-1 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 content-start">
          {staffList.map((staff) => (
            <Link
              key={staff.id}
              href={`/kiosk/${staff.id}?name=${encodeURIComponent(staff.name)}`}
              className="glass-panel group relative rounded-2xl p-6 flex flex-col items-center justify-center space-y-4 hover:bg-white/5 active:bg-white/10 transition-all border border-white/5 hover:border-blue-500/30 cursor-pointer overflow-hidden transform hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-500/10"
            >
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center group-hover:from-blue-600 group-hover:to-purple-600 transition-all shadow-inner border border-white/10">
                <span className="text-2xl font-bold text-white">
                  {staff.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .substring(0, 2)
                    .toUpperCase()}
                </span>
              </div>
              <h2 className="text-xl font-semibold text-slate-200 group-hover:text-white transition-colors text-center w-full truncate">
                {staff.name}
              </h2>
            </Link>
          ))}
        </div>
      )}

      {/* Footer */}
      {staffList.length > 0 && (
        <div className="mt-8 flex justify-center text-slate-500 text-sm space-x-2">
          <AlertCircle className="w-5 h-5" />
          <span>Camera will capture a photo during Entry and Exit for security.</span>
        </div>
      )}
    </div>
  );
}
