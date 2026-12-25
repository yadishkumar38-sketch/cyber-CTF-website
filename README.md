# CyberNove CTF Platform

> **Team Name:** CyberNove  
> **Application Name:** CyberNove CTF  
> **Tagline:** Think. Exploit. Capture. Conquer.  
> **Theme:** Dark Navy (`#060913`) · Neon Green (`#00FF88`) · Electric Cyan (`#00F0FF`)

CyberNove CTF is a complete, production-grade cybersecurity Capture The Flag (CTF) platform built for competitive tournaments, university/company hackathons, and individual security training.

It features a dark hacker aesthetic, full role-based access control, an administrative command center for non-technical challenge deployment, real-time live scoreboards, HMAC-SHA256 salted flag verification, and mobile-friendly responsive layouts for phones, tablets, and laptops.

---

## 1. Quick Start (Windows PowerShell)

Run these copy-and-paste commands in PowerShell inside the `cybernove-ctf` folder:

### A. One-Time Setup & Seed
```powershell
# 1. Install root dependencies
npm install

# 2. Install server & client packages
cd server ; npm install ; cd ../client ; npm install ; cd ..

# 3. Synchronize database and seed challenges & default admin
cd server
npm run prisma:push
npm run seed
cd ..
```

### B. Run Development Mode (Vite + Express)
```powershell
# From the cybernove-ctf root directory:
npm run dev
```
- **Player Website & Admin UI:** `http://localhost:5173`
- **Backend Core API:** `http://localhost:5000/api`
- **Health Check Endpoint:** `http://localhost:5000/api/health`

### C. Run Unified Production Server (Single Port)
```powershell
# From the cybernove-ctf root directory:
npm run build
npm start
```
The entire application (frontend + backend API + attachments) will run unified on `http://localhost:5000`.

---

## 2. Test from Your Mobile Phone or Tablet (Local Wi-Fi)

The Vite dev server and unified production server are configured with `host: true` (listening on `0.0.0.0`).

1. Find your laptop's local IPv4 address in PowerShell:
   ```powershell
   ipconfig
   # Look for "IPv4 Address", e.g., 192.168.1.45
   ```
2. Connect your phone or tablet to the **same Wi-Fi network**.
3. Open mobile Safari or Chrome and navigate to:
   - In Dev mode: `http://192.168.1.45:5173`
   - In Production mode: `http://192.168.1.45:5000`

---

## 3. Default Credentials

| Role | Username / Email | Password | Privileges |
| :--- | :--- | :--- | :--- |
| **Administrator** | `cybernove_admin`<br>`admin@cybernove.org` | `CyberNove#2026` | Full Admin Console, Challenge CRUD, File Vault, Competitions, User Management, Platform Settings |
| **Player 1** | `player1@cybernove.org` | `CyberNove#2026` | Solves on Web & Forensics, First Blood badges |
| **Player 2** | `player2@cybernove.org` | `CyberNove#2026` | Solves on Web & OSINT |
| **Player 3** | `player3@cybernove.org` | `CyberNove#2026` | Solves on Cryptography |

> *Quick tip: On the `/login` page, you can click "Admin Demo" or "Player Demo" to fill in credentials with 1 click.*

---

## 4. Complete Admin Panel Guide (Zero Code Needed)

Log in with `admin@cybernove.org` and click **"Admin Ops"** in the top navigation or navigate to `/admin`.

You can perform all management actions through the browser:

### 1. Provision New Challenge
- Click **"+ Provision Challenge"**.
- Enter **Title**, **Category** (Web, Crypto, Forensics, Reverse Engineering, Pwn, OSINT, Steganography, Misc, Secure Coding), **Difficulty** (`EASY`, `MEDIUM`, `HARD`, `INSANE`), and **Points**.
- Enter the **Secret Flag** (e.g. `CNCTF{my_secret_flag}`).  
  *Security Note:* The server automatically computes a salted HMAC-SHA256 hash. The plaintext flag is **never** sent to the frontend or exposed to users.
