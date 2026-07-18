# ReviseLoop 🔄

**Master knowledge retention with spaced repetition.** ReviseLoop reminds you to revisit what you've learned using the Spacing Effect, helping you retain information in long-term memory.

---

## 🎯 What is ReviseLoop?

ReviseLoop is a modern, AI-friendly spaced repetition learning app built on cutting-edge principles of cognitive science. Instead of cramming, it strategically schedules reviews of your learnings at scientifically-proven intervals to maximize retention.

### Key Features
- ✅ **Spaced Repetition:** Automatically schedule reviews based on recall quality
- 💾 **Guest & Authenticated Mode:** Save locally as a guest, or sync to cloud with an account
- 📱 **Dark Mode:** Eye-friendly interface with theme support
- 🔔 **Smart Reminders:** Email or WhatsApp reminders at your preferred time
- 📊 **Progress Tracking:** Star ratings and knowledge health metrics
- 📥 **Data Export:** Download your learnings as CSV or PDF
- 🔐 **Secure Authentication:** Passwordless email/WhatsApp OTP login
- 📝 **Difficulty Tracking:** Tag learnings as easy, medium, or hard
- ⭐ **Important Flag:** Mark critical items for more frequent reviews

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18.3 + TypeScript |
| **Build Tool** | Vite 5.4 |
| **Styling** | Tailwind CSS 3.4 |
| **Backend** | Supabase (PostgreSQL + Auth) |
| **Icons** | Lucide React |
| **Export** | jsPDF |
| **State** | React Context + Browser LocalStorage |

---

## 📁 Project Structure

```
ReviseLoop/
├── src/
│   ├── pages/
│   │   └── LandingPage.tsx         # Main entry point / router logic
│   ├── App.tsx                      # Root component wrapper
│   ├── main.tsx                     # React DOM entry
│   ├── Dashboard.tsx                # Home screen: due items, upcoming reviews
│   ├── AddLearning.tsx              # Create/edit flashcard form
│   ├── ReviewScreen.tsx             # Flashcard reveal & recall rating
│   ├── AllLearnings.tsx             # Browse & filter learnings
│   ├── Settings.tsx                 # User preferences, reminders, export
│   ├── KnowledgeHealth.tsx          # Progress visualization
│   ├── AuthContext.tsx              # Supabase auth setup & context
│   ├── AuthModal.tsx                # Email OTP login flow
│   ├── ReminderMethodModal.tsx      # Choose email or WhatsApp
│   ├── SaveOptionsModal.tsx         # Choose save method (temp/permanent)
│   ├── Privacy.tsx                  # Privacy policy
│   ├── Terms.tsx                    # Terms of service
│   ├── Welcome.tsx                  # Onboarding intro
│   ├── Goodbye.tsx                  # Sign-out confirmation
│   ├── starCalculation.ts           # Spaced repetition freshness logic
│   ├── utils/
│   │   ├── draftStorage.ts          # Save drafts to localStorage
│   │   └── persistDraftIfExists.ts  # Resume unsaved drafts
│   ├── assests/                     # Images & icons
│   ├── index.css                    # Tailwind base styles
│   └── vite-env.d.ts                # Vite type definitions
├── public/                          # Static assets
├── supabase/                        # Database schema & migrations
├── package.json                     # Dependencies
├── vite.config.ts                   # Build optimization config
├── tailwind.config.js               # Tailwind theme customization
├── tsconfig.json                    # TypeScript config
├── .gitignore                       # Git ignore rules
└── README.md                        # This file
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 16+ and **npm** or **yarn**
- **Supabase Account** (free tier available at [supabase.com](https://supabase.com))

### 1. Clone the Repository

```bash
git clone https://github.com/Rohini0518/ReviseLoop.git
cd ReviseLoop
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Supabase

