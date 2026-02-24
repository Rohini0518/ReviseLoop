import { ArrowLeft, Shield, AlertTriangle, Gavel, Scale, IndianRupee, Clock, Lock, Server, Zap } from 'lucide-react';

export default function Terms({ onBack }: { onBack: () => void }) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6 text-gray-800 dark:text-gray-200 flex flex-col items-center">
      <div className="max-w-4xl w-full">
        <button 
          onClick={onBack} 
          className="flex items-center gap-2 text-teal-600 mb-6 font-medium hover:underline focus:outline-none"
        >
          <ArrowLeft size={20} /> Back
        </button>
        
        <div className="bg-white dark:bg-gray-800 p-8 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="border-b border-gray-100 dark:border-gray-700 pb-6 mb-6">
            <h1 className="text-3xl font-bold mb-2 text-gray-900 dark:text-white">Terms of Service</h1>
            <p className="text-xs text-gray-400 uppercase tracking-widest">Last Updated: January 2026</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
              Operated by <strong>LoopRecall</strong> ("we", "us").
            </p>
          </div>
          
          <div className="space-y-10 leading-relaxed text-sm text-gray-600 dark:text-gray-300">
            
            {/* 1. ELIGIBILITY */}
            <section>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg flex items-center gap-2">
                1. Eligibility
              </h3>
              <p>By registering, you confirm that you are <strong>18 years or older</strong> and competent to contract under the <strong>Indian Contract Act, 1872</strong>.</p>
              <div className="mt-3 p-4 bg-red-50 dark:bg-red-900/10 border-l-4 border-red-500 rounded-r-lg">
                <p className="text-red-700 dark:text-red-400 font-bold mb-1">Strict Prohibition on Minors</p>
                <p className="text-red-600 dark:text-red-300 text-xs">
                  If an account is found to belong to a minor, it will be terminated and associated data deleted immediately.
                </p>
              </div>
            </section>

            {/* 2. AI & SGI */}
            <section>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg flex items-center gap-2">
                <Zap size={18} className="text-teal-600" /> 2. AI & Synthetically Generated Information (SGI)
              </h3>
              <ul className="list-disc pl-5 mt-2 space-y-2">
                <li><strong>AI Assistance:</strong> LoopRecall uses automated AI tools to assist with summarizing and formatting content <strong>only upon your request</strong>.</li>
                <li><strong>Disclosure:</strong> AI-generated outputs are identified as Synthetically Generated where applicable.</li>
                <li><strong>No Warranty:</strong> AI outputs are provided for study and assistance purposes only. We do not guarantee accuracy, completeness, or suitability for any specific purpose.</li>
                <li><strong>User Responsibility:</strong> You are responsible for verifying AI-generated summaries against your original notes and sources.</li>
              </ul>
            </section>

 {/* 3. COMMUNICATIONS */}
<section>
  <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg">
    3. Communications & DND
  </h3>

  <p>By registering, you provide explicit consent to receive:</p>

  <ul className="list-disc pl-5 mt-2 space-y-1">
    <li><strong>Transactional Messages:</strong> OTPs and security alerts.</li>
    <li>
      <strong>Service Messages:</strong> Automated learning reminders and account
      notifications via WhatsApp or Email.
    </li>
  </ul>

  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
    You are responsible for ensuring that the contact details you provide are
    accurate. LoopRecall will not be responsible for disclosures resulting
    directly from user-input errors, except as required by applicable law. You may
    opt out of non-essential reminders via account settings.
  </p>

  {/* NEW — reminder accuracy disclaimer */}
  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
    Reminder messages are generated based on system logic and user-provided inputs.
    LoopRecall does not guarantee that reminder titles, timestamps, or destinations
    will always be error-free. These communications form an essential part of the Service.
  </p>
</section>

            
{/* 4. PROHIBITED USE */}
<section>
  <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg">
    4. Prohibited Use
  </h3>

  <p>You must not use the Service to create, store, or process content that:</p>

  <ul className="list-disc pl-5 mt-2 space-y-1">
    <li>Is illegal, obscene, or harmful to minors.</li>
    <li>Infringes intellectual property rights.</li>
    <li>Threatens the sovereignty or integrity of India.</li>
    <li>
      Attempts to scrape, reverse-engineer, probe, or analyze the system behavior,
      logic, architecture, or reminder mechanisms using automated tools, bots,
      scripts, or similar techniques.
    </li>
  </ul>

  <p className="mt-2 font-medium text-xs">
    We may remove content or restrict access upon gaining actual knowledge of a
    violation.
  </p>
