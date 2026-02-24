import { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf'; 
import { ArrowLeft, Download, Trash2, PauseCircle, PlayCircle, Check, AlertTriangle, Save, X, Lock, FileText, Moon, Sun, Clock, Loader2 } from 'lucide-react'; 
import { useAuth, supabase } from './AuthContext';

interface SettingsProps {
  onBack: () => void;
  onSignOut: () => void;
  // NEW: Added these so the links actually work
  onTermsClick?: () => void;
  onPrivacyClick?: () => void;
}

export default function Settings({ onBack, onSignOut, onTermsClick, onPrivacyClick }: SettingsProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
    
  // Profile Data
  const [profile, setProfile] = useState<any>(null);
  const [reminderMethod, setReminderMethod] = useState<'email' | 'whatsapp' | 'paused' | null>(null);
    
  // --- Reminder Preference Data ---
  const [preferredTime, setPreferredTime] = useState<string>('morning');
  const [customHour, setCustomHour] = useState<number>(9); // Default 9 AM
  const [userTimezone, setUserTimezone] = useState<string>('UTC');

  // --- Save Feedback State ---
  const [prefStatus, setPrefStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [statusMessage, setStatusMessage] = useState('');

  // Edit States
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [tempPhone, setTempPhone] = useState('');
    
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [tempEmail, setTempEmail] = useState('');

  // Modals
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showChangeWarning, setShowChangeWarning] = useState(false);
  const [hasConfirmed, setHasConfirmed] = useState(false);
    
  // Pending Change Data
  const [pendingChange, setPendingChange] = useState<{ type: 'phone' | 'email', value: string, isLocking: boolean } | null>(null);

  // --- Dark Mode State ---
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    fetchProfile();
    
    // --- Check Initial Theme ---
    const stored = localStorage.getItem('looprecall_theme');
    const system = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (stored === 'dark' || (!stored && system)) {
      setIsDarkMode(true);
    }

    // --- Detect Timezone ---
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setUserTimezone(tz);

  }, [user]);

  // --- Toggle Theme Function ---
  const toggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    localStorage.setItem('looprecall_theme', newMode ? 'dark' : 'light');
    // Dispatch event so App.tsx updates the html class
    window.dispatchEvent(new Event('looprecall_theme_change'));
  };

  async function fetchProfile() {
    if (!user) return;
    setLoading(true);
    
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
      
    if (data) {
      setProfile(data);
      setReminderMethod(data.reminder_method || 'email');
      
      // --- Load Preferences if they exist ---
      if (data.preferred_reminder_time) setPreferredTime(data.preferred_reminder_time);
      if (data.custom_reminder_hour) setCustomHour(data.custom_reminder_hour);

      const rawPhone = data.Phone || '';
      const isJunkPhone = rawPhone.includes('@'); 
      const cleanPhone = isJunkPhone ? '' : rawPhone;
      
      setTempPhone(cleanPhone.startsWith('91') ? cleanPhone.slice(2) : cleanPhone);

      const isFake = user.email?.endsWith('@looprecall.local');
      setTempEmail(isFake ? (data.email_secondary || '') : user.email || '');
    }
    setLoading(false);
  }

  // --- LOGIC: Validation ---
  const isValidIndianPhone = (num: string) => /^[6-9]\d{9}$/.test(num);
  const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  // --- LOGIC: Handle Save Request ---
  const handleSaveAttempt = (type: 'phone' | 'email') => {
    if (profile?.contact_info_locked) {
        alert("🔒 Security Lock\n\nYou have already updated your contact details once. To prevent spam, further changes are restricted.\n\nPlease contact support.");
        return;
    }

    let valueToSave = '';
    if (type === 'phone') {
        const cleanNum = tempPhone.replace(/\D/g, '');
        if (!isValidIndianPhone(cleanNum)) {
            alert("Please enter a valid 10-digit Indian mobile number.");
            return;
        }
        valueToSave = cleanNum;
    } else {
        if (!isValidEmail(tempEmail)) {
            alert("Please enter a valid email address.");
            return;
        }
        valueToSave = tempEmail;
    }

    const currentPhone = profile?.Phone || '';
    const hasRealPhone = currentPhone && !currentPhone.includes('@');
    
    const isFirstAdd = type === 'phone' ? !hasRealPhone : (!user?.email || user.email.endsWith('@looprecall.local')) && !profile?.email_secondary;

    if (isFirstAdd) {
        setPendingChange({ type, value: valueToSave, isLocking: false });
    } else {
        setPendingChange({ type, value: valueToSave, isLocking: true });
    }

    setHasConfirmed(false); 
    setShowChangeWarning(true); 
  };

  const executeSave = async (type: 'phone' | 'email', value: string, shouldLock: boolean) => {
    if (!user) return;

    const updates: any = {};
    
    // --- FIX: Clear Error on Save ---
    updates.pause_reason = null; // Always clear the error flag when user fixes settings
    
    if (type === 'phone') {
        updates.Phone = `91${value}`;
        updates.reminder_method = 'whatsapp'; 
    } else {
        updates.email_secondary = value;
        updates.reminder_method = 'email'; 
    }

    if (shouldLock) {
        updates.contact_info_locked = true;
    }

    const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id);

    if (!error) {
        // --- Optimistic Update (Prevent Race Condition) ---
        setProfile((prev: any) => ({
            ...prev,
            ...updates
        }));

        if (type === 'phone') {
            setIsEditingPhone(false);
            setReminderMethod('whatsapp');
        } else {
            setIsEditingEmail(false);
            setReminderMethod('email');
        }
        setShowChangeWarning(false);
    } else {
        // --- UPDATED ERROR HANDLING FOR UNIQUE CONSTRAINT ---
        // Code 23505 = Unique Violation (Duplicate Entry)
        if (error.code === '23505') {
            alert("⛔ This Phone Number or Email is already linked to another account.\n\nPlease use a different one.");
        } else {
            alert("Failed to update settings. Please try again.");
        }
    }
  };

  // --- Save Preference Logic WITH FEEDBACK ---
  const savePreference = async (newTime: string, newHour?: number) => {
    if (!user) return;
    
    setPrefStatus('saving'); // Show spinner

    // Determine the hour to save AND display text
    let hourToSave = 9; 
    let displayTime = "9:00 AM";

    if (newTime === 'morning') { hourToSave = 9; displayTime = "9:00 AM"; }
    if (newTime === 'afternoon') { hourToSave = 13; displayTime = "1:00 PM"; }
    if (newTime === 'evening') { hourToSave = 19; displayTime = "7:00 PM"; }
    
    if (newTime === 'custom' && newHour !== undefined) {
        hourToSave = newHour;
        displayTime = newHour === 0 ? 'Midnight' : newHour === 12 ? 'Noon' : newHour > 12 ? `${newHour - 12}:00 PM` : `${newHour}:00 AM`;
    }

    // Update Local State immediately
    setPreferredTime(newTime);
    if (newHour !== undefined) setCustomHour(newHour);

    // Update DB
    const { error } = await supabase
        .from('profiles')
        .update({
            preferred_reminder_time: newTime,
            custom_reminder_hour: hourToSave,
            timezone: userTimezone // Save timezone so backend knows user's local time
        })
        .eq('id', user.id);

    if (error) {
        console.error("Failed to save preference:", error);
        setPrefStatus('idle'); // Stop spinner
    } else {
        // Success Feedback
        setPrefStatus('saved');
        setStatusMessage(`Updated! You'll be reminded around ${displayTime}.`);
        
        // Hide message after 4 seconds
        setTimeout(() => setPrefStatus('idle'), 4000);
    }
  };

  const togglePause = async () => {
    if (!user) return;
    
    const isWhatsAppLogin = user.email?.endsWith('@looprecall.local');
    const rawPhone = profile?.Phone || '';
    const hasRealPhone = rawPhone && !rawPhone.includes('@');
    const hasSecondaryEmail = !!profile?.email_secondary;

    let resumeMethod = 'email'; 

    if (isWhatsAppLogin) {
        resumeMethod = hasSecondaryEmail ? 'email' : 'whatsapp';
    } else {
        resumeMethod = hasRealPhone ? 'whatsapp' : 'email';
    }

    const newStatus = reminderMethod === 'paused' ? resumeMethod : 'paused';

    const { error } = await supabase.from('profiles').update({ reminder_method: newStatus }).eq('id', user.id);
    if (!error) setReminderMethod(newStatus as any);
  };

  const updateMethod = async (method: 'email' | 'whatsapp') => {
    if (!user) return;
    const { error } = await supabase.from('profiles').update({ reminder_method: method }).eq('id', user.id);
    if (!error) setReminderMethod(method);
  };

  const handleExport = async () => {
    if (!user) return;
    const { data: learnings } = await supabase.from('learnings').select('title, content, created_at, next_review_at, difficulty').eq('user_id', user.id);
    if (!learnings || learnings.length === 0) { alert("No data to export."); return; }

    const headers = ["Title", "Content", "Created At", "Next Review", "Difficulty"];
    const csvContent = [headers.join(','), ...learnings.map(l => {
        const title = `"${(l.title || '').replace(/"/g, '""')}"`;
        const content = `"${(l.content || '').replace(/"/g, '""')}"`;
        return [title, content, l.created_at, l.next_review_at, l.difficulty].join(',');
    })].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `looprecall_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --- PDF Export Function ---
  const handleExportPDF = async () => {
    if (!user) return;
    const { data: learnings } = await supabase.from('learnings').select('title, content, created_at, next_review_at, difficulty').eq('user_id', user.id);
    if (!learnings || learnings.length === 0) { alert("No data to export."); return; }

    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.setTextColor(13, 148, 136); // Teal color
    doc.text("LoopRecall Learning Data", 14, 22);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Exported on ${new Date().toLocaleDateString()}`, 14, 30);
    
    let y = 45;
    
    learnings.forEach((item) => {
        // Page break check
        if (y > 270) {
            doc.addPage();
            y = 20;
        }

        // Title
        doc.setFontSize(12);
        doc.setTextColor(0);
        doc.setFont("helvetica", "bold");
        doc.text(item.title || "Untitled", 14, y);
        
        // Metadata line
        y += 6;
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(100);
        const diff = item.difficulty === 1 ? 'Easy' : item.difficulty === 3 ? 'Hard' : 'Medium';
        const date = new Date(item.next_review_at).toLocaleDateString();
        doc.text(`Difficulty: ${diff}  •  Next Review: ${date}`, 14, y);
        
        // Content (Truncated to avoid layout breaking)
        y += 6;
        doc.setTextColor(60);
        const rawContent = (item.content || "").replace(/(\r\n|\n|\r)/gm, " ");
        // Limit to ~150 chars for clean PDF list view
        const contentPreview = rawContent.length > 150 ? rawContent.substring(0, 150) + "..." : rawContent;
        
        const lines = doc.splitTextToSize(contentPreview, 180);
        doc.text(lines, 14, y);
        
        y += (lines.length * 5) + 10; // Spacing for next item
    });

    doc.save(`looprecall_export_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    const confirm = window.confirm("Are you sure? This cannot be undone.");
    if (!confirm) return;
    
    await supabase.from('learnings').delete().eq('user_id', user.id);
    await supabase.from('profiles').delete().eq('id', user.id);
    onSignOut();
  };

  if (loading) return <div className="p-8 text-center text-gray-500 dark:text-gray-400">Loading settings...</div>;

  const isPaused = reminderMethod === 'paused';
  const isWhatsApp = reminderMethod === 'whatsapp';
  const isEmail = reminderMethod === 'email';
    
  const isFakeEmail = user?.email?.endsWith('@looprecall.local');
  const displayName = profile?.full_name || 'User';
    
  const rawDisplayPhone = profile?.Phone || '';
  const isJunkPhone = rawDisplayPhone.includes('@');
  const displayPhone = isJunkPhone ? '' : rawDisplayPhone.replace(/^91/, '');
  const displayEmail = isFakeEmail ? (profile?.email_secondary || '') : user?.email;
    
  const hasPhone = !!displayPhone; 
  const hasEmail = !!displayEmail;
  const isLocked = profile?.contact_info_locked;

  const isWhatsAppLogin = isFakeEmail; 
  const isEmailLogin = !isFakeEmail;
  const identityText = isWhatsAppLogin ? `+${user?.user_metadata?.phone_number || ''}` : user?.email;

  // --- LOGIC: Disable "Going Back" ---
  const disableWhatsApp = isWhatsAppLogin && hasEmail;
  const disableEmail = isEmailLogin && hasPhone;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col transition-colors duration-200">
      <div className="px-4 py-4 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 shadow-sm sticky top-0 z-20 flex items-center transition-colors">
        <button onClick={onBack} className="p-2 -ml-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
          <ArrowLeft size={24} />
        </button>
        <h1 className="flex-1 text-center font-bold text-gray-800 dark:text-white text-lg">Settings</h1>
        <div className="w-8" />
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        
        {/* Account Section */}
        <section>
          <h2 className="text-sm font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3 px-1">Account</h2>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
            
            <div className="mb-4 flex items-center gap-3">
               <div className="w-10 h-10 bg-teal-100 dark:bg-teal-900/30 rounded-full flex items-center justify-center text-teal-700 dark:text-teal-400 font-bold">
                 {displayName.charAt(0).toUpperCase()}
               </div>
               <div>
                  <p className="text-gray-900 dark:text-white font-bold text-lg">{displayName}</p>
                  <p className="text-xs text-gray-400 font-medium">{identityText}</p>
               </div>
            </div>

            <div className="h-px bg-gray-50 dark:bg-gray-700 my-4"></div>

            {/* Email Field */}
            <div className="mb-4">
                <div className="flex justify-between items-center mb-1">
                    <label className="text-xs text-gray-400 block">Email </label>
                    {!isEmailLogin && !isEditingEmail && (
                        <button 
                            onClick={() => {
                                if (isLocked) {
                                    alert("🔒 This field is locked. You have already updated it once. Contact Support");
                                } else {
                                    setTempEmail(displayEmail || ''); 
                                    setIsEditingEmail(true);
                                }
                            }} 
                            className={`${isLocked ? 'text-gray-400' : 'text-teal-600 dark:text-teal-400'} text-xs font-bold flex items-center gap-1`}
                        >
                            {isLocked && <Lock size={10} />}
                            {displayEmail ? 'Change' : 'Add Email For Reminders ?'}
                        </button>
                    )}
                </div>
                {isEditingEmail ? (
                    <div className="flex gap-2">
                        <input 
                            type="email" 
                            value={tempEmail}
                            onChange={(e) => setTempEmail(e.target.value)}
                            placeholder="name@email.com"
                            className="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 focus:ring-2 focus:ring-teal-500 outline-none text-sm dark:text-white"
                        />
                        <button onClick={() => handleSaveAttempt('email')} className="p-2 bg-teal-600 text-white rounded-lg"><Save size={18} /></button>
                        <button onClick={() => setIsEditingEmail(false)} className="p-2 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-lg"><X size={18} /></button>
                    </div>
                ) : (
                    <p className="text-gray-900 dark:text-white font-medium">{displayEmail || 'No email set'}</p>
                )}
            </div>

            {/* Phone Field */}
            <div>
                <div className="flex justify-between items-center mb-1">
                    <label className="text-xs text-gray-400 block">WhatsApp Number</label>
                    {!isWhatsAppLogin && !isEditingPhone && (
                        <button 
                            onClick={() => {
                                if (isLocked) {
                                    alert("🔒 This field is locked. You have already updated it once. Contact Support");
                                } else {
                                    setTempPhone(displayPhone); 
                                    setIsEditingPhone(true);
                                }
                            }} 
                            className={`${isLocked ? 'text-gray-400' : 'text-teal-600 dark:text-teal-400'} text-xs font-bold flex items-center gap-1`}
                        >
                            {isLocked && <Lock size={10} />}
                            {displayPhone ? 'Change' : 'Add WhatsApp Number For Reminders'}
                        </button>
                    )}
                </div>
                {isEditingPhone ? (
                    <div className="flex gap-2">
                        <span className="flex items-center text-gray-400 text-sm font-bold pl-1">+91</span>
                        <input 
                            type="tel" 
                            value={tempPhone}
                            onChange={(e) => setTempPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                            placeholder="9876543210"
                            className="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 focus:ring-2 focus:ring-teal-500 outline-none text-sm dark:text-white"
                        />
                        <button onClick={() => handleSaveAttempt('phone')} className="p-2 bg-teal-600 text-white rounded-lg"><Save size={18} /></button>
                        <button onClick={() => setIsEditingPhone(false)} className="p-2 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-lg"><X size={18} /></button>
                    </div>
                ) : (
                    <p className="text-gray-900 dark:text-white font-medium">{displayPhone ? `+91 ${displayPhone}` : 'No number set'}</p>
                )}
            </div>

          </div>
        </section>

        {/* --- Appearance Section --- */}
        <section>
          <h2 className="text-sm font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3 px-1">Appearance</h2>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-2 shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
            <button onClick={toggleTheme} className="w-full text-left px-4 py-4 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl transition-colors">
              <div className="flex items-center gap-3">
                {isDarkMode ? <Moon size={20} className="text-teal-500" /> : <Sun size={20} className="text-gray-400 dark:text-gray-300" />}
                <span className="text-gray-700 dark:text-gray-200 font-medium">Dark Mode</span>
              </div>
              <div className={`w-10 h-6 rounded-full p-1 transition-colors duration-200 ${isDarkMode ? 'bg-teal-600' : 'bg-gray-200 dark:bg-gray-600'}`}>
                <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${isDarkMode ? 'translate-x-4' : 'translate-x-0'}`} />
              </div>
            </button>
          </div>
        </section>

        {/* Reminders Section */}
        <section>
          <h2 className="text-sm font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3 px-1">Reminders</h2>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 space-y-4 transition-colors">
            
            {/* --- Smart Error Display --- */}
            {isPaused && profile?.pause_reason ? (
              <div className="w-full py-4 px-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 flex flex-col gap-2">
                 <div className="flex items-center gap-2 text-red-700 dark:text-red-400 font-bold text-sm">
                    <AlertTriangle size={18} />
                    <span>Delivery Failed</span>
                 </div>
                 <p className="text-xs text-red-600 dark:text-red-300 leading-relaxed">
                   {profile.pause_reason}. Please fix your details above to resume.
                 </p>
              </div>
            ) : (
              <button onClick={togglePause} className={`w-full py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-bold transition-all ${isPaused ? 'bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-400 border border-teal-200 dark:border-teal-800' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-transparent'}`}>
                {isPaused ? <PlayCircle size={18} /> : <PauseCircle size={18} />}
                {isPaused ? "Resume Reminders" : "Pause Reminders"}
              </button>
            )}

            {!isPaused && (
              <div className="space-y-3 pt-2">
                
                {hasPhone && (
                  <label className={`flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-700 transition-colors ${disableWhatsApp ? 'opacity-50 cursor-not-allowed bg-gray-50 dark:bg-gray-800' : 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700'}`}>
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${isWhatsApp ? 'border-teal-500 bg-teal-500' : 'border-gray-300 dark:border-gray-500'}`}>
                      {isWhatsApp && <Check size={12} className="text-white" />}
                    </div>
                    <input 
                        type="radio" 
                        name="reminder" 
                        className="hidden" 
                        checked={isWhatsApp} 
                        disabled={disableWhatsApp} 
                        onChange={() => updateMethod('whatsapp')} 
                    />
                    <div className="flex-1">
                      <span className="text-gray-900 dark:text-white font-medium block">WhatsApp Reminders</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Get reminders on WhatsApp</span>
                    </div>
                  </label>
                )}

                {hasEmail && (
                  <label className={`flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-700 transition-colors ${disableEmail ? 'opacity-50 cursor-not-allowed bg-gray-50 dark:bg-gray-800' : 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700'}`}>
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${isEmail ? 'border-teal-500 bg-teal-500' : 'border-gray-300 dark:border-gray-500'}`}>
                      {isEmail && <Check size={12} className="text-white" />}
                    </div>
                    <input 
                        type="radio" 
                        name="reminder" 
                        className="hidden" 
                        checked={isEmail} 
                        disabled={disableEmail} 
                        onChange={() => updateMethod('email')} 
                    />
                    <div className="flex-1">
                      <span className="text-gray-900 dark:text-white font-medium block">Email Reminders</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Get reminders via email</span>
                    </div>
                  </label>
                )}
                
                {!hasPhone && !hasEmail && (
                    <p className="text-center text-gray-400 text-xs py-2">Add a phone or email to enable reminders.</p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* --- Preferred Time Section --- */}
        <section>
          <h2 className="text-sm font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3 px-1">Preferred Time</h2>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-700 space-y-4 transition-colors">
             <div className="flex items-center gap-2 mb-2 text-gray-500 dark:text-gray-400 text-xs">
                <Clock size={14} />
                <span>We'll try to send reminders around this time.</span>
             </div>

             <div className="grid grid-cols-1 gap-3">
                {/* Option: Morning */}
                <label className={`flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-700 transition-colors cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700`}>
                   <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${preferredTime === 'morning' ? 'border-teal-500 bg-teal-500' : 'border-gray-300 dark:border-gray-500'}`}>
                      {preferredTime === 'morning' && <Check size={12} className="text-white" />}
                   </div>
                   <input type="radio" name="prefTime" className="hidden" checked={preferredTime === 'morning'} onChange={() => savePreference('morning')} />
                   <div>
                      <span className="text-gray-900 dark:text-white font-medium text-sm block">Morning</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Around 9:00 AM</span>
                   </div>
                </label>

                {/* Option: Afternoon */}
                <label className={`flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-700 transition-colors cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700`}>
                   <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${preferredTime === 'afternoon' ? 'border-teal-500 bg-teal-500' : 'border-gray-300 dark:border-gray-500'}`}>
                      {preferredTime === 'afternoon' && <Check size={12} className="text-white" />}
                   </div>
                   <input type="radio" name="prefTime" className="hidden" checked={preferredTime === 'afternoon'} onChange={() => savePreference('afternoon')} />
                   <div>
                      <span className="text-gray-900 dark:text-white font-medium text-sm block">Afternoon</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Around 1:00 PM</span>
                   </div>
                </label>

                {/* Option: Evening */}
                <label className={`flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-700 transition-colors cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700`}>
                   <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${preferredTime === 'evening' ? 'border-teal-500 bg-teal-500' : 'border-gray-300 dark:border-gray-500'}`}>
                      {preferredTime === 'evening' && <Check size={12} className="text-white" />}
                   </div>
                   <input type="radio" name="prefTime" className="hidden" checked={preferredTime === 'evening'} onChange={() => savePreference('evening')} />
                   <div>
                      <span className="text-gray-900 dark:text-white font-medium text-sm block">Evening</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Around 7:00 PM</span>
                   </div>
                </label>

                {/* Option: Custom */}
                <label className={`flex items-center gap-3 p-3 rounded-xl border border-gray-100 dark:border-gray-700 transition-colors cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700`}>
                   <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${preferredTime === 'custom' ? 'border-teal-500 bg-teal-500' : 'border-gray-300 dark:border-gray-500'}`}>
                      {preferredTime === 'custom' && <Check size={12} className="text-white" />}
                   </div>
                   <input type="radio" name="prefTime" className="hidden" checked={preferredTime === 'custom'} onChange={() => savePreference('custom', customHour)} />
                   <div>
                      <span className="text-gray-900 dark:text-white font-medium text-sm block">Custom Time</span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">Choose your own hour</span>
                   </div>
                </label>
             </div>

             {/* Custom Time Dropdown */}
             {preferredTime === 'custom' && (
                <div className="mt-2 pl-2">
                    <label className="text-xs text-gray-500 dark:text-gray-400 block mb-1">Pick an hour (0-23)</label>
                    <select 
                        value={customHour} 
                        onChange={(e) => savePreference('custom', parseInt(e.target.value))}
                        className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-teal-500 dark:text-white"
                    >
                        {Array.from({ length: 24 }).map((_, i) => (
                            <option key={i} value={i}>
                                {i === 0 ? '12 AM (Midnight)' : i === 12 ? '12 PM (Noon)' : i > 12 ? `${i - 12} PM` : `${i} AM`}
                            </option>
                        ))}
                    </select>
                </div>
             )}

             {/* --- STATUS BANNER --- */}
             {prefStatus === 'saving' && (
                 <div className="flex items-center justify-center gap-2 p-3 bg-gray-50 dark:bg-gray-700 rounded-xl">
                     <Loader2 className="animate-spin text-teal-600 dark:text-teal-400" size={16} />
                     <span className="text-xs font-medium text-gray-500 dark:text-gray-300">Saving...</span>
                 </div>
             )}
             {prefStatus === 'saved' && (
                 <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl animate-in fade-in slide-in-from-top-1">
                     <Check size={16} className="text-green-600 dark:text-green-400" />
                     <span className="text-xs font-bold text-green-700 dark:text-green-400">{statusMessage}</span>
                 </div>
             )}

          </div>
        </section>

        <section>
          <h2 className="text-sm font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3 px-1">Your Data</h2>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-2 shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
            <button onClick={handleExport} className="w-full text-left px-4 py-4 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl transition-colors">
              <Download size={20} className="text-gray-400" />
              <span className="text-gray-700 dark:text-gray-200 font-medium">Export My Full data (CSV)</span>
            </button>
            <div className="border-t border-gray-50 dark:border-gray-700"></div>
            
            {/* --- PDF Export Button --- */}
            <button onClick={handleExportPDF} className="w-full text-left px-4 py-4 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl transition-colors">
              <FileText size={20} className="text-gray-400" />
              <span className="text-gray-700 dark:text-gray-200 font-medium">Download Visual Summary (PDF)</span>
            </button>

            <div className="border-t border-gray-50 dark:border-gray-700"></div>
            <button onClick={() => setShowDeleteConfirm(true)} className="w-full text-left px-4 py-4 flex items-center gap-3 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors group">
              <Trash2 size={20} className="text-red-400 group-hover:text-red-500" />
              <span className="text-red-600 dark:text-red-400 font-medium">Delete my account</span>
            </button>
          </div>
        </section>

        <div className="text-center pt-4 pb-8">
          <p className="text-xs text-gray-400 dark:text-gray-600">LoopRecall v1.0</p>
          <div className="flex justify-center gap-4 mt-2">
            {/* NEW: Updated Footer Links */}
            <button onClick={onPrivacyClick} className="text-xs text-gray-500 dark:text-gray-500 underline hover:text-teal-600">Privacy Policy</button>
            <button onClick={onTermsClick} className="text-xs text-gray-500 dark:text-gray-500 underline hover:text-teal-600">Terms of Use</button>
          </div>
        </div>
      </div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/40 dark:bg-black/60 flex items-center justify-center px-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl animate-in zoom-in-95">
             <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
               <AlertTriangle className="text-red-600 dark:text-red-400" size={24} />
             </div>
             <h3 className="text-xl font-bold text-center text-gray-900 dark:text-white mb-2">Delete everything?</h3>
             <p className="text-center text-gray-500 dark:text-gray-400 text-sm mb-6">This will permanently delete your account.</p>
             <div className="flex gap-3">
               <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-bold rounded-xl">Cancel</button>
               <button onClick={handleDeleteAccount} className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl">Delete</button>
             </div>
          </div>
        </div>
      )}

      {showChangeWarning && pendingChange && (
        <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center px-4 backdrop-blur-md">
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl animate-in zoom-in-95">
             <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
               <AlertTriangle className="text-amber-600 dark:text-amber-400" size={24} />
             </div>
             
             {/* DYNAMIC TITLE */}
             <h3 className="text-xl font-bold text-center text-gray-900 dark:text-white mb-2">
                 {pendingChange.isLocking ? "⚠️ Final Warning" : "Switching Reminders"}
             </h3>
             
             {/* DYNAMIC MESSAGE BODY */}
             <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl mb-4 text-sm text-left">
               {pendingChange.isLocking ? (
                   // MESSAGE FOR 2ND CHANGE (LOCKING)
                   <>
                       <p className="mb-2 font-bold text-red-600 dark:text-red-400">This is your LAST allowed change.</p>
                       <ul className="list-disc pl-4 space-y-1 text-gray-600 dark:text-gray-300">
                         <li>Your contact info will be <strong>LOCKED</strong> forever after this.</li>
                         <li>You will need to contact support to change it again.</li>
                       </ul>
                   </>
               ) : (
                   // MESSAGE FOR 1ST SWITCH
                   <>
                       <p className="mb-2 dark:text-gray-200">You are switching reminders to <strong>{pendingChange.type === 'phone' ? 'WhatsApp' : 'Email'}</strong>.</p>
                       <ul className="list-disc pl-4 space-y-1 text-gray-600 dark:text-gray-300">
                         <li>You will <strong>STOP</strong> receiving {pendingChange.type === 'phone' ? 'Email' : 'WhatsApp'} reminders.</li>
                         <li>You can only change your reminder channel a limited number of times. Once changed, you cannot switch back to the original method.</li>
                       </ul>
                   </>
               )}
             </div>
             
             {/* CHECKBOX OATH (Required for BOTH) */}
             <div className="mb-6 flex items-start gap-3 px-1">
                <input 
                  type="checkbox" 
                  id="confirm-oath"
                  checked={hasConfirmed}
                  onChange={(e) => setHasConfirmed(e.target.checked)}
                  className="mt-1 w-5 h-5 rounded border-gray-300 dark:border-gray-600 text-teal-600 focus:ring-teal-500"
                />
                <label htmlFor="confirm-oath" className="text-xs text-gray-500 dark:text-gray-400 leading-tight">
                  {pendingChange.type === 'phone' 
                    ? "I confirm this number is active on WhatsApp." 
                    : "I have checked for typos (e.g., gmail.com)."}
                </label>
             </div>

             <div className="flex gap-3">
               <button onClick={() => setShowChangeWarning(false)} className="flex-1 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-bold rounded-xl">Cancel</button>
               <button 
                 disabled={!hasConfirmed}
                 onClick={() => executeSave(pendingChange.type, pendingChange.value, pendingChange.isLocking)} 
                 className={`flex-1 py-3 font-bold rounded-xl text-white transition-colors ${hasConfirmed ? 'bg-teal-600' : 'bg-gray-300 dark:bg-gray-600 cursor-not-allowed'}`}
               >
                 {pendingChange.isLocking ? "Confirm & Lock" : "Confirm Switch"}
               </button>
             </div>
          </div>
        </div>
      )}

    </div>
  );
}