1. **Create a Supabase Project:**
   - Go to [supabase.com](https://supabase.com) and create a new project
   - Note your **Project URL** and **Anon Key**

2. **Set Up Database Schema:**
   - In Supabase, go to **SQL Editor** and run the migration script (see `supabase/` folder)
   - Key tables needed:
     - `profiles` — user profile data
     - `learnings` — flashcard records
     - `auth` — handled by Supabase Auth

3. **Enable Email Authentication:**
   - Go to **Authentication > Providers** in your Supabase project
   - Enable **Email** provider with OTP

### 4. Configure Environment Variables

Create a `.env.local` file in the root directory:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_ANON_KEY_HERE
```

**Where to find these?**
- **Supabase Dashboard** → **Settings** → **API**
- Copy the **Project URL** and **anon (public) key**

### 5. Run the Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173` (or the port shown in your terminal).

### 6. Build for Production

```bash
npm run build
```

Output goes to the `dist/` folder. Deploy to Vercel, Netlify, or any static host.

---

## 📖 Usage Guide

### For New Users (Guest Mode)
1. **Open the app** → Click "Get Started"
2. **Add a Learning** → Write a concept title and explain it in your own words
3. **Set Difficulty** → Mark as Easy, Medium, or Hard
4. **Save Temporarily** → Your learning is saved locally (browser storage)
5. **Review** → Dashboard shows when to review next
6. **Rate Recall** → After reviewing, rate how well you remembered it

### For Registered Users
1. **Sign Up** → Click "Login" → Enter your email → Verify OTP
2. **Add Learnings** → Same as guests, but saved to cloud
3. **Enable Reminders** → Settings → Choose Email or WhatsApp
4. **Sync Across Devices** → All learnings accessible anywhere
5. **Export Data** → Settings → Download as CSV or PDF

### Review Flow
1. **Dashboard** shows "X items due today"
2. **Tap "Review Now"** → See first flashcard title
3. **Tap "Reveal"** → See the answer you wrote
4. **Rate Your Recall:**
   - 😵 **Forgot** → Reset to Day 1
   - 😐 **Sort of** → Stay at current level
   - 🙂 **Easy** → Move to next level (longer interval)
5. **Next review date** auto-calculates based on rating

---

## 🧠 Spaced Repetition Algorithm

ReviseLoop uses two configurable schedules:

### Normal Items (Default)
```
Interval 0: 1 day    → Interval 1: 3 days
Interval 2: 7 days   → Interval 3: 14 days
Interval 4: 30 days  → Interval 5: 90 days
```

### Important Items (More Frequent)
```
Interval 0: 1 day    → Interval 1: 3 days
Interval 2: 5 days   → Interval 3: 7 days
Interval 4: 14 days  → Interval 5: 30 days
Interval 6: 90 days
```

**Recall Quality Logic:**
- **Good (🙂)** → Move to next interval (capped at max)
- **Sort of (😐)** → Stay at current interval
- **Forgot (😵)** → Reset to Interval 0

**Freshness Stars (1–5):**
- 5 ⭐ — Fresh (reviewed < 60% through interval)
- 4 ⭐ — Fading (60–100% through interval)
- 3 ⭐ — Due Now (100–150% through interval)
- 2 ⭐ — Overdue (150–250% through interval)
- 1 ⭐ — Very Overdue (> 250% through interval)

---

## 🔐 Authentication

ReviseLoop uses **passwordless OTP authentication** via Supabase:

1. **Email Login:** Enter email → Receive 6-digit code → Verify
2. **WhatsApp Login:** Enter phone (India only) → Receive WhatsApp message → Verify
3. **Guest Mode:** No login required, data stored locally

---

## 🎨 Customization

### Dark Mode
- Automatically detects system preference
- Toggle manually in **Settings → Appearance**
- Preference saved to `localStorage`

### Theme Colors
Edit `tailwind.config.js`:
```javascript
theme: {
  colors: {
    teal: {
      600: '#0d9488',  // Primary brand color
      700: '#0f766e',
      // ... other colors
    }
  }
}
```

### Reminder Times
Settings allows users to choose:
- Morning (9:00 AM)
- Afternoon (1:00 PM)
- Evening (7:00 PM)
- Custom hour (0–23)

---

## 📊 Data Export

### CSV Export
- Includes: Title, Content, Created Date, Next Review, Difficulty
- File: `looprecall_export_YYYY-MM-DD.csv`

### PDF Export
- Visual summary with formatted learnings
- Includes metadata and review schedule
- File: `looprecall_export_YYYY-MM-DD.pdf`

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| **"Missing Supabase env vars"** | Check `.env.local` has correct URLs and keys |
| **OTP not received** | Check spam folder; Supabase email template may need setup |
| **Learnings not syncing** | Ensure user is logged in; check Supabase table permissions |
| **Dark mode not working** | Clear `localStorage` → refresh browser |
| **Reminder not sending** | Verify phone/email in Settings; check pause reason |
| **Can't edit contact info** | Contact info locked after first change (security feature) |

---

## 🔧 Available Scripts

```bash
# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build locally
npm run preview

# Run type checking
npm run typecheck

# Run linter
npm run lint
```

---

## 📋 Database Schema (Overview)

### `profiles` Table
```sql
id (UUID)                    — User ID (FK from auth.users)
full_name (TEXT)             — User's display name
email_secondary (TEXT)       — Alternate email for reminders
Phone (TEXT)                 — WhatsApp number (Indian format)
reminder_method (TEXT)       — 'email' | 'whatsapp' | 'paused'
preferred_reminder_time (TEXT) — 'morning' | 'afternoon' | 'evening' | 'custom'
custom_reminder_hour (INT)   — Hour 0–23 for custom time
timezone (TEXT)              — User's timezone (auto-detected)
contact_info_locked (BOOLEAN) — Prevents further contact changes
pause_reason (TEXT)          — Reason reminders were paused
created_at (TIMESTAMP)
updated_at (TIMESTAMP)
```

### `learnings` Table
```sql
id (UUID)                    — Primary key
user_id (UUID)              — FK to profiles
title (TEXT)                — Learning concept title
content (TEXT)              — User's explanation
difficulty (INT)            — 1 (Easy) | 2 (Medium) | 3 (Hard)
important (BOOLEAN)         — True if marked important
interval_index (INT)        — Current position in schedule
last_reviewed_at (TIMESTAMP) — Last review date
last_recall_quality (TEXT)   — 'good' | 'partial' | 'poor'
next_review_at (TIMESTAMP)  — Scheduled review date
deleted_at (TIMESTAMP)      — Soft delete (for trash)
created_at (TIMESTAMP)
updated_at (TIMESTAMP)
```

---

## 🚀 Deployment

### Deploy to Vercel (Recommended)
1. Push code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Import repository
4. Add environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
5. Click Deploy

### Deploy to Netlify
1. Connect GitHub repository
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Add environment variables in Site settings
5. Deploy

### Deploy to Your Own Server
```bash
npm run build
# Copy 'dist' folder to your web server
# Configure your web server to serve index.html for all routes (SPA)
```

---

## 🤝 Contributing

Contributions are welcome! To contribute:

1. **Fork** the repository
2. **Create a feature branch:** `git checkout -b feature/YourFeature`
3. **Commit changes:** `git commit -m "Add YourFeature"`
4. **Push to branch:** `git push origin feature/YourFeature`
5. **Open a Pull Request**

---

## 📝 License

This project is open source. Check the repository for license details.

---

## 💡 Tips for Best Results

1. **Keep explanations concise** — 5–20 words works best
2. **Use your own words** — Helps encode knowledge better
3. **Mark important items** — Items reviewed more frequently
4. **Consistent review schedule** — Set reminders and follow them
5. **Rate honestly** — Accurate ratings improve scheduling
6. **Review at recommended time** — Don't wait until very overdue

---

## 📞 Support & Feedback

- **Issues:** Open an issue on [GitHub Issues](https://github.com/Rohini0518/ReviseLoop/issues)
- **Discussions:** Use [GitHub Discussions](https://github.com/Rohini0518/ReviseLoop/discussions)
- **Privacy:** See [Privacy Policy](./src/Privacy.tsx)
- **Terms:** See [Terms of Use](./src/Terms.tsx)

---

## 🎓 About Spaced Repetition

The Spacing Effect is a cognitive phenomenon where learning is significantly more effective when study sessions are spaced over time rather than massed together (cramming). ReviseLoop automates this process by:

- **Increasing intervals** when you recall well
- **Resetting intervals** when you forget
- **Prioritizing important** items with shorter gaps
- **Showing star ratings** for motivation and progress

This approach has been scientifically validated in numerous studies and is the basis for tools like Anki, SuperMemo, and other SRS (Spaced Repetition System) apps.

---

**Built with ❤️ by [Rohini0518](https://github.com/Rohini0518)**

**Happy learning! 🚀**