</section>

            {/* 5. INTELLECTUAL PROPERTY */}
            <section>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg">
                5. Intellectual Property
              </h3>
              <p>
                The "LoopRecall" name, logo, proprietary workflow, and the specific
                arrangement of the platform are the exclusive property of LoopRecall.
              </p>
              <p className="mt-2">
                While automated tools were used in development, the selection,
                coordination, and arrangement of the codebase constitute an original
                creative work protected under the <strong>Indian Copyright Act, 1957</strong>.
              </p>
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                You are granted a limited right to use the Service, but you may not copy,
                reverse-engineer, or reuse the source code or UI design.
              </p>
            </section>

    {/* 6. LIMITATION OF LIABILITY */}
<section>
  <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg flex items-center gap-2">
    <Shield size={18} className="text-teal-600" /> 6. Limitation of Liability
  </h3>

  <p>
    To the maximum extent permitted by applicable law (including the Consumer
    Protection Act, 2019):
  </p>

  <ul className="list-disc pl-5 mt-2 space-y-1">
    <li>LoopRecall is not liable for indirect, incidental, or consequential damages.</li>
    <li>
      Our total liability is limited to the amount paid by you in the last 12
      months, or <strong>₹10,000</strong>, whichever is higher.
    </li>
    <li>Nothing in these Terms limits your statutory consumer rights.</li>
  </ul>

  {/* OPTIONAL — service availability */}
  <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
    We do not guarantee that the Service will be available at all times or without
    interruption, delays, or errors.
  </p>
</section>


            {/* 7. DISPUTE RESOLUTION */}
            <section>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg flex items-center gap-2">
                <Scale size={18} className="text-teal-600" /> 7. Dispute Resolution
              </h3>
              <p>We encourage resolving disputes through <strong>Online Dispute Resolution (ODR)</strong>.</p>
              <p className="mt-2">If unresolved, disputes shall be subject to the jurisdiction of the courts in <strong>East Godavari, Andhra Pradesh</strong>, subject to applicable consumer laws.</p>
            </section>
{/* 8. TERMINATION */}
<section>
  <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg">
    8. Termination
  </h3>

  <p className="text-sm text-gray-700 dark:text-gray-300">
    We reserve the right to suspend or terminate access to the Service at our
    discretion, with or without notice, if we reasonably believe that a user has
    violated these Terms, misused the platform, or engaged in activities that may
    harm the Service, other users, or applicable laws.
  </p>
</section>

            {/* 9. ASSIGNMENT */}
<section>
  <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg">
    9. Assignment
  </h3>

  <p className="text-sm text-gray-700 dark:text-gray-300">
    Users may not assign, transfer, or sublicense their rights or obligations under
    these Terms without prior written consent from LoopRecall. LoopRecall may assign
    these Terms as part of a merger, acquisition, or sale of assets.
  </p>
</section>


            {/* 10. GRIEVANCE REDRESSAL */}
            <section>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg">10. Grievance Redressal & Takedown</h3>
              <div className="mt-3 bg-gray-100 dark:bg-gray-700 p-4 rounded-lg text-sm font-mono border-l-4 border-teal-500">
                <p><strong>Grievance Officer:</strong> [INSERT NAME]</p> 
                <p><strong>Contact:</strong> support@looprecall.com</p>
                <div className="mt-3 grid grid-cols-2 gap-4 text-xs text-gray-500 dark:text-gray-400">
                   <div className="flex items-center gap-1"><Clock size={12}/> Ack: 24 Hours</div>
                   <div className="flex items-center gap-1"><Clock size={12}/> Resolve: 15 Days</div>
                   <div className="col-span-2 flex items-center gap-1 text-red-500 font-medium">
                     <AlertTriangle size={12}/> Sensitive Content Takedown: 24 Hours
                   </div>
                </div>
              </div>
            </section>

          </div>
        </div>
      </div>
    </div>
  );
}