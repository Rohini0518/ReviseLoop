import { useState, useEffect, useRef } from "react";
import { useAuth, supabase } from "./AuthContext";
import {
  Check,
  LogOut,
  BookOpen,
  Activity,
  ChevronDown,
  Settings as SettingsIcon,
  Mail,
  Plus,
  Trash2,
} from "lucide-react";
import AddLearning from "./AddLearning";
import AllLearnings from "./AllLearnings";
// import ReviewScreen from './ReviewScreen';
import KnowledgeHealth from "./KnowledgeHealth";
import Welcome from "./Welcome";
import AuthModal from "./AuthModal";
import ReminderMethodModal from "./ReminderMethodModal";
import Dashboard from "./Dashboard";
import Settings from "./Settings";
import Terms from "./Terms";
import Privacy from "./Privacy";
import Logo from "../src/assests/reviseLoop-logo.png";
export type FilterType =
  | "all"
  | "fresh"
  | "soon"
  | "overdue"
  | "today"
  | "trash";

function App() {
  const { user, profile, loading, signOut } = useAuth();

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
            You’ve been logged out.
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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col relative pb-24">
      <header className="bg-white dark:bg-gray-800 px-4 py-4 flex justify-between items-center shadow-sm sticky top-0 z-30">
        <button
          onClick={() => setView("dashboard")}
          className="font-bold text-xl"
        >
          <img
            src={Logo}
            alt="LoopRecall"
            className="h-14 md:h-14 lg:h-16 w-auto object-contain block "
          />{" "}
        </button>

        <button
          onClick={() =>
            user ? setShowProfileMenu(!showProfileMenu) : handleLoginClick()
          }
          className="text-xl font-semibold text-gray-600 dark:text-gray-300"
        >
          {user ? getFirstName() : "LogIn"}
        </button>
      </header>

      <main className="flex-1">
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
      </main>

      {/* Floating Add Button */}
      <div className="fixed bottom-6 right-6">
        <button
          onClick={() => setView("add")}
          className="bg-teal-600 text-white w-14 h-14 rounded-full shadow-lg text-3xl flex items-center justify-center"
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

export default App;
