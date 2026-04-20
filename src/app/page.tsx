import Link from "next/link";
import { Store, ShieldCheck } from "lucide-react";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <div className="glass-panel p-8 md:p-12 rounded-3xl max-w-2xl w-full flex flex-col items-center space-y-8 relative overflow-hidden">
        
        {/* Decorative background glow */}
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-blue-500 rounded-full blur-[80px] opacity-40"></div>
        <div className="absolute bottom-1/4 right-1/4 w-32 h-32 bg-purple-500 rounded-full blur-[80px] opacity-40"></div>

        <div className="z-10 text-center space-y-4">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent drop-shadow-sm">
            FEVER
          </h1>
          <p className="text-slate-300 text-lg font-medium">Shop Management & Attendance</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full z-10 mt-8">
          <Link 
            href="/kiosk" 
            className="group relative overflow-hidden rounded-2xl glass-panel p-8 flex flex-col items-center justify-center space-y-4 border border-white/10 hover:border-blue-400/50 transition-all duration-300 hover:shadow-[0_0_30px_-5px_rgba(59,130,246,0.3)] hover:-translate-y-1"
          >
            <div className="p-4 bg-blue-500/10 rounded-full group-hover:bg-blue-500/20 group-hover:scale-110 transition-all duration-300">
              <Store className="w-10 h-10 text-blue-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Shop Kiosk</h2>
              <p className="text-sm text-slate-400 mt-2">Tablet attendance portal</p>
            </div>
          </Link>

          <Link 
            href="/admin" 
            className="group relative overflow-hidden rounded-2xl glass-panel p-8 flex flex-col items-center justify-center space-y-4 border border-white/10 hover:border-purple-400/50 transition-all duration-300 hover:shadow-[0_0_30px_-5px_rgba(168,85,247,0.3)] hover:-translate-y-1"
          >
            <div className="p-4 bg-purple-500/10 rounded-full group-hover:bg-purple-500/20 group-hover:scale-110 transition-all duration-300">
              <ShieldCheck className="w-10 h-10 text-purple-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Admin Dashboard</h2>
              <p className="text-sm text-slate-400 mt-2">Owner's mobile view</p>
            </div>
          </Link>
        </div>
      </div>
    </main>
  );
}
