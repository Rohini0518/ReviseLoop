import { useState, useEffect } from 'react';
import { useAuth, supabase } from './AuthContext';
import { X, Mail, ArrowRight, Loader2, Check } from 'lucide-react';

interface AuthModalProps {
  onClose: () => void;
  onSuccess: (userId: string) => void;
  onSaveWithoutAuth: () => void;
  // NEW: Props for navigation
  onTermsClick?: () => void;
  onPrivacyClick?: () => void;
}

type AuthStep = 'input' | 'verify' | 'name' | 'success';

export default function AuthModal({
  onClose,
  onSuccess,
  onSaveWithoutAuth,
  onTermsClick,
  onPrivacyClick
}: AuthModalProps) {
  const { refreshProfile } = useAuth(); 

  const [authStep, setAuthStep] = useState<AuthStep>('input');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
   
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    let interval: number;
    if (resendTimer > 0) {
      interval = window.setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleSendEmailOTP = async () => {
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: true } 
      });

      if (error) throw error;
      setAuthStep('verify');
      setResendTimer(30); 
    } catch (err: any) {
      setError(err.message || 'Failed to send code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (resendTimer > 0) return;
    setLoading(true);
    setError('');
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: true } 
      });
      if (error) throw error;
      setResendTimer(30);
    } catch (err: any) {
      setError(err.message || 'Failed to resend code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmailOTP = async () => {
    if (!otp.trim() || otp.length !== 6) {
      setError('Please enter the 6-digit code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp.trim(),
        type: 'email'
      });

      if (error) throw error;

      if (data.user) {
        // Check if name exists
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', data.user.id)
          .single();

        if (profile?.full_name) {
          setFullName(profile.full_name);
          finishLogin(data.user.id);
        } else {
          setAuthStep('name');
          setLoading(false);
        }
      }
    } catch (err: any) {
      setError('Invalid code. Please try again.');
      setLoading(false);
    }
  };

  const handleSaveName = async () => {
    if (fullName.trim().length < 2) {
      setError('Please enter your name');
      return;
    }
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('profiles').upsert({ 
          id: user.id, 
          full_name: fullName.trim() 
        });
        finishLogin(user.id);
      }
    } catch (err) {
      setError('Failed to save name');
      setLoading(false);
    }
  };

  const finishLogin = async (userId: string) => {
    await refreshProfile(); 
    localStorage.setItem('looprecall_login_method', 'email'); // Save preference
    setAuthStep('success');
    setTimeout(() => {
      onSuccess(userId);
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {authStep !== 'success' && (
          <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800">
            <h3 className="font-bold text-gray-800 dark:text-white">
              {authStep === 'input' ? 'Sign in / Sign up' : 
               authStep === 'verify' ? 'Verify Email' : 'One last thing'}
            </h3>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
              <X size={20} className="text-gray-500 dark:text-gray-400" />
            </button>
          </div>
        )}

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-xl border border-red-100 dark:border-red-800 text-center">
              {error}
            </div>
          )}

          {authStep === 'success' && (
            <div className="text-center py-4">
              <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
                <Check className="text-green-600 dark:text-green-400 w-10 h-10" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Saved!</h1>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Welcome, {fullName.split(' ')[0]}! We'll remind you when it's time to review.
              </p>
            </div>
          )}

          {authStep === 'input' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-1.5">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 text-gray-400 dark:text-gray-500" size={20} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:bg-white dark:focus:bg-gray-600 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none transition-all placeholder:text-gray-400 dark:text-white"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <button
                onClick={handleSendEmailOTP}
                disabled={loading}
                className="w-full py-3.5 bg-teal-600 text-white rounded-xl font-bold hover:bg-teal-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-all shadow-md shadow-teal-100 dark:shadow-none mt-2"
              >
                {loading ? <Loader2 className="animate-spin" /> : <>Send Code <ArrowRight size={18} /></>}
              </button>
              
{/* --- FINAL LEGAL DISCLAIMER (Email Screen) --- */}
<p className="text-[10px] sm:text-xs text-center text-gray-500 dark:text-gray-400 leading-relaxed px-4 mt-6">
  By continuing, you confirm you are 18+ and provide <strong>affirmative consent</strong> to our 
  <button 
    onClick={onTermsClick} 
    className="text-teal-600 hover:underline mx-1 font-medium focus:outline-none"
  >
    Terms
  </button> 
  & 
  <button 
    onClick={onPrivacyClick} 
    className="text-teal-600 hover:underline mx-1 font-medium focus:outline-none"
  >
    Privacy Policy
  </button>.
  <br className="hidden sm:block" />
  You <strong>specifically request</strong> to receive OTPs & automated study reminders via Email. 
  Manage or withdraw consent in <span className="underline italic">Settings</span> at any time.
</p>

              <button 
                onClick={onSaveWithoutAuth} 
                className="w-full py-3 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 font-medium text-sm border-t border-gray-100 dark:border-gray-700 pt-4 mt-2"
              >
                Save temporarily instead
              </button>
            </div>
          )}

          {authStep === 'verify' && (
            <div className="space-y-4">
              <div className="text-center mb-6">
                <div className="w-12 h-12 bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Mail size={24} />
                </div>
                <p className="text-gray-600 dark:text-gray-400 text-sm">
                  We sent a 6-digit code to <br />
                  <span className="font-semibold text-gray-900 dark:text-white">{email}</span>
                </p>
                <button 
                  onClick={() => setAuthStep('input')} 
                  className="text-teal-600 dark:text-teal-400 text-xs font-medium mt-2 hover:underline"
                >
                  Change email
                </button>
              </div>

              <div>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full text-center text-3xl font-bold tracking-[0.5em] py-4 border-b-2 border-gray-200 dark:border-gray-600 focus:border-teal-500 outline-none bg-transparent transition-colors placeholder:tracking-normal placeholder:font-normal placeholder:text-lg dark:text-white"
                  placeholder="000000"
                />
              </div>

              <div className="text-center -mt-2">
                <button
                  onClick={handleResendCode}
                  disabled={resendTimer > 0 || loading}
                  className={`text-xs font-medium transition-colors ${
                    resendTimer > 0 
                      ? 'text-gray-400 dark:text-gray-600 cursor-default' 
                      : 'text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 cursor-pointer hover:underline'
                  }`}
                >
                  {resendTimer > 0 
                    ? `Resend code in ${resendTimer}s` 
                    : 'Did not receive code? Resend'
                  }
                </button>
              </div>

              <button
                onClick={handleVerifyEmailOTP}
                disabled={loading || otp.length !== 6}
                className="w-full py-3.5 bg-teal-600 text-white rounded-xl font-bold hover:bg-teal-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-all shadow-md shadow-teal-100 dark:shadow-none mt-4"
              >
                {loading ? <Loader2 className="animate-spin" /> : 'Verify Code'}
              </button>

              <button onClick={() => setAuthStep('input')} className="w-full text-gray-500 dark:text-gray-400 text-sm mt-2">
                ← Back
              </button>
            </div>
          )}

          {authStep === 'name' && (
            <div className="space-y-4">
              <div className="text-center mb-2">
                <h4 className="text-lg font-bold text-gray-900 dark:text-white">Nice to meet you!</h4>
                <p className="text-gray-600 dark:text-gray-400 text-sm">What should we call you?</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-300 mb-1.5">Your Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:bg-white dark:focus:bg-gray-600 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none transition-all dark:text-white"
                  placeholder="e.g. Rahul"
                />
              </div>

              <button
                onClick={handleSaveName}
                disabled={loading}
                className="w-full py-3.5 bg-teal-600 text-white rounded-xl font-bold hover:bg-teal-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-all shadow-md shadow-teal-100 dark:shadow-none mt-4"
              >
                {loading ? <Loader2 className="animate-spin" /> : 'Get Started'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}