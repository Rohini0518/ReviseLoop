import { useState, useEffect } from 'react';
import { supabase } from './AuthContext';
import { Loader2, Play, Clock, CheckCircle2, CloudOff } from 'lucide-react';
import { FilterType } from './App';

interface DashboardProps {
  user: any;
  profile: any;
  tempLearnings: any[];
  lastDbUpdate: number;
  onReviewNow: (count: number) => void;
  onAddLearning: () => void;
  onViewLearning: (learning: any) => void;
  onLogin: () => void;
}

export default function Dashboard({ user, profile, tempLearnings, lastDbUpdate, onReviewNow, onAddLearning, onViewLearning, onLogin }: DashboardProps) {
  const [loading, setLoading] = useState(true);
  const [dueCount, setDueCount] = useState(0);
  const [upcomingLearnings, setUpcomingLearnings] = useState<any[]>([]);

  useEffect(() => {
    let isMounted = true;

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const now = new Date();

        // Strict Today Definition (00:00 - 23:59 Local Time)
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        if (user) {
          // 1. Get Count of items strictly due TODAY
          // (Excludes Overdue items from past days, per requirement)
          const { count, error: countError } = await supabase
            .from('learnings')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .is('deleted_at', null) // Filter out trash
            .gte('next_review_at', startOfDay.toISOString()) // From 00:00
            .lte('next_review_at', endOfDay.toISOString());  // To 23:59

          if (countError) throw countError;

          // 2. Get Upcoming List
          // Shows Overdue + Future items, sorted by date (Standard upcoming view)
          const { data: upcoming, error: listError } = await supabase
            .from('learnings')
            .select('*')
            .eq('user_id', user.id)
            .is('deleted_at', null) // Filter out trash
            .order('next_review_at', { ascending: true }) 
            .limit(5);

          if (listError) throw listError;

          if (isMounted) {
            setDueCount(count || 0);
            setUpcomingLearnings(upcoming || []);
          }

        } else {
          // --- GUEST LOGIC ---
          const due = tempLearnings.filter(l => {
            // Filter out deleted items
            if (l.deleted_at) return false;

            if (l.next_review_at) {
              const d = new Date(l.next_review_at);
              // Strict today for guests too
              return d >= startOfDay && d <= endOfDay;
            }
            // Fallback for old temp items
            const created = new Date(l.created_at).getTime();
            const age = now.getTime() - created;
            const oneDay = 24 * 60 * 60 * 1000;
            return age >= oneDay && age < (oneDay * 2);
          });

          const upcoming = [...tempLearnings]
            .filter(l => !l.deleted_at) // Filter out deleted items
            .sort((a, b) => {
             const getTargetDate = (item: any) => {
                if (item.next_review_at) return new Date(item.next_review_at).getTime();
                return new Date(item.created_at).getTime() + (24 * 60 * 60 * 1000);
             };
             return getTargetDate(a) - getTargetDate(b);
          }).slice(0, 5);

          if (isMounted) {
            setDueCount(due.length);
            setUpcomingLearnings(upcoming);
          }
        }
      } catch (error) {
        console.error('Error loading dashboard:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDashboardData();

    return () => { isMounted = false; };
  }, [user, tempLearnings, lastDbUpdate]);

  const getFirstName = () => {
    if (profile?.full_name) return profile.full_name.split(' ')[0];
    return 'User';
  };

  const formatDueDate = (dateStr: string | null, createdStr: string) => {
    let targetDate;
    
    if (dateStr) {
      targetDate = new Date(dateStr);
    } else {
      targetDate = new Date(new Date(createdStr).getTime() + (24 * 60 * 60 * 1000));
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
    
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return 'overdue';
    if (diffDays === 0) return 'due today';
    if (diffDays === 1) return 'due tomorrow';
    return `in ${diffDays} days`;
  };

  const getStatusColor = (status: string) => {
     if (status === 'overdue') return 'text-red-600 dark:text-red-400 font-bold';
     if (status === 'due today') return 'text-amber-600 dark:text-amber-400 font-medium';
     if (status === 'due tomorrow') return 'text-teal-600 dark:text-teal-400';
     return 'text-gray-400 dark:text-gray-500';
  };

  return (
    <div className="px-4 py-6 pb-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-teal-700 dark:text-teal-700">
          👋 Hello, {user ? getFirstName() : 'Guest'}
        </h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
          Let's keep your memory sharp.
        </p>
      </div>

      <div className="mb-10">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-1 shadow-xl shadow-gray-200/50 dark:shadow-none border border-gray-100 dark:border-gray-700 transition-colors">
          <div className="bg-gradient-to-br from-teal-600 to-teal-700 rounded-xl p-6 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
            <div className="relative z-10">
              <div className="flex justify-between items-center mb-6">
                <div>
                   <h2 className="text-lg font-bold">Daily Review</h2>
                   <p className="text-teal-100 text-sm opacity-90">
                     {dueCount > 0 ? `You have ${dueCount} items pending` : "You are all caught up!"}
                   </p>
                </div>
                {dueCount === 0 && <CheckCircle2 size={28} className="text-teal-200" />}
                {dueCount > 0 && (
                   <div className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-sm">
                      {dueCount} Due
                   </div>
                )}
              </div>
              <button 
                onClick={() => onReviewNow(dueCount)}
                className="w-full bg-white text-teal-700 font-bold py-3.5 rounded-xl shadow-sm hover:bg-teal-50 active:scale-[0.98] transition-all flex items-center justify-center gap-2 group"
              >
                <Play size={18} className="fill-current" />
                {dueCount > 0 ? 'Review Now' : 'Review Ahead'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div>
        {/* Guest Safety Banner */}
        {!user && tempLearnings.length > 0 && (
          <div className="mb-6 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800 rounded-xl p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-800/50 rounded-full text-amber-600 dark:text-amber-400">
                <CloudOff size={18} />
              </div>
              <div className="text-sm">
                <p className="font-bold text-amber-900 dark:text-amber-100">Unsaved Work</p>
                <p className="text-amber-700 dark:text-amber-300 text-xs">You have {tempLearnings.length} temporary item{tempLearnings.length !== 1 ? 's' : ''}.</p>
              </div>
            </div>
            <button 
              onClick={onLogin}
              className="px-4 py-2 bg-amber-100 dark:bg-amber-800 text-amber-800 dark:text-amber-100 text-xs font-bold rounded-lg hover:bg-amber-200 dark:hover:bg-amber-700 transition-colors"
            >
              Login to Save
            </button>
          </div>
        )}

        <h3 className="text-sm font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
           <Clock size={14} />
           Up Next
        </h3>
        
        <div className="flex flex-col gap-3">
          {loading ? (
             <div className="py-8 flex justify-center"><Loader2 className="animate-spin text-gray-300 dark:text-gray-400" /></div>
          ) : upcomingLearnings.length === 0 ? (
             <div className="p-6 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-dashed border-gray-200 dark:border-gray-700 text-center">
               <p className="text-gray-800 dark:text-gray-800 text-sm mb-2">Your library is empty.</p>
               <button onClick={onAddLearning} className="text-teal-600 dark:text-teal-400 font-bold text-sm hover:underline">
                 + Add your first learning
               </button>
             </div>
          ) : (
            upcomingLearnings.map((learning) => {
              const status = formatDueDate(learning.next_review_at, learning.created_at);
              return (
                <button
                  key={learning.id}
                  onClick={() => onViewLearning(learning)}
                  className="w-full bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-between group hover:border-teal-200 dark:hover:border-teal-700/50 hover:shadow-md transition-all text-left"
                >
                  <div className="flex-1 pr-4">
                    <h4 className="font-semibold text-gray-800 dark:text-gray-200 line-clamp-1 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                      {learning.title}
                    </h4>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {/* Unsaved Badge on Card */}
                    {!user && (
                      <div 
                        onClick={(e) => { e.stopPropagation(); onLogin(); }}
                        className="flex items-center gap-1 px-2 py-1 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-md text-[10px] font-bold border border-amber-100 dark:border-amber-800 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-800/50"
                      >
                        <CloudOff size={10} />
                        UNSAVED
                      </div>
                    )}
                    <div className={`text-xs whitespace-nowrap px-2 py-1 rounded-md bg-gray-50 dark:bg-gray-700 ${getStatusColor(status)}`}>
                      {status}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}