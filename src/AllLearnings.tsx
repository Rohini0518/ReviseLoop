import { 
  ArrowLeft, 
  Search, 
  Brain, 
  Clock, 
  Calendar, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  ChevronLeft, 
  ChevronRight,
  Eye, 
  X,
  RotateCcw,
  Play 
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth, supabase } from './AuthContext';
import { calculateStars, renderStars } from './starCalculation';

const NORMAL_INTERVALS_DAYS = [1, 3, 7, 14, 30, 90];
const IMPORTANT_INTERVALS_DAYS = [1, 3, 5, 7, 14, 30, 90];

interface Learning {
  id: string;
  title: string | null;
  content: string;
  difficulty: number | string | null;
  important: boolean;
  created_at: string;
  next_review_at: string | null; 
  interval_index: number;
  last_reviewed_at: string | null;
  last_recall_quality: 'good' | 'partial' | 'poor' | null;
  deleted_at: string | null;
}

type FilterType = 'all' | 'fresh' | 'soon' | 'overdue' | 'today' | 'trash';

interface AllLearningsProps {
  onBack?: () => void;
  onLearningClick?: (learning: Learning) => void;
  tempLearnings?: any[];
  lastDbUpdate?: number;
  activeFilter?: FilterType;
  onUpdate?: () => void;
  onEdit?: (learning: Learning) => void;
}

function getNextReviewDate(learning: Learning): Date {
  if (learning.next_review_at) {
    return new Date(learning.next_review_at);
  }

  const baseTimestamp = learning.last_reviewed_at 
    ? new Date(learning.last_reviewed_at) 
    : new Date(learning.created_at);
    
  const intervals = learning.important ? IMPORTANT_INTERVALS_DAYS : NORMAL_INTERVALS_DAYS;
  const safeIndex = Math.min(learning.interval_index, intervals.length - 1);
  const intervalDays = intervals[safeIndex] || 1;
  
  return new Date(baseTimestamp.getTime() + intervalDays * 24 * 60 * 60 * 1000);
}

