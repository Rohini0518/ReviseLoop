import { useState, useEffect, useRef } from "react";
import { useAuth, supabase } from "../AuthContext";
import {
  Settings as SettingsIcon,
} from "lucide-react";
import AddLearning from "../AddLearning";
import AllLearnings from "../AllLearnings";
// import ReviewScreen from '../ReviewScreen';
import KnowledgeHealth from "../KnowledgeHealth";
import Welcome from "../Welcome";
import AuthModal from "../AuthModal";
import ReminderMethodModal from "../ReminderMethodModal";
import Dashboard from "../Dashboard";
import Settings from "../Settings";
import Terms from "../Terms";
import Privacy from "../Privacy";
import Logo from "../assests/reviseLoop-logo.png";
import LandingPage from "./LandingPage";


export type FilterType =
  | "all"
  | "fresh"
  | "soon"
  | "overdue"
  | "today"
  | "trash";

function MainPage() {
  const { user, profile, loading, signOut } = useAuth();
const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });
  const [view, setView] = useState<
    | "welcome"
    | "dashboard"
    | "add"
    | "all-learnings"
    | "review"
    | "knowledge-health"
    | "settings"
    | "terms"
    | "privacy"
  >(() => {
    const path = window.location.pathname;
    if (path === "/terms") return "terms";
    if (path === "/privacy") return "privacy";
    return "welcome";
  });
 useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);
  const [returnView, setReturnView] = useState<
    "dashboard" | "all-learnings" | "knowledge-health"
  >("dashboard");
  const [selectedLearning, setSelectedLearning] = useState<any>(null);
  const [learningToEdit, setLearningToEdit] = useState<any>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showReminderMethodModal, setShowReminderMethodModal] = useState(false);
  const [tempLearnings, setTempLearnings] = useState<any[]>([]);
  const [lastDbUpdate, setLastDbUpdate] = useState(Date.now());
  const [showDuplicateAlert, setShowDuplicateAlert] = useState(false);
  const [duplicateLearning, setDuplicateLearning] = useState<any>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [savedTitle, setSavedTitle] = useState("");
  const [savedContent, setSavedContent] = useState("");
  const dismissTimerRef = useRef<number>();

  /* ---------------- DARK MODE ---------------- */

  useEffect(() => {
    const applyTheme = () => {
      const stored = localStorage.getItem("looprecall_theme");
      const systemPrefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)",
      ).matches;

      if (stored === "dark" || (!stored && systemPrefersDark)) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    };

    applyTheme();
    window.addEventListener("looprecall_theme_change", applyTheme);
    return () =>
      window.removeEventListener("looprecall_theme_change", applyTheme);
  }, []);

  /* ---------------- HEARTBEAT ---------------- */

  useEffect(() => {
    const ringDoorbell = async () => {
      if (!user) return;
      await supabase.rpc("update_last_active");
    };

    if (user) ringDoorbell();
    window.addEventListener("focus", ringDoorbell);
    return () => window.removeEventListener("focus", ringDoorbell);
  }, [user]);

  /* ---------------- CLEANUP ---------------- */

  useEffect(() => {
    return () => {
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setShowProfileMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* ---------------- AUTH REDIRECT ---------------- */

  useEffect(() => {
    if (!loading && user && view === "welcome") {
      setView("dashboard");
    }
  }, [loading, user]);

  const getFirstName = () =>
    profile?.full_name ? profile.full_name.split(" ")[0] : "User";

  /* ---------------- LOGOUT ---------------- */

  const handleLogout = async () => {
    setShowLogoutConfirm(false);
    setShowProfileMenu(false);
    setIsLoggingOut(true);
    await signOut();
    setTempLearnings([]);
    setTimeout(() => {
      setIsLoggingOut(false);
      setView("welcome");
    }, 2000);
  };

  /* ---------------- TEMP LEARNINGS ---------------- */

  const handleTemporaryAdd = (learning: any) => {
    setTempLearnings((prev) => [learning, ...prev]);
  };

  const handleTemporaryUpdate = (updatedLearning: any) => {
    setTempLearnings((prev) =>
      prev.map((l) => (l.id === updatedLearning.id ? updatedLearning : l)),
    );
  };

  const triggerDbRefresh = () => {
    setTimeout(() => {
      setLastDbUpdate(Date.now());
      setView(returnView);
    }, 400);
  };

  /* ---------------- LOGIN ---------------- */

  const handleLoginClick = () => {
    if (view === "welcome") setView("dashboard");
    setShowReminderMethodModal(true);
  };
const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };
  const handleAuthSuccess = async () => {
    setShowAuthModal(false);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) await migrateTempLearnings(user.id);
  };

  /* ---------------- TEMP MIGRATION ---------------- */

  const migrateTempLearnings = async (userId: string) => {
    if (tempLearnings.length === 0) return;

    const learningsToInsert = tempLearnings.map((tl) => ({
      user_id: userId,
      title: tl.title,
      content: tl.content,
      difficulty: 2,
      important: tl.important,
      interval_index: 0,
      last_reviewed_at: new Date().toISOString(),
      next_review_at: new Date(Date.now() + 86400000).toISOString(),
      created_at: tl.created_at,
    }));

    await supabase.from("learnings").insert(learningsToInsert);
    setTempLearnings([]);
    setLastDbUpdate(Date.now());
  };

  /* ---------------- LEGAL ---------------- */

  const handleOpenTerms = () => {
    setShowAuthModal(false);
    setShowReminderMethodModal(false);
    setView("terms");
    window.scrollTo(0, 0);
  };

  const handleOpenPrivacy = () => {
    setShowAuthModal(false);
    setShowReminderMethodModal(false);
    setView("privacy");
    window.scrollTo(0, 0);
  };

  /* ---------------- LOADING ---------------- */

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center dark:bg-gray-900 dark:text-white">
        Loading...
      </div>
    );

  if (isLoggingOut)
    return (
      <div className="fixed inset-0 bg-white dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-4">👋</div>
          <h1 className="text-xl font-bold dark:text-white">
            You've been logged out.
          </h1>
        </div>
      </div>
    );

  /* ---------------- LEGAL PAGES ---------------- */

  if (view === "terms") return <Terms onBack={() => setView("dashboard")} />;
  if (view === "privacy")
    return <Privacy onBack={() => setView("dashboard")} />;

  /* ---------------- MAIN ---------------- */

  return (
    <div className=" bg-gray-50 dark:bg-gray-900 flex flex-col">

      {/* ── NAVBAR ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-b border-gray-200 dark:border-gray-700/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">

          {/* Logo */}
          <button
            onClick={() => setView("dashboard")}
            className="flex items-center focus:outline-none"
          >
            <img
              src={Logo}
              alt="ReviseLoop"
              className="h-10 w-auto object-contain"
            />
          </button>

          {/* Right controls */}
          <div className="flex items-center gap-3">

            {/* Theme toggle pill */}
            <button
              onClick={toggleTheme}
              title="Toggle light/dark mode"
              className="relative w-12 h-6 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-between px-1.5 text-[10px] transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
            >
              <span className="z-10">🌙</span>
              <span className="z-10">☀️</span>
              <span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-teal-500 shadow-sm transition-transform duration-300 dark:translate-x-6" />
            </button>

            {/* Login / Username button */}
            <button
              onClick={() =>
                user ? setShowProfileMenu(!showProfileMenu) : handleLoginClick()
              }
              className="text-sm font-semibold px-4 py-1.5 rounded-full border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:border-teal-500 hover:text-teal-600 dark:hover:text-teal-400 transition-all duration-150"
            >
              {user ? getFirstName() : "Log In"}
            </button>
          </div>
        </div>
      </nav>

      {/* ── MAIN CONTENT ── */}
      <main className="flex-1 pt-8">
        <div className="max-w-4xl mx-auto w-full px-4 sm:px-6">

          {view === "welcome" && (
            <Welcome
              onAddLearning={() => setView("add")}
              onSkip={() => setView("dashboard")}
              onLogin={handleLoginClick}
            />
          )}

          {view === "dashboard" && (
            <Dashboard
              user={user}
              profile={profile}
              tempLearnings={tempLearnings}
              lastDbUpdate={lastDbUpdate}
              onLogin={handleLoginClick}
              onAddLearning={() => setView("add")}
            />
          )}

          {view === "add" && (
            <AddLearning
              onSave={triggerDbRefresh}
              onCancel={() => setView("dashboard")}
              onTemporarySave={handleTemporaryAdd}
              onTemporaryUpdate={handleTemporaryUpdate}
              tempLearnings={tempLearnings}
              learningToEdit={learningToEdit}
            />
          )}

          {view === "all-learnings" && (
            <AllLearnings
              onBack={() => setView("dashboard")}
              tempLearnings={tempLearnings}
              lastDbUpdate={lastDbUpdate}
              activeFilter={activeFilter}
            />
          )}

          {view === "knowledge-health" && (
            <KnowledgeHealth
              onBack={() => setView("dashboard")}
              tempLearnings={tempLearnings}
            />
          )}

          {view === "settings" && (
            <Settings
              onBack={() => setView("dashboard")}
              onSignOut={() => setShowLogoutConfirm(true)}
              onTermsClick={handleOpenTerms}
              onPrivacyClick={handleOpenPrivacy}
            />
          )}

        </div>
      </main>

      {/* ── FLOATING ADD BUTTON ── */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setView("add")}
          className="bg-teal-500 hover:bg-teal-600 active:scale-95 text-white w-14 h-14 rounded-full shadow-lg shadow-teal-500/30 text-3xl flex items-center justify-center transition-all duration-150"
          aria-label="Add new learning"
        >
          +
        </button>
      </div>

      {showReminderMethodModal && (
        <ReminderMethodModal
          onClose={() => setShowReminderMethodModal(false)}
          onSelectEmail={() => {
            setShowReminderMethodModal(false);
            setShowAuthModal(true);
          }}
        />
      )}

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={handleAuthSuccess}
          onSaveWithoutAuth={() => setShowAuthModal(false)}
          onTermsClick={handleOpenTerms}
          onPrivacyClick={handleOpenPrivacy}
        />
      )}
    </div>
  );
}

export default MainPage;