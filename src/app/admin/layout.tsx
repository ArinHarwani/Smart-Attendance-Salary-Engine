import type { Metadata } from "next";
import AdminNav from "@/components/AdminNav";

export const metadata: Metadata = {
  title: "FEVER Admin - Dashboard",
  description: "Admin panel for FEVER Shop Attendance & Payroll System",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <AdminNav />
      {/* Push content right on desktop to make room for sidebar */}
      <div className="md:ml-56">
        {children}
      </div>
    </div>
  );
}