function AllLearnings({ 
  onBack, 
  onLearningClick, 
  tempLearnings = [], 
  lastDbUpdate, 
  activeFilter = 'all',
  onUpdate,
  onEdit 
}: AllLearningsProps) {
  
  const { user } = useAuth();
  const [learnings, setLearnings] = useState<Learning[]>([]);
  const [displayedLearnings, setDisplayedLearnings] = useState<Learning[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [viewingLearning, setViewingLearning] = useState<Learning | null>(null);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchLearnings() {
      setIsLoading(true);
      let dbData: Learning[] = [];

      if (user) {
        const { data } = await supabase
          .from('learnings')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        
        if (data) dbData = data as Learning[];
      }

      setLearnings([...(tempLearnings as Learning[]), ...dbData]);
      setIsLoading(false);
    }

    fetchLearnings();
  }, [user, tempLearnings, lastDbUpdate]);

  useEffect(() => {
    let result = learnings;

    if (activeFilter === 'trash') {
      result = result.filter(l => l.deleted_at !== null);
    } else {
      result = result.filter(l => l.deleted_at === null);

      const now = new Date();
      // Calculate boundaries for "Calendar-Based" Logic
      const startOfToday = new Date();
      startOfToday.setHours(0,0,0,0);
      
      const endOfToday = new Date();
      endOfToday.setHours(23,59,59,999);

      result = result.filter(l => {
        const createdAt = new Date(l.created_at);
        const nextReview = getNextReviewDate(l);

        if (activeFilter === 'fresh') {
          // Freshness is relative to "Now" (e.g. created 2 hours ago), so we keep 'now'
          const hoursSinceCreation = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
          return hoursSinceCreation <= 36;
        }
        
        if (activeFilter === 'overdue') {
          // Strictly "Before Today" (Yesterday and older)
          return nextReview < startOfToday;
        }

        if (activeFilter === 'today') {
           // Strictly "Inside Today"
           return nextReview >= startOfToday && nextReview <= endOfToday;
        }

        if (activeFilter === 'soon') {
          // Strictly "After Today" (Tomorrow and future)
          // AND within the next 48 hours relative to now (to keep it "Soon")
          const hoursUntilReview = (nextReview.getTime() - now.getTime()) / (1000 * 60 * 60);
          return nextReview > endOfToday && hoursUntilReview <= 48;
        }

        return true;
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(l => 
        (l.title && l.title.toLowerCase().includes(q)) || 
        (l.content && l.content.toLowerCase().includes(q))
      );
    }

    setDisplayedLearnings(result);
    const newTotalPages = Math.ceil(result.length / itemsPerPage) || 1;
    if (currentPage > newTotalPages) {
        setCurrentPage(1);
    }
  }, [learnings, activeFilter, searchQuery]);

  useEffect(() => {
    const handleClickOutside = () => setActiveMenuId(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleRestore = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveMenuId(null);

    const previousLearnings = [...learnings];
    setLearnings(prev => prev.map(l => l.id === id ? { ...l, deleted_at: null } : l));

    if (user) {
      const { error } = await supabase
        .from('learnings')
        .update({ deleted_at: null })
        .eq('id', id);

      if (error) {
        alert("Failed to restore. " + error.message);
        setLearnings(previousLearnings);
      } else {
        if (onUpdate) onUpdate();
      }
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    // --- FIX: Prevent default browser behavior (Reload/Submit) ---
    e.preventDefault();
    e.stopPropagation();
    
    const isTrashMode = activeFilter === 'trash';
    const isTemp = id.toString().startsWith('temp');
    const isPermanentDelete = isTrashMode || isTemp;

    const confirmMessage = isPermanentDelete 
      ? "This will delete the memory forever. Are you sure?" 
      : "Move to trash? You can restore it within 30 days.";

    if (!window.confirm(confirmMessage)) return;

    setActiveMenuId(null);

    const previousLearnings = [...learnings];
    
    // Optimistic UI Update
    if (isPermanentDelete) {
       setLearnings(prev => prev.filter(l => l.id !== id));
    } else {
       setLearnings(prev => prev.map(l => l.id === id ? { ...l, deleted_at: new Date().toISOString() } : l));
    }

    if (user && !isTemp) {
      try {
        if (isPermanentDelete) {
          const { error } = await supabase.from('learnings').delete().eq('id', id);
          if (error) throw error;
          
          if (onUpdate) onUpdate();
        } else {
          const { error } = await supabase
            .from('learnings')
            .update({ deleted_at: new Date().toISOString() })
            .eq('id', id);
            
          if (error) throw error;
          
          if (onUpdate) onUpdate();
        }
      } catch (error: any) {
        alert("Failed to delete. " + error.message);
        // Revert state if DB call fails
        setLearnings(previousLearnings);
      }
    } else if (isTemp) {
        if (onUpdate) onUpdate();
    }
  };

  const getRelativeTime = (date: Date) => {
    const now = new Date();
    const d = new Date(date); d.setHours(0,0,0,0);
    const n = new Date(now); n.setHours(0,0,0,0);
    
    const diffTime = d.getTime() - n.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Tomorrow";
    if (diffDays === -1) return "Yesterday";
    if (diffDays < 0) return `${Math.abs(diffDays)} days ago`;
    return `In ${diffDays} days`;
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Unknown date';
    try {
      return new Date(dateString).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric'
      });
    } catch (e) {
      return 'Invalid date';
    }
  };

  const truncateContent = (content: string) => {
    return content.length > 100 ? content.substring(0, 100) + '...' : content;
  };

  const getFilterName = () => {
    switch(activeFilter) {
      case 'fresh': return 'Fresh Learnings';
      case 'soon': return 'Due Soon';
      case 'overdue': return 'Overdue';
      case 'today': return 'Daily Review';
      case 'trash': return 'Trash Can';
      default: return '';
    }
  };

  const totalPages = Math.ceil(displayedLearnings.length / itemsPerPage);
  const paginatedLearnings = displayedLearnings.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col pb-20 transition-colors duration-200">
      <div className="px-4 py-4 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 shadow-sm sticky top-0 z-20 transition-colors">
        <div className="flex items-center mb-4">
          <button onClick={onBack} className="p-2 -ml-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
            <ArrowLeft size={24} />
          </button>
          <h1 className="flex-1 text-center font-semibold text-gray-800 dark:text-white">
            {activeFilter === 'all' ? 'All Learnings' : getFilterName()}
          </h1>
          <div className="w-8" />
        </div>

        {activeFilter === 'all' && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input 
              type="text"
              placeholder="Search your learnings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-100 dark:bg-gray-700 border-none rounded-xl text-gray-700 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-teal-500 focus:bg-white dark:focus:bg-gray-600 transition-all"
            />
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6">
        <main>
          {isLoading ? (
            <div className="text-center py-10 text-gray-400 dark:text-gray-500">Loading...</div>
          ) : displayedLearnings.length === 0 ? (
            <div className="text-center py-12 px-4">
               <p className="text-gray-600 dark:text-gray-300 mb-2">
                 {activeFilter === 'trash' ? 'Trash is empty.' : 'No learnings found.'}
               </p>
               {activeFilter === 'all' && <p className="text-gray-500 dark:text-gray-400 text-sm">Try adjusting your search.</p>}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {paginatedLearnings.map((learning) => {
                const nextReview = getNextReviewDate(learning);
                const isOverdue = nextReview < new Date();
                const isTrash = activeFilter === 'trash';
                // Logic to determine if we are in Action Mode (Health/Review) or Library Mode
                const isActionContext = ['fresh', 'soon', 'overdue', 'today'].includes(activeFilter || '');

                const difficultyLabel = 
                  learning.difficulty === 1 ? 'Easy' :
                  learning.difficulty === 3 ? 'Hard' :
                  learning.difficulty === 2 ? 'Medium' : 
                  typeof learning.difficulty === 'string' ? learning.difficulty : null;

                return (
                  <div 
                    key={learning.id} 
                    // --- FIX: Using transition-all to support BOTH Transform animations AND Dark Mode colors ---
                    className={`bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border relative transition-all duration-200 ${isTrash ? 'border-red-100 dark:border-red-900 bg-red-50/10 dark:bg-red-900/10' : 'border-gray-100 dark:border-gray-700'}`}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex gap-3">
                        <div className="mt-1 min-w-[20px]">
                          <Brain size={20} className={isTrash ? "text-gray-400 dark:text-gray-500" : "text-teal-600 dark:text-teal-400"} />
                        </div>
                        <div>
                          <h3 className={`font-bold text-lg leading-tight line-clamp-2 ${isTrash ? 'text-gray-600 dark:text-gray-400' : 'text-gray-900 dark:text-white'}`}>
                            {learning.title || 'Untitled Learning'}
                          </h3>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                            {isTrash ? `Deleted: ${formatDate(learning.deleted_at)}` : `Added: ${formatDate(learning.created_at)}`}
                          </p>
                        </div>
                      </div>

                      <div className="relative">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuId(activeMenuId === learning.id ? null : learning.id);
                          }}
                          className="p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"
                        >
                          <MoreVertical size={20} />
                        </button>

                        {activeMenuId === learning.id && (
                          <div className="absolute right-0 top-8 w-40 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                            
                            {!isTrash && (
                              <>
                                {/* Only show "Review Now" in menu if it's NOT the main button */}
                                {!isActionContext && (
                                  <button 
                                    onClick={(e) => { 
                                      e.stopPropagation(); 
                                      setActiveMenuId(null);
                                      if (onLearningClick) onLearningClick(learning); 
                                    }}
                                    className="w-full text-left px-4 py-3 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                                  >
                                    <Play size={14} /> Review Now
                                  </button>
                                )}

                                <button 
                                  onClick={(e) => { 
                                    e.stopPropagation(); 
                                    setActiveMenuId(null);
                                    if (onEdit) onEdit(learning); 
                                  }}
                                  className="w-full text-left px-4 py-3 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
                                >
                                  <Edit2 size={14} /> Edit
                                </button>
                              </>
                            )}

                            {isTrash && (
                               <button 
                                 onClick={(e) => handleRestore(learning.id, e)}
                                 className="w-full text-left px-4 py-3 text-sm text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/30 flex items-center gap-2 font-medium"
                               >
                                 <RotateCcw size={14} /> Restore
                               </button>
                            )}

                            <button 
                              onClick={(e) => handleDelete(learning.id, e)}
                              className="w-full text-left px-4 py-3 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center gap-2"
                            >
                              <Trash2 size={14} /> {isTrash ? 'Delete Forever' : 'Delete'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-gray-50 dark:border-gray-700 my-3"></div>

                    {!isTrash && (
                      <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm mb-4">
                        <div>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mb-0.5">Last reviewed</p>
                          <p className="font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                            <Clock size={14} className="text-gray-400 dark:text-gray-500" />
                            {learning.last_reviewed_at ? getRelativeTime(new Date(learning.last_reviewed_at)) : 'Never'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mb-0.5">Next review</p>
                          <p className={`font-medium flex items-center gap-1.5 ${isOverdue ? 'text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-gray-300'}`}>
                            <Calendar size={14} className="text-gray-400 dark:text-gray-500" />
                            {getRelativeTime(nextReview)}
                          </p>
                        </div>
                      </div>
                    )}

                    {!isTrash && (
                      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 mb-4">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Memory freshness</span>
                          <span className="text-xs font-bold text-teal-700 dark:text-teal-400"></span>
                        </div>
                        <div className="text-base">
                           {renderStars(calculateStars(
                             learning.last_reviewed_at, 
                             learning.interval_index, 
                             learning.last_recall_quality, 
                             learning.important
                           ))}
                        </div>
                        <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1.5">
                          Stars reflect how recently you reviewed this
                        </p>
                      </div>
                    )}

                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 leading-relaxed">
                      {truncateContent(learning.content)}
                    </p>
                    
                    <div className="flex items-center gap-3 text-xs mb-4">
                      {isTrash && (
                         <span className="px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 rounded-full font-bold uppercase tracking-tight">
                           In Trash
                         </span>
                      )}
                      {difficultyLabel && !isTrash && (
                        <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full font-medium">
                          {difficultyLabel}
                        </span>
                      )}
                      {learning.important && (
                        <span className="px-2 py-1 bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 rounded-full font-bold uppercase tracking-tight">
                          Important
                        </span>
                      )}
                    </div>

                    <div className="flex gap-2">
                      {isTrash ? (
                        <>
                          <button 
                            onClick={(e) => { 
                              e.stopPropagation(); 
                              setViewingLearning(learning); 
                            }}
                            className="px-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 font-bold rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 hover:text-gray-700 dark:hover:text-gray-200 transition-colors shadow-sm flex items-center justify-center gap-2"
                            title="Read Content"
                          >
                            <Eye size={20} />
                            <span className="text-xs hidden sm:block">View Only</span>
                          </button>
                          
                          <button 
                            onClick={(e) => handleRestore(learning.id, e)}
                            className="flex-1 py-3 bg-teal-50 dark:bg-teal-900/30 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-400 font-bold rounded-xl hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors shadow-sm flex items-center justify-center gap-2"
                          >
                            <RotateCcw size={18} /> Restore
                          </button>
                        </>
                      ) : isActionContext ? (
                        <button 
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            if (onLearningClick) onLearningClick(learning); 
                          }}
                          className="w-full py-3 bg-teal-600 text-white font-bold rounded-xl hover:bg-teal-700 transition-colors shadow-sm flex items-center justify-center gap-2"
                        >
                          <Play size={18} />
                          Review Now
                        </button>
                      ) : (
                        <button 
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            setViewingLearning(learning); 
                          }}
                          className="w-full py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 font-bold rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors shadow-sm flex items-center justify-center gap-2"
                        >
                          <Eye size={18} />
                          View Details
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          
          {displayedLearnings.length > itemsPerPage && (
            <div className="flex justify-center items-center gap-4 py-4 mt-2">
              <button 
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className={`p-2 rounded-full border ${currentPage === 1 ? 'text-gray-300 dark:text-gray-600 border-gray-200 dark:border-gray-700' : 'text-teal-600 dark:text-teal-400 border-teal-200 dark:border-teal-800 hover:bg-teal-50 dark:hover:bg-gray-800'}`}
              >
                <ChevronLeft size={20} />
              </button>
              
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Page {currentPage} of {totalPages}
              </span>
              
              <button 
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className={`p-2 rounded-full border ${currentPage === totalPages ? 'text-gray-300 dark:text-gray-600 border-gray-200 dark:border-gray-700' : 'text-teal-600 dark:text-teal-400 border-teal-200 dark:border-teal-800 hover:bg-teal-50 dark:hover:bg-gray-800'}`}
              >
                <ChevronRight size={20} />
              </button>
            </div>
          )}

        </main>
      </div>

      {viewingLearning && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 dark:bg-black/60 p-4 backdrop-blur-sm" onClick={() => setViewingLearning(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-lg max-h-[80vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex justify-between items-start bg-white dark:bg-gray-800 rounded-t-3xl transition-colors">
              <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white line-clamp-2">{viewingLearning.title}</h2>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Created on {formatDate(viewingLearning.created_at)}</p>
              </div>
              <button onClick={() => setViewingLearning(null)} className="p-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full text-gray-500 dark:text-gray-400 transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap text-lg">
                {viewingLearning.content}
              </p>
            </div>
            <div className="p-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/30 rounded-b-3xl">
               <button 
                  onClick={() => setViewingLearning(null)}
                  className="w-full py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 font-bold rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors shadow-sm"
               >
                  Close
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AllLearnings;