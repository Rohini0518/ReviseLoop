import { ArrowLeft, Check } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useAuth, supabase } from './AuthContext';
import AuthModal from './AuthModal';
import SaveOptionsModal from './SaveOptionsModal';
import ReminderMethodModal from './ReminderMethodModal';
// import WhatsAppAuth from './WhatsAppAuth';
import { savePendingDraft } from './utils/draftStorage';

interface AddLearningProps {
  onSave?: () => void;
  onCancel?: () => void;
  onTemporarySave?: (learning: any) => void;
  onTemporaryUpdate?: (learning: any) => void; // New prop for guest edit
  onViewExisting?: (learning: any) => void;
  tempLearnings?: any[];
  learningToEdit?: any; // New prop for edit data
}

const DRAFT_KEY = 'looprecall_draft_learning';

// Helper to safely parse draft from browser memory
const getInitialDraft = () => {
  try {
    const saved = localStorage.getItem(DRAFT_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};

function AddLearning({ onSave, onCancel, onTemporarySave, onTemporaryUpdate, onViewExisting, tempLearnings = [], learningToEdit }: AddLearningProps) {
  const { user } = useAuth();
    
  // Load draft ONCE during initialization
  // IF editing, ignore draft and use the edit data
  const [initialDraft] = useState(() => learningToEdit ? null : getInitialDraft());

  const [title, setTitle] = useState(learningToEdit?.title || initialDraft?.title || '');
  const [content, setContent] = useState(learningToEdit?.content || initialDraft?.content || '');
    
  // Helper to map DB integer back to string for UI
  const getInitialDifficulty = () => {
    if (learningToEdit) {
       const d = learningToEdit.difficulty;
       if (d === 1 || d === 'easy') return 'easy';
       if (d === 3 || d === 'hard') return 'hard';
       return 'medium';
    }
    return initialDraft?.difficulty || null;
  };

  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | null>(getInitialDifficulty());
  const [important, setImportant] = useState(learningToEdit?.important || initialDraft?.important || false);
    
  const [isSaving, setIsSaving] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
    
  const [showSaveOptionsModal, setShowSaveOptionsModal] = useState(false);
  const [showReminderMethodModal, setShowReminderMethodModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showWhatsAppAuth, setShowWhatsAppAuth] = useState(false);

  const [savedTitle, setSavedTitle] = useState('');
  const [savedContent, setSavedContent] = useState('');
  const [savedTemporarily, setSavedTemporarily] = useState(false);
  const dismissTimerRef = useRef<number>();

  const [showDuplicateAlert, setShowDuplicateAlert] = useState(false);
  const [duplicateLearning, setDuplicateLearning] = useState<any>(null);

  // Auto-Save Draft on any change (ONLY if not editing)
  useEffect(() => {
    if (!learningToEdit) {
      const draft = { title, content, difficulty, important };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    }
  }, [title, content, difficulty, important, learningToEdit]);

  useEffect(() => {
    return () => {
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, []);

  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const isContentValid = wordCount >= 5;

  const getDifficultyInt = (diff: string | null): number => {
    switch (diff) {
      case 'easy': return 1;
      case 'hard': return 3;
      default: return 2;
    }
  };

  const checkForDuplicate = async (): Promise<boolean> => {
    if (!title.trim()) return false;
     
    // Skip duplicate check if we are just editing the same item (title didn't change)
    if (learningToEdit && title.trim().toLowerCase() === learningToEdit.title?.trim().toLowerCase()) {
        return false;
    }
     
    const localDupe = tempLearnings.find(t => t.title.toLowerCase() === title.trim().toLowerCase());
    if (localDupe) {
      // Don't flag as duplicate if it's the exact same temp item we are editing
      if (learningToEdit && localDupe.id === learningToEdit.id) return false;

      setDuplicateLearning(localDupe);
      setShowDuplicateAlert(true);
      return true;
    }

    if (user) {
      const { data } = await supabase
        .from('learnings')
        .select('*')
        .eq('user_id', user.id)
        .ilike('title', title.trim())
        .is('deleted_at', null)
        .limit(1);

      if (data && data.length > 0) {
        // Don't flag if it's the same ID in DB
        if (learningToEdit && data[0].id === learningToEdit.id) return false;

        setDuplicateLearning(data[0]);
        setShowDuplicateAlert(true);
        return true;
      }
    }
     
    return false;
  };

  const handleSaveClick = async () => {
    if (!title.trim() || !isContentValid) return;

    const isDuplicate = await checkForDuplicate();
    if (isDuplicate) return;

    if (user) {
      saveToSupabase();
    } else {
      // Guest: if editing, save directly. If new, ask options.
      if (learningToEdit) {
         handleSaveTemporarily();
      } else {
         setShowSaveOptionsModal(true);
      }
    }
  };

  const saveToSupabase = async () => {
    setIsSaving(true);
    setShowDuplicateAlert(false); 
     
    try {
      let currentUser = user;
      if (!currentUser) {
        const { data } = await supabase.auth.getUser();
        currentUser = data.user;
      }

      if (!currentUser) {
        setIsSaving(false);
        return;
      }

      const difficultyInt = getDifficultyInt(difficulty);

      if (learningToEdit) {
         // --- UPDATE LOGIC (Existing Item) ---
         const { error } = await supabase
           .from('learnings')
           .update({
             title: title.trim(),
             content: content.trim(),
             difficulty: difficultyInt,
             important: important,
             updated_at: new Date().toISOString()
           })
           .eq('id', learningToEdit.id);

         if (error) throw error;

         // Instant Close for Edit (Skip Confirmation)
         localStorage.removeItem(DRAFT_KEY);
         if (onSave) onSave();
         return; 
      } else {
         // --- INSERT LOGIC (New Item) ---
         // UPDATED LOGIC: 
         // If Easy (1) -> Start at Index 1 (3 Days)
         // If Hard/Medium -> Start at Index 0 (1 Day)
         
         const now = new Date();
         const isEasy = difficultyInt === 1;
         const startInterval = isEasy ? 1 : 0;
         const daysToAdd = isEasy ? 3 : 1;

         const nextReview = new Date(now);
         nextReview.setDate(nextReview.getDate() + daysToAdd);

         const { error } = await supabase.from('learnings').insert({
           user_id: currentUser.id,
           title: title.trim(),
           content: content.trim(),
           difficulty: difficultyInt,
           important: important,
           interval_index: startInterval, // UPDATED: 0 or 1 based on difficulty
           last_reviewed_at: now.toISOString(),
           next_review_at: nextReview.toISOString() // UPDATED: +1 day or +3 days
         });

         if (error) throw error;
      }
      
      // Clear draft on successful save
      localStorage.removeItem(DRAFT_KEY);

      setSavedTitle(title || 'Untitled Learning');
      setSavedContent(content); 
      setSavedTemporarily(false);
      setShowConfirmation(true);

    } catch (err: any) {
      alert(`Save failed: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveTemporarily = (force = false) => {
    setShowDuplicateAlert(false);

    if (!force) {
      // Logic handled inside checkForDuplicate mostly, but safe double check
      const localDupe = tempLearnings.find(t => t.title.toLowerCase() === title.trim().toLowerCase());
      if (localDupe) {
         if (!learningToEdit || localDupe.id !== learningToEdit.id) {
             setDuplicateLearning(localDupe);
             setShowDuplicateAlert(true);
             return;
         }
      }
    }

    // UPDATED LOGIC FOR GUESTS TOO (Consistency)
    // We calculate these for new items so the guest UI shows the correct "Next Review"
    const diffInt = getDifficultyInt(difficulty);
    const isEasy = diffInt === 1;
    const startInterval = isEasy ? 1 : 0;
    const daysToAdd = isEasy ? 3 : 1;
    const msToAdd = daysToAdd * 24 * 60 * 60 * 1000;

    const learningData = {
      id: learningToEdit ? learningToEdit.id : `temp-${Date.now()}`,
      title: title.trim(),
      content: content.trim(),
      difficulty, 
      important,
      created_at: learningToEdit ? learningToEdit.created_at : new Date().toISOString(),
      last_reviewed_at: learningToEdit ? learningToEdit.last_reviewed_at : new Date().toISOString(),
      // Use calculated values for new items, keep existing for edits
      interval_index: learningToEdit ? learningToEdit.interval_index : startInterval,
      next_review_at: learningToEdit ? learningToEdit.next_review_at : new Date(Date.now() + msToAdd).toISOString(),
      deleted_at: null
    };

    if (learningToEdit && onTemporaryUpdate) {
        onTemporaryUpdate(learningData);
        // Instant Close for Guest Edit (Skip Confirmation)
        localStorage.removeItem(DRAFT_KEY);
        if (onSave) onSave();
        return;
    } else if (onTemporarySave) {
        onTemporarySave(learningData);
    }

    // Clear draft
    localStorage.removeItem(DRAFT_KEY);

    setSavedTitle(title || 'Untitled Learning');
    setSavedContent(content);
    setSavedTemporarily(true);
    setShowSaveOptionsModal(false);
    setShowConfirmation(true);
  };

  const handleSaveWithReminders = () => {
    const lastMethod = localStorage.getItem('looprecall_login_method');
     
    if (lastMethod === 'whatsapp') {
      setShowSaveOptionsModal(false);
      setShowWhatsAppAuth(true);
    } else if (lastMethod === 'email') {
      setShowSaveOptionsModal(false);
      setShowAuthModal(true);
    } else {
      setShowSaveOptionsModal(false);
      setShowReminderMethodModal(true);
    }
  };

  const handleSelectWhatsApp = () => {
    setShowReminderMethodModal(false);
    setShowWhatsAppAuth(true);
  };

  const handleSelectEmail = () => {
    setShowReminderMethodModal(false);
    setShowAuthModal(true);
  };

  const handleAuthSuccess = async () => {
    setShowWhatsAppAuth(false);
    setShowAuthModal(false);
    setShowReminderMethodModal(false);
     
    const { data } = await supabase.auth.getUser();
     
    if (data.user) {
        // If we are just editing, skip duplication check on auth success
        if (learningToEdit) {
            saveToSupabase();
            return;
        }

        const { data: dupes } = await supabase
        .from('learnings')
        .select('*')
        .eq('user_id', data.user.id)
        .ilike('title', title.trim())
        .is('deleted_at', null)
        .limit(1);

        if (dupes && dupes.length > 0) {
            setDuplicateLearning(dupes[0]);
            setShowDuplicateAlert(true);
            return;
        }
    }
     
    saveToSupabase();
  };

  const handleSaveWithoutAuth = () => {
    setShowAuthModal(false);
    handleSaveTemporarily();
  };

  const handleDone = () => {
    setShowConfirmation(false);
    if (onSave) onSave();
  };

  const handleAddAnother = () => {
    // 1. Reset all state
    setTitle('');
    setContent('');
    setDifficulty(null);
    setImportant(false);
    setShowConfirmation(false);
    setSavedTitle('');
    setSavedContent('');
    setSavedTemporarily(false);
     
    // 2. Explicitly clear draft from storage
    localStorage.removeItem(DRAFT_KEY);
  };

  const handleDuplicateCancel = () => {
    // Clear the duplicate alert
    setShowDuplicateAlert(false);
     
    // AND Clear the form so user isn't stuck
    setTitle('');
    setContent('');
    setDifficulty(null);
    setImportant(false);
    localStorage.removeItem(DRAFT_KEY);
  };

  if (showDuplicateAlert) {
    return (
      <div className="fixed inset-0 z-[100] bg-black/40 dark:bg-black/60 flex items-center justify-center px-4 backdrop-blur-sm">
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 max-w-sm w-full shadow-2xl text-center">
          <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-3xl">⚠️</span>
          </div>
          <h2 className="text-xl font-bold mb-3 text-gray-900 dark:text-white">Already exists!</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
            You already have a learning titled <strong>"{title}"</strong>.
          </p>
          <div className="flex flex-col gap-3">
            <button 
              onClick={() => onViewExisting && duplicateLearning && onViewExisting(duplicateLearning)} 
              className="w-full py-4 bg-teal-600 text-white rounded-2xl font-bold hover:bg-teal-700 transition-colors"
            >
              View Existing
            </button>
            <button 
              onClick={() => {
                if (user) {
                  saveToSupabase();
                } else {
                  handleSaveTemporarily(true);
                }
              }} 
              className="w-full py-3 text-gray-400 dark:text-gray-400 font-medium hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
            >
              Save Anyway
            </button>
            <button 
              onClick={handleDuplicateCancel} 
              className="w-full py-2 text-sm text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (showConfirmation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50/80 dark:bg-gray-900/80 p-6 backdrop-blur-sm z-50">
        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl p-8 max-w-sm w-full text-center border border-gray-100 dark:border-gray-700 animate-in zoom-in-95 duration-300">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="text-green-600 dark:text-green-400 w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2 line-clamp-1">{savedTitle}</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-6 line-clamp-2 px-2 leading-relaxed">
            {savedContent}
          </p>
          <div className="bg-teal-50 dark:bg-teal-900/30 rounded-xl p-4 mb-6">
            <p className="text-teal-800 dark:text-teal-400 text-sm font-medium">
              {savedTemporarily 
                ? "Saved temporarily. Log in to keep it forever." 
                : isContentValid && difficulty === 'easy' // Updated Message for Easy
                  ? "We’ll remind you to review this in 3 days"
                  : "We’ll remind you to review this in 1 day"}
            </p>
          </div>
           
          <div className="flex flex-col gap-3">
            <button 
              onClick={handleAddAnother} 
              className="w-full py-3.5 bg-teal-600 text-white rounded-xl font-bold hover:bg-teal-700 transition-colors shadow-sm"
            >
              Add another learning
            </button>
            <button 
              onClick={handleDone} 
              className="w-full py-3 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white font-medium transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 flex flex-col transition-colors duration-200">
      <div className="px-4 py-4 flex items-center border-b border-gray-100 dark:border-gray-800">
        <button onClick={onCancel} className="p-2 -ml-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
          <ArrowLeft size={24} />
        </button>
        <h1 className="flex-1 text-center font-semibold text-gray-800 dark:text-white">
          {learningToEdit ? 'Edit Learning' : 'Add Learning'}
        </h1>
        <div className="w-8" />
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        {/* Title Input */}
        <div className="mb-6">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Binary Search"
            className="w-full p-4 text-lg text-gray-900 dark:text-white bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none transition-all placeholder:text-gray-400 dark:placeholder:text-gray-600"
          />
        </div>

        {/* Content Area */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2 px-1">
            <label className="block text-sm font-medium text-gray-500 dark:text-gray-400">Write how you understand this in your own words</label>
            <span className={`text-xs font-medium ${isContentValid ? 'text-teal-600 dark:text-teal-400' : 'text-gray-400 dark:text-gray-600'}`}>
              {wordCount} / 5 words
            </span>
          </div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Explain it in your own words..."
            className="w-full h-40 p-4 text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-all resize-none placeholder:text-gray-400 dark:placeholder:text-gray-600"
          />
          {!isContentValid && content.length > 0 && (
            <p className="text-xs text-amber-600 dark:text-amber-500 mt-2 text-right">Write at least {5 - wordCount} more words to save.</p>
          )}
        </div>

        {/* Difficulty Selection */}
        <div className="mb-8">
          <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-3 px-1">How hard was this to understand?</label>
          <div className="grid grid-cols-3 gap-3">
            {[{id:'easy',l:'Easy',e:'🙂'}, {id:'medium',l:'Medium',e:'😐'}, {id:'hard',l:'Hard',e:'😵'}].map((lvl) => (
              <button
                key={lvl.id}
                onClick={() => setDifficulty(lvl.id as any)}
                className={`py-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all ${
                  difficulty === lvl.id 
                    ? 'bg-teal-50 dark:bg-teal-900/30 border-teal-500 text-teal-700 dark:text-teal-400 shadow-sm' 
                    : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
              >
                <span className="text-xl">{lvl.e}</span>
                <span className="text-sm font-medium">{lvl.l}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Important Checkbox */}
        <div className="mb-10">
          <label className="flex items-start gap-3 cursor-pointer group">
            <div className="relative flex items-center">
              <input 
                type="checkbox" 
                checked={important} 
                onChange={(e) => setImportant(e.target.checked)} 
                className="w-6 h-6 rounded border-gray-300 dark:border-gray-600 text-teal-600 focus:ring-teal-500 transition-all bg-white dark:bg-gray-700" 
              />
            </div>
            <div className="pt-0.5">
              <span className="block font-medium text-gray-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">Mark as important</span>
              <span className="block text-xs text-gray-500 dark:text-gray-400 mt-1">Important items are reviewed more often</span>
            </div>
          </label>
        </div>
      </div>

      <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
        <button 
          onClick={handleSaveClick} 
          disabled={!title.trim() || !isContentValid || isSaving} 
          className="w-full py-4 bg-teal-600 text-white rounded-full font-bold text-lg hover:bg-teal-700 disabled:opacity-50 disabled:hover:bg-teal-600 transition-all shadow-lg shadow-teal-100 dark:shadow-none"
        >
          {isSaving ? 'Saving...' : (learningToEdit ? 'Update Learning' : 'Save learning')}
        </button>
      </div>

      {showSaveOptionsModal && <SaveOptionsModal onClose={() => setShowSaveOptionsModal(false)} onSaveWithReminders={handleSaveWithReminders} onSaveTemporarily={handleSaveTemporarily} />}
      {showReminderMethodModal && <ReminderMethodModal onClose={() => setShowReminderMethodModal(false)} onSelectWhatsApp={handleSelectWhatsApp} onSelectEmail={handleSelectEmail} />}
      {/* {showWhatsAppAuth && <div className="fixed inset-0 z-50"><WhatsAppAuth onSuccess={handleAuthSuccess} onSkip={handleDone} /></div>} */}
      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} onSuccess={handleAuthSuccess} onSaveWithoutAuth={handleSaveWithoutAuth} />
      }
    </div>
  );
}

export default AddLearning;