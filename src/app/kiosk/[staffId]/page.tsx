"use client";

import { useEffect, useRef, useState, use, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Camera, CheckCircle, Loader2, Lock, Unlock, AlertCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Props = {
  params: Promise<{ staffId: string }>;
};

export default function KioskAction({ params }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const staffName = searchParams.get("name") || "Staff Member";

  const resolvedParams = use(params);
  const staffId = resolvedParams.staffId;

  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [lastAction, setLastAction] = useState<string | null>(null);
  const [loadingState, setLoadingState] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Initialize camera
  useEffect(() => {
    let cancelled = false;

    async function setupCamera() {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCameraError("Camera API not available. Use HTTPS or localhost.");
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          // Explicitly play and wait
          try {
            await videoRef.current.play();
          } catch (_) {
            // play() may throw if interrupted, that's okay
          }
          // Give the video element a moment to start producing frames
          await new Promise((r) => setTimeout(r, 500));
          if (!cancelled) setCameraReady(true);
        }
      } catch (err: any) {
        if (cancelled) return;
        console.error("Camera setup error:", err);
        if (err.name === "NotAllowedError") {
          setCameraError("Camera permission denied. Tap the address bar → allow camera.");
        } else if (err.name === "NotFoundError") {
          setCameraError("No camera found on this device.");
        } else if (err.name === "NotReadableError") {
          setCameraError("Camera is in use by another app. Close other apps and refresh.");
        } else {
          setCameraError("Camera error: " + err.message);
        }
      }
    }

    setupCamera();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Fetch last action
  useEffect(() => {
    async function fetchLastAction() {
      try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const { data, error } = await supabase
          .from("attendance_logs")
          .select("action")
          .eq("staff_id", staffId)
          .gte("timestamp", today.toISOString())
          .order("timestamp", { ascending: false })
          .limit(1);

        if (error) throw error;
        setLastAction(data && data.length > 0 ? data[0].action : null);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingState(false);
      }
    }
    fetchLastAction();
  }, [staffId]);

  const handlePinInput = (num: number) => {
    if (pin.length < 4) {
      setPin((prev) => prev + num);
      setErrorMsg("");
    }
  };

  const clearPin = () => setPin("");

  const getNextAllowedActions = (): string[] => {
    if (lastAction === null) return ["ENTRY"];
    switch (lastAction) {
      case "ENTRY": return ["BREAK_OUT", "EXIT"];
      case "BREAK_OUT": return ["BREAK_IN"];
      case "BREAK_IN": return ["BREAK_OUT", "EXIT"];
      case "EXIT": return ["ENTRY"];
      default: return ["ENTRY"];
    }
  };

  const requiresPin = (action: string) => action === "ENTRY" || action === "EXIT";
  const requiresPhoto = (action: string) => action === "ENTRY" || action === "EXIT";

  const capturePhoto = useCallback(async (): Promise<string> => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !cameraReady) {
      console.warn("Camera not ready for capture");
      return "";
    }

    try {
      // Make sure video is actually playing and has frames
      if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
        console.warn("Video not ready, readyState:", video.readyState);
        // Wait a bit and retry once
        await new Promise((r) => setTimeout(r, 1000));
        if (video.videoWidth === 0) {
          console.warn("Video still not producing frames");
          return "";
        }
      }

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return "";

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      // Verify the canvas is not blank (all black)
      const sample = ctx.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data;
      if (sample[0] === 0 && sample[1] === 0 && sample[2] === 0) {
        console.warn("Canvas appears blank, retrying...");
        await new Promise((r) => setTimeout(r, 500));
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      }

      const imageBase64 = canvas.toDataURL("image/jpeg", 0.85);

      const res = await fetch("/api/upload", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ imageBase64, staffId }),
      });

      if (!res.ok) {
        const err = await res.json();
        console.error("Upload route error:", err.error);
        return "";
      }

      const { url } = await res.json();
      return url || "";
    } catch (err) {
      console.error("Photo capture exception:", err);
      return "";
    }
  }, [cameraReady, staffId]);

  const logAction = async (action: string) => {
    if (requiresPin(action) && pin.length !== 4) {
      setErrorMsg("Please enter your 4-digit PIN for Entry/Exit.");
      return;
    }

    const allowed = getNextAllowedActions();
    if (!allowed.includes(action)) {
      const labels: Record<string, string> = { ENTRY: "Entry", BREAK_OUT: "Break Out", BREAK_IN: "Break In", EXIT: "Exit" };
      setErrorMsg(`Cannot do "${labels[action]}" now. Allowed: ${allowed.map((a) => labels[a]).join(", ")}.`);
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      // 1. Verify PIN
      if (requiresPin(action)) {
        const { data: staffData, error: staffErr } = await supabase
          .from("staff")
          .select("pin_hash")
          .eq("id", staffId)
          .single();

        if (staffErr || !staffData) throw new Error("Staff member not found.");
        if (staffData.pin_hash !== pin) throw new Error("Incorrect PIN. Please try again.");
      }

      // 2. For Entry/Exit: show 5-sec countdown, then capture
      let photoUrl = "";
      if (requiresPhoto(action) && cameraReady) {
        setLoading(false); // Let user see themselves
        // Countdown 5→1
        for (let i = 5; i >= 1; i--) {
          setCountdown(i);
          await new Promise((r) => setTimeout(r, 1000));
        }
        setCountdown(null);
        setLoading(true);
        photoUrl = await capturePhoto();
      }

      // 3. Insert log
      const { error: logErr } = await supabase.from("attendance_logs").insert([
        { staff_id: staffId, action, photo_url: photoUrl },
      ]);

      if (logErr) throw logErr;

      const labels: Record<string, string> = { ENTRY: "Entry", BREAK_OUT: "Break Out", BREAK_IN: "Break In", EXIT: "Exit" };
      const photoNote = requiresPhoto(action)
        ? photoUrl ? " · Photo captured ✓" : " · No photo (camera issue)"
        : "";
      setSuccessMsg(`${labels[action]} logged!${photoNote}`);
      setTimeout(() => router.push("/kiosk"), 2500);
    } catch (err: any) {
      setErrorMsg(err.message || "An error occurred.");
      setPin("");
      setCountdown(null);
    } finally {
      setLoading(false);
    }
  };

  if (successMsg) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="glass-panel p-12 rounded-3xl flex flex-col items-center max-w-md w-full text-center space-y-6">
          <CheckCircle className="w-24 h-24 text-green-400 animate-pulse" />
          <h1 className="text-2xl font-bold text-white">{successMsg}</h1>
          <p className="text-slate-400">Returning to home...</p>
        </div>
      </div>
    );
  }

  const actionConfigs = [
    { action: "ENTRY", label: "Entry / Clock In", desc: "Start of your shift", pinRequired: true, bgColor: "bg-green-500/20", dotColor: "bg-green-400", borderHover: "hover:border-green-500/50" },
    { action: "BREAK_OUT", label: "Break Out", desc: "Going for break (no PIN)", pinRequired: false, bgColor: "bg-amber-500/20", dotColor: "bg-amber-400", borderHover: "hover:border-amber-500/50" },
    { action: "BREAK_IN", label: "Break In", desc: "Back from break (no PIN)", pinRequired: false, bgColor: "bg-blue-500/20", dotColor: "bg-blue-400", borderHover: "hover:border-blue-500/50" },
    { action: "EXIT", label: "Exit / Clock Out", desc: "End of day", pinRequired: true, bgColor: "bg-red-500/20", dotColor: "bg-red-400", borderHover: "hover:border-red-500/50" },
  ];

  const allowedActions = getNextAllowedActions();

  return (
    <div className="min-h-screen flex flex-col md:flex-row p-6 md:p-10 gap-8">
      {/* Left: PIN + Camera */}
      <div className="flex-1 flex flex-col space-y-6 max-w-md mx-auto md:mx-0">
        <button onClick={() => router.push("/kiosk")} className="flex items-center text-slate-400 hover:text-white transition-colors self-start pb-4">
          <ArrowLeft className="w-5 h-5 mr-2" /> Back to Staff List
        </button>

        <div className="glass-panel p-8 rounded-3xl relative overflow-hidden flex flex-col items-center">
          <h2 className="text-2xl font-bold text-white mb-2">{staffName}</h2>
          <p className="text-slate-400 text-sm mb-6 text-center">PIN required for Entry & Exit only.</p>

          {/* Camera preview */}
          <div className="w-36 h-36 rounded-full overflow-hidden mb-3 relative border-2 border-slate-700 bg-slate-800">
            {!cameraReady && !cameraError && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Camera className="w-8 h-8 text-slate-500 animate-pulse" />
              </div>
            )}
            {cameraError && (
              <div className="absolute inset-0 flex items-center justify-center bg-red-900/30">
                <AlertCircle className="w-8 h-8 text-red-400" />
              </div>
            )}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${cameraReady ? "opacity-100" : "opacity-0"} transition-opacity`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Countdown overlay */}
            {countdown !== null && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                <div className="text-5xl font-black text-white animate-ping">{countdown}</div>
              </div>
            )}
          </div>

          {/* Camera status */}
          {cameraError ? (
            <p className="text-[11px] text-red-400 mb-4 text-center px-4">{cameraError}</p>
          ) : cameraReady ? (
            <p className="text-[11px] text-green-400/60 mb-4">Camera ready ✓</p>
          ) : (
            <p className="text-[11px] text-slate-500 mb-4 animate-pulse">Starting camera...</p>
          )}

          {countdown !== null && (
            <p className="text-sm text-cyan-400 font-semibold mb-4 animate-pulse">
              Hold still — capturing in {countdown}...
            </p>
          )}

          {/* PIN dots */}
          <div className="flex space-x-4 mb-8">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className={`w-4 h-4 rounded-full transition-all ${
                  i < pin.length ? "bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.8)] scale-125" : "bg-slate-700"
                }`}
              />
            ))}
          </div>

          {/* Keypad */}
          <div className="grid grid-cols-3 gap-4 w-full">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <button key={num} onClick={() => handlePinInput(num)} disabled={loading || countdown !== null} className="p-4 rounded-xl text-xl font-bold bg-white/5 hover:bg-white/10 active:bg-blue-500/20 border border-white/5 transition-all text-white disabled:opacity-50 active:scale-95">
                {num}
              </button>
            ))}
            <button onClick={clearPin} disabled={loading || countdown !== null} className="p-4 rounded-xl text-sm font-bold bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all disabled:opacity-50">CLEAR</button>
            <button onClick={() => handlePinInput(0)} disabled={loading || countdown !== null} className="p-4 rounded-xl text-xl font-bold bg-white/5 hover:bg-white/10 active:bg-blue-500/20 border border-white/5 transition-all text-white disabled:opacity-50 active:scale-95">0</button>
            <div />
          </div>

          {errorMsg && (
            <div className="mt-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center w-full">{errorMsg}</div>
          )}
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex-1 flex flex-col justify-center space-y-4 max-w-lg mx-auto w-full md:mx-0 relative">
        <h3 className="text-xl font-semibold text-slate-300 mb-2 pl-2">Select Action</h3>

        {loadingState ? (
          <div className="glass-panel p-8 rounded-2xl flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
          </div>
        ) : (
          actionConfigs.map(({ action, label, desc, pinRequired, bgColor, dotColor, borderHover }) => {
            const isAllowed = allowedActions.includes(action);
            return (
              <button
                key={action}
                onClick={() => logAction(action)}
                disabled={loading || !isAllowed || countdown !== null}
                className={`glass-panel p-6 rounded-2xl flex items-center group relative overflow-hidden transition-all active:scale-[0.98] ${
                  isAllowed ? `${borderHover} hover:shadow-[0_0_30px_-5px]` : "opacity-30 cursor-not-allowed"
                }`}
              >
                <div className={`w-12 h-12 rounded-full ${bgColor} flex items-center justify-center mr-4 group-hover:scale-110 transition-transform`}>
                  <div className={`w-4 h-4 rounded-full ${dotColor} shadow-[0_0_10px_rgba(0,0,0,0.3)]`} />
                </div>
                <div className="text-left flex-1">
                  <h4 className="text-xl font-bold text-white flex items-center space-x-2">
                    <span>{label}</span>
                    {pinRequired ? <Lock className="w-4 h-4 text-slate-500" /> : <Unlock className="w-4 h-4 text-green-500/50" />}
                  </h4>
                  <p className="text-slate-400 text-sm">{desc}</p>
                </div>
                {!isAllowed && <span className="text-xs text-slate-600 absolute right-4 top-4">Locked</span>}
              </button>
            );
          })
        )}

        {loading && (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center flex-col">
            <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
            <p className="text-white font-semibold text-lg">Logging...</p>
          </div>
        )}
      </div>
    </div>
  );
}
