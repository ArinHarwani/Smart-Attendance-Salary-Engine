# 🚀 FEVER: Smart Attendance & Salary Engine

![Fever Banner](https://img.shields.io/badge/Status-Production%20Ready-success?style=for-the-badge) ![Version](https://img.shields.io/badge/Version-1.0.0-blue?style=for-the-badge)

**FEVER** is an ultra-modern, fully automated **Attendance and Payroll Management System** designed for retail shops, agencies, and small businesses. Built to eliminate payroll headaches, it precisely calculates shift lateness, overtime intervals, mid-month roll-overs, and leaf-deductions—all completely autonomously based on live clock-ins!

---

## ✨ Core Features

### 🏢 Intelligent Kiosk Interface
- **PIN-Secured Clock In/Out**: Staff enter a secure 4-digit PIN to mark their entries securely.
- **Biometric Audit Logs**: The Kiosk silently captures a fast photo upon clock-in and saves it directly to a secure bucket, completely bypassing the need for manual monitoring.

### 💰 Fully Automated Payroll Engine
Say goodbye to manual math! The engine features extreme precision:
- **Interval-Based Penalties**: Charge exactly ₹X for every Y minutes a staff member is late past their grace period!
- **Granular Overtime**: Reward staff with ₹X per Y minutes of overtime securely verified against their shift rules.
- **Mid-Month Manual Adjustments**: Need to start operations on the 21st? Add custom base salary adjustments to easily kickstart their cycle.
- **Leave Operations**: Tracks Sick, Paid, and Unpaid leaves. (Unpaid leaves correctly deduct per-diem wages, while unused paid leaves naturally scale payouts!).

### 👥 Teams & Roles Matrix
Manage complex hierarchies without friction:
- Group personnel into named **Teams** to handle large shifts.
- Categorize employees natively as **Staff** or **Helpers**, giving your dashboard clean segregated analytics.

### 🛡 Admin Command Center
- **Live Monitoring Dashboard**: See exactly who is clocked in, who is on break, and who is absent with real-time dynamic refreshes and visual cues.
- **Time Override & Forgiveness**: Easily override invalid clock-ins with manual actions, maintaining a strict auditable trail.
- **Smart Cleanup**: 1-Click garbage collection natively purges old blob images and DB rows older than customized dates to keep your storage tiers cost-free.

---

## 🛠️ Tech Stack

This project was engineered to be completely serverless edge-ready with an emphasis on low latency:

- **Framework:** Next.js 15 (App Router) + React 19
- **Styling:** Tailwind CSS + Glassmorphic UI Aesthetics
- **Database & Auth:** Supabase (PostgreSQL with RLS)
- **Object Storage:** Supabase Storage (Server-side Role Enforced Pipelines)
- **Deployment:** Vercel

---

## 🚀 Setup & Installation

Want to deploy your own instance of FEVER? Follow these steps:

### 1. Database Configuration
Create a project on [Supabase](https://supabase.com). Take the schema files located inside the `database/` folder and execute them chronologically inside your SQL editor.
1. `schema.sql`
2. `migrate.sql`

Next, head to **Storage** and create a bucket exactly named `audits`. Make it public, or ensure RLS allows uploads!

### 2. Environment Variables
Create a `.env.local` file at the root of the project:
```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```
*(The service role key safely operates behind the Next.js API Routes ensuring your camera uploads never throw bucket access errors).*

### 3. Local Development
Run the project in your local network!
```bash
npm install
npm run dev
```
Open `http://localhost:3000` to start seeing the dashboard. The Kiosk interface is specifically located at **`/kiosk`**.

---

## 📜 License & Credits

Built for precise time orchestration. Open for expansion.

Engineered perfectly by maintaining zero-loss payroll integrity.
