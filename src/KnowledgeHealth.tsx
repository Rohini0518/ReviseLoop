import { useEffect, useState } from 'react';
import { useAuth, supabase } from './AuthContext';
import { ArrowLeft } from 'lucide-react';

const NORMAL_INTERVALS_DAYS = [1, 3, 7, 14, 30, 90];
const IMPORTANT_INTERVALS_DAYS = [1, 3, 5, 7, 14, 30, 90];

interface Learning {
  id: string;
  created_at: string;
  interval_index: number;
  last_reviewed_at: string | null;
  important: boolean;
  deleted_at: string | null;
}

type FilterType = 'all' | 'fresh' | 'soon' | 'overdue';

function getNextReviewDate(learning: Learning): Date {
  const baseTimestamp = learning.last_reviewed_at 
    ? new Date(learning.last_reviewed_at) 
    : new Date(learning.created_at);
    
  const intervals = learning.important ? IMPORTANT_INTERVALS_DAYS : NORMAL_INTERVALS_DAYS;
  const safeIndex = Math.min(learning.interval_index, intervals.length - 1);
  const intervalDays = intervals[safeIndex] || 1;
  
  return new Date(baseTimestamp.getTime() + intervalDays * 24 * 60 * 60 * 1000);
}

interface KnowledgeHealthProps {
  onBack: () => void;
  tempLearnings?: any[];
  onFilterSelect: (type: FilterType) => void;
}

function KnowledgeHealth({ onBack, tempLearnings = [], onFilterSelect }: KnowledgeHealthProps) {
  const { user } = useAuth();
  const [stats, setStats] = useState({ fresh: 0, soon: 0, overdue: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function calculateStats() {
      setLoading(true);
      let allLearnings: Learning[] = [...(tempLearnings as Learning[])];

      if (user) {
        const { data } = await supabase
          .from('learnings')
          .select('*')
          .eq('user_id', user.id)
          .is('deleted_at', null);
        
        if (data) {
          allLearnings = [...allLearnings, ...data as Learning[]];
        }
      }

      const now = new Date();
      // --- FIX: Define Calendar Boundaries to match AllLearnings logic ---
      const startOfToday = new Date();
      startOfToday.setHours(0,0,0,0);
      
      const endOfToday = new Date();
      endOfToday.setHours(23,59,59,999);

      let fresh = 0;
      let soon = 0;
      let overdue = 0;

      allLearnings.forEach(learning => {
        // Double check to ignore soft-deleted items (redundant for DB, useful for mixed state)
        if (learning.deleted_at) return;

        const nextReview = getNextReviewDate(learning);
        const createdAt = new Date(learning.created_at);
        
        // Fresh: Created within last 36 hours (Remains Time-Based)
        if ((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60) <= 36) {
          fresh++;
        }

        // --- FIX: Calendar-Based Overdue (Strictly Yesterday or older) ---
        if (nextReview < startOfToday) {
          overdue++;
        }
        // --- FIX: Calendar-Based Soon (Strictly Tomorrow or later) ---
        // Must be > endOfToday AND within 48h relative to now
        else if (nextReview > endOfToday && (nextReview.getTime() - now.getTime()) / (1000 * 60 * 60) <= 48) {
          soon++;
        }
      });

      setStats({ fresh, soon, overdue });
      setLoading(false);
    }

    calculateStats();
  }, [user, tempLearnings]);

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900 flex flex-col transition-colors duration-200">
      <div className="px-4 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center sticky top-0 bg-white dark:bg-gray-900 z-10 transition-colors">
        <button onClick={onBack} className="p-2 -ml-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
          <ArrowLeft size={24} />
        </button>
        <h1 className="flex-1 text-center font-bold text-gray-900 dark:text-white">Knowledge Health</h1>
        <div className="w-8" />
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-teal-50 dark:bg-teal-900/30 rounded-full mb-4">
            <Activity size={32} className="text-teal-600 dark:text-teal-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Your Brain Stats</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Overview of your learning progress</p>
        </div>

        {loading ? (
          <div className="text-center py-10 text-gray-400 dark:text-gray-500">Calculating health...</div>
        ) : (
          <div className="grid gap-4">
            <div onClick={() => onFilterSelect('fresh')} className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
              <div className="flex items-center gap-4">
                <span className="text-3xl">🟢</span>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Fresh learnings</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Added in last 36 hours</p>
                </div>
              </div>
              <span className="text-3xl font-bold text-gray-800 dark:text-white">{stats.fresh}</span>
            </div>

            <div onClick={() => onFilterSelect('soon')} className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
              <div className="flex items-center gap-4">
                <span className="text-3xl">🟡</span>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Needs review soon</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Due within next 2 days</p>
                </div>
              </div>
              <span className="text-3xl font-bold text-gray-800 dark:text-white">{stats.soon}</span>
            </div>

            <div onClick={() => onFilterSelect('overdue')} className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
              <div className="flex items-center gap-4">
                <span className="text-3xl">🔴</span>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Overdue</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Items needing attention</p>
                </div>
              </div>
              <span className="text-3xl font-bold text-gray-800 dark:text-white">{stats.overdue}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Helper icon component since we don't import Activity globally in this file
function Activity({ size, className }: { size: number, className: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
    </svg>
  );
}

export default KnowledgeHealth;