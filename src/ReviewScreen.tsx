import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useAuth, supabase } from './AuthContext';

const NORMAL_INTERVALS_DAYS = [1, 3, 7, 14, 30, 90];
const IMPORTANT_INTERVALS_DAYS = [1, 3, 5, 7, 14, 30, 90];

interface Learning {
  id: string;
  title: string | null;
  content: string;
  difficulty: number | string | null;
  important: boolean;
  created_at: string;
  interval_index: number;
  last_reviewed_at: string | null;
  last_recall_quality: 'good' | 'partial' | 'poor' | null;
}

interface ReviewScreenProps {
  learning: Learning;
  onBack: () => void;
  onFinish: () => void;
}

function ReviewScreen({ learning, onBack, onFinish }: ReviewScreenProps) {
  const { user } = useAuth();
  const [isRevealed, setIsRevealed] = useState(false);
  const [recallQuality, setRecallQuality] = useState<'good' | 'partial' | 'poor' | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleFinishReview = async () => {
    if (!recallQuality || isSaving) return;

    if (learning.id.toString().startsWith('temp')) {
      onFinish();
      return;
    }

    setIsSaving(true);

    try {
      const schedule = learning.important ? IMPORTANT_INTERVALS_DAYS : NORMAL_INTERVALS_DAYS;
      let newIndex = learning.interval_index;

      // --- 1. LADDER LOGIC ---
      if (recallQuality === 'good') {
        // Move up, but cap at max level
        newIndex = Math.min(learning.interval_index + 1, schedule.length - 1);
      } else if (recallQuality === 'partial') {
        // Stay same (or slight drop if you prefer, but staying is standard for 'sort of')
        newIndex = learning.interval_index;
      } else {
        // Forgot? Reset to 0 (Start over)
        newIndex = 0;
      }

      // --- 2. CALCULATE NEXT DATE (The Fix) ---
      const daysToAdd = schedule[newIndex];
      const nextReviewDate = new Date();
      nextReviewDate.setDate(nextReviewDate.getDate() + daysToAdd);


      // --- 3. SAVE TO DB ---
      const { error } = await supabase
        .from('learnings')
        .update({
          last_reviewed_at: new Date().toISOString(),
          last_recall_quality: recallQuality,
          interval_index: newIndex,
          next_review_at: nextReviewDate.toISOString() // <--- CRITICAL FIX ADDED HERE
        })
        .eq('id', learning.id);

      if (error) throw error;
      
      onFinish();
    } catch (err: any) {
      alert(`Failed to save review: ${err.message}`);
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 flex flex-col transition-colors duration-200">
      {/* HEADER */}
      <div className="px-4 py-4 flex items-center border-b border-gray-100 dark:border-gray-800 sticky top-0 bg-white dark:bg-gray-900 z-10 transition-colors">
        <button 
          onClick={onBack} 
          className="p-2 -ml-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
        >
          <ArrowLeft size={24} />
        </button>
        <div className="flex-1 text-center">
          <span className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Reviewing</span>
        </div>
        <div className="w-8" />
      </div>

      <div className="flex-1 flex flex-col p-6 max-w-lg mx-auto w-full">
        {/* FLASHCARD AREA */}
        <div className="flex-1 flex flex-col justify-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white text-center mb-8">
            {learning.title}
          </h1>

          {!isRevealed ? (
            <button 
              onClick={() => setIsRevealed(true)}
              className="w-full h-64 bg-teal-50 dark:bg-teal-900/20 rounded-3xl border-2 border-teal-100 dark:border-teal-800 flex flex-col items-center justify-center gap-3 hover:bg-teal-100/50 dark:hover:bg-teal-900/30 hover:scale-[1.02] transition-all shadow-sm"
            >
              <span className="text-4xl">🫣</span>
              <span className="text-teal-700 dark:text-teal-400 font-bold">Tap to reveal</span>
            </button>
          ) : (
            <div className="w-full bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-xl p-6 animate-in fade-in zoom-in-95 duration-300 transition-colors">
              <div className="prose prose-lg text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                {learning.content}
              </div>
            </div>
          )}
        </div>

        {/* CONTROLS (Only show after reveal) */}
        {isRevealed && (
          <div className="animate-in slide-in-from-bottom-4 duration-500">
            <p className="text-center text-gray-500 dark:text-gray-400 text-sm mb-4 font-medium">
              How well did you remember this?
            </p>
            
            <div className="grid grid-cols-3 gap-3 mb-4">
              <button 
                onClick={() => setRecallQuality('poor')}
                className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${
                  recallQuality === 'poor' 
                    ? 'border-red-400 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 shadow-md transform scale-105' 
                    : 'border-transparent bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <span className="text-2xl">😵</span>
                <span className="text-xs font-bold">Forgot</span>
              </button>

              <button 
                onClick={() => setRecallQuality('partial')}
                className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${
                  recallQuality === 'partial' 
                    ? 'border-yellow-400 bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 shadow-md transform scale-105' 
                    : 'border-transparent bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <span className="text-2xl">😐</span>
                <span className="text-xs font-bold">Sort of</span>
              </button>

              <button 
                onClick={() => setRecallQuality('good')}
                className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${
                  recallQuality === 'good' 
                    ? 'border-green-400 bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 shadow-md transform scale-105' 
                    : 'border-transparent bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <span className="text-2xl">🙂</span>
                <span className="text-xs font-bold">Easy</span>
              </button>
            </div>

            <button 
              onClick={handleFinishReview}
              disabled={!recallQuality || isSaving}
              className="w-full py-4 bg-teal-600 text-white rounded-2xl font-bold text-lg hover:bg-teal-700 shadow-lg shadow-teal-100 dark:shadow-none disabled:opacity-50 disabled:shadow-none transition-all active:scale-[0.98]"
            >
              {isSaving ? 'Saving...' : 'Finish Review'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ReviewScreen;