- Add **Description & Scenario** in Markdown.
- Click **"Upload File"** to attach challenge binaries, `.pcap` traffic dumps, Python scripts, or archives directly to the file vault.
- Add optional **Tactical Hints** with custom point deduction penalties.
- Click **"Deploy Challenge to Cyber Arena"**. It saves to the database and appears on the challenges page immediately.

### 2. Edit, Publish & Unpublish Challenges
- In the **Targets** tab, click the **Edit (pencil)** button to update point values, descriptions, hints, or reset flags.
- Click the **"PUBLISHED" / "DRAFT"** toggle badge in the table to instantly make any challenge active or hidden from players.
- Click the **Trash icon** to delete a challenge and its solves.

### 3. Schedule & Manage Competitions
- Open the **Competitions** tab.
- Click **"+ New Competition"**.
- Set **Title**, **Slug**, **Start Time**, **End Time**, and **Practice Mode** toggle.
- The server automatically locks flag submissions for points outside the start/end window!

### 4. Manage Operatives (Users)
- Open the **Operatives** tab.
- Search users by username or email.
- Click **"Promote to Admin" / "Demote to Player"** to change user roles.
- Click the **Key icon** to reset a player's password directly if they forgot their credentials.
- Click the **Trash icon** to ban/delete an account.

### 5. Real-Time Submissions Audit Feed
- Open the **Submissions** tab.
- Filter by **All**, **Accepted**, or **Rejected**.
- View user names, target challenges, submitted masked flags, client IP addresses, and exact timestamps.

### 6. Announcements
- In the **Announcements** tab, broadcast urgent or informational messages to all active players.

### 7. Platform Global Settings
- In the **Settings** tab:
  - Update **Platform Name** and **Tagline**.
  - Customize the **Flag Prefix** (default `CNCTF`) and **Flag Format** (`CNCTF{...}`).
  - Toggle **Public Registrations** open or closed.
  - Save changes with 1 click.

---

## 5. Public Deployment Guide (Render + Supabase)

Follow these exact steps to obtain a public HTTPS URL (e.g. `https://cybernove-ctf.onrender.com`) accessible from any laptop and mobile phone.

### Step 1: Create a Free PostgreSQL Database on Supabase
1. Go to [supabase.com](https://supabase.com/) and sign up / log in.
2. Click **"New Project"**.
3. Name it `cybernove-ctf-db` and set a secure database password (remember this password!).
4. Choose the region closest to you.
5. After the project is created, click **Project Settings** (gear icon) → **Database**.
6. Under **Connection string**, select **URI** (or **Session mode / Transaction mode pooler**).
7. Copy the connection URI:
   ```
   postgresql://postgres.[your-project-ref]:[your-password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true
   ```

### Step 2: Push Your Project to GitHub
In PowerShell from the `cybernove-ctf` folder:
```powershell
# 1. Initialize git if not already initialized
git init

# 2. Add files and make initial commit
git add .
git commit -m "Deploy CyberNove CTF Platform"

# 3. Create a new repository on github.com (e.g. cybernove-ctf)
# 4. Link and push to GitHub:
git branch -M main
git remote add origin https://github.com/<your-username>/cybernove-ctf.git
git push -u origin main
```

### Step 3: Deploy on Render as a Web Service
1. Go to [render.com](https://render.com/) and log in with GitHub.
2. Click **"New +"** → **"Web Service"**.
3. Select your `cybernove-ctf` repository.
4. Configure the service settings:
   - **Name:** `cybernove-ctf` (or your preferred name)
   - **Region:** Choose same region as Supabase
   - **Branch:** `main`
   - **Root Directory:** *(leave blank)*
   - **Runtime:** `Node`
   - **Build Command:**
     ```bash
     npm install && npm run build:render
     ```
   - **Start Command:**
     ```bash
     npm start
     ```
   - **Plan:** Free

5. Scroll down to **Environment Variables** and add:
   | Key | Value | Notes |
   | :--- | :--- | :--- |
   | `NODE_ENV` | `production` | Enables production optimizations |
   | `DATABASE_URL` | `postgresql://postgres...` | Your Supabase connection string from Step 1 |
   | `JWT_SECRET` | `generate-a-random-64-character-string` | Used to sign session tokens |
   | `FLAG_GLOBAL_SALT` | `generate-a-random-salt-string` | Used for HMAC-SHA256 flag verification |
   | `CLIENT_URL` | `https://cybernove-ctf.onrender.com` | Your Render public service URL |

6. Click **"Deploy Web Service"**.

Render will automatically install dependencies, detect PostgreSQL from `DATABASE_URL`, push the Prisma schema to Supabase, build the React frontend, compile the TypeScript backend, and start the service!

### Step 4: Seed the Production Database (Optional)
To seed initial challenges and the default admin on your live Supabase database:
1. In the Render Dashboard, go to your Web Service.
2. Click **"Shell"** tab.
3. Run:
   ```bash
   npm run seed
   ```
4. The admin account `admin@cybernove.org` / `CyberNove#2026` and all 9 challenge categories will be ready!

### Step 5: Access from Phone and Laptop
- Open your Render URL: `https://cybernove-ctf.onrender.com`
- Everything runs on a single unified HTTPS origin. No CORS issues, no mixed content warnings, and HTTP-only cookies work on Android, iPhone, and laptops!

---

## 6. Challenge Verification Reference (Seeded Flags)

| Title | Category | Difficulty | Points | Verified Flag |
| :--- | :--- | :--- | :--- | :--- |
| **SQLi Injection Portal** | Web Exploitation | EASY | 100 | `CNCTF{sql_1nj3ct10n_m4st3r_992}` |
| **JWT Header Algorithm Confusion** | Web Exploitation | MEDIUM | 200 | `CNCTF{jw7_n0n3_4lg0r17hm_byp455}` |
| **Caesar's Matrix Cipher** | Cryptography | MEDIUM | 150 | `CNCTF{sub5t1tut10n_c1ph3rs_4r3_cl4ss1c}` |
| **RSA Small Public Exponent** | Cryptography | HARD | 300 | `CNCTF{rs4_w34k_publ1c_3xp0n3nt_pwn3d}` |
| **Network Traffic Extraction** | Digital Forensics | EASY | 100 | `CNCTF{pcap_an4lys1s_f0und_th3_cr3ds}` |
| **ELF Binary Keygen** | Reverse Engineering | MEDIUM | 250 | `CNCTF{x86_d1s4ss3mbly_str1ngs_rev34l}` |
| **Buffer Overflow 101: ret2win** | Binary Exploitation | HARD | 350 | `CNCTF{b0f_r3t2w1n_ov3rwr1t3_31337}` |
| **The Phantom Operator** | OSINT | EASY | 100 | `CNCTF{0s1nt_g30l0c4t10n_tr4ck3d}` |
| **Hidden in Plain Pixels** | Steganography | MEDIUM | 150 | `CNCTF{lsb_st3g0_h1dd3n_1n_pl41n_s1ght}` |
| **Terminal Jailbreak Protocol** | Miscellaneous | MEDIUM | 200 | `CNCTF{b4sh_j41lbr34k_succ3ss}` |
| **Remediate the Race Condition** | Secure Coding | INSANE | 500 | `CNCTF{c0ncurr3ncy_mut3x_l0ck_s3cur3}` |

---

## 7. Architecture & Security Specifications

- **Flag Hashing:** Flags are verified server-side with HMAC-SHA256 and constant-time buffer comparison (`crypto.timingSafeEqual`) to prevent timing side-channels.
- **Anti-Cheat:** Duplicate flag submissions for solved challenges are rejected at the database level (`@@unique([userId, challengeId])`).
- **Dynamic Scoring:** Points decay automatically as more operatives solve the challenge.
- **Rate Limiting:** Prevents brute force submission attacks via `express-rate-limit`.
- **Role-Based Access Control:** Every administrative route is guarded by `requireAdmin` middleware.

---

## 8. License & Authorization

Developed for **CyberNove**. All challenges are designed for authorized cybersecurity competition, education, and skill benchmarking.
