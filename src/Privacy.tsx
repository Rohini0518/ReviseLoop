import { ArrowLeft, Lock, Share2, Database, ShieldAlert, UserCheck, Globe, Server } from 'lucide-react';

export default function Privacy({ onBack }: { onBack: () => void }) {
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
            <h1 className="text-3xl font-bold mb-2 text-gray-900 dark:text-white">Privacy Policy</h1>
            <p className="text-xs text-gray-400 uppercase tracking-widest">Last Updated: January 2026</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
              <strong>LoopRecall</strong> ("we", "us") acts as the <strong>Data Fiduciary</strong> under the Digital Personal Data Protection Act, 2023 (DPDP Act).
            </p>
          </div>
          
          <div className="space-y-10 leading-relaxed text-sm text-gray-600 dark:text-gray-300">
            
            {/* 1. DATA COLLECTED */}
            <section>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg flex items-center gap-2">
                1. Data We Collect
              </h3>
              <p>We collect only the personal data necessary to provide the Service:</p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li><strong>Identity Data:</strong> Name, Email Address, and Phone Number (for authentication and reminders).</li>
                <li><strong>User Content:</strong> Text notes ("Learnings") that you voluntarily submit for summarization and reminders.</li>
                <li><strong>Technical Data:</strong> IP Address and Timezone (for security and correct scheduling).</li>
              </ul>
              <p className="mt-2 text-xs">We do not intentionally collect sensitive personal data unless expressly required by law.</p>
            </section>

{/* 2. PURPOSE & LAWFUL BASIS */}
<section>
  <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg flex items-center gap-2">
    2. Purpose & Lawful Basis
  </h3>

  <p>
    We process personal data based on your <strong>consent</strong> and for lawful
    uses permitted under the DPDP Act:
  </p>

  <ul className="list-disc pl-5 mt-2 space-y-1">
    <li><strong>Service Delivery:</strong> Login authentication, OTPs, and automated learning reminders.</li>
    <li><strong>AI Assistance:</strong> Generating summaries and formatting content upon your request.</li>
    <li><strong>Security & Compliance:</strong> Fraud detection and legal obligations.</li>
  </ul>

  <p className="mt-2 text-xs font-bold">
    We do not sell, rent, or trade your personal data.
  </p>

  {/* OPTIONAL — data accuracy */}
  <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
    Users are responsible for ensuring that the personal data they provide to us
    is accurate and up to date.
  </p>

  {/* OPTIONAL — automated processing */}
  <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
    Certain reminders and notifications may be generated through automated systems
    without human intervention, based on user preferences and system logic.
  </p>
</section>


{/* 3. DATA SHARING */}
            <section>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg flex items-center gap-2">
                <Share2 size={18} className="text-teal-600" /> 3. Data Sharing & Processors
              </h3>

              <p>We engage trusted Data Processors under contractual safeguards:</p>

              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li><strong>Communications:</strong> Gupshup (WhatsApp), ZeptoMail (Email).</li>
                <li><strong>Infrastructure:</strong> Supabase (Database & Authentication).</li>
                {/* THE FIX IS HERE: Added conditional text */}
                <li><strong>AI Processing:</strong> OpenAI or similar LLM providers (only if you utilize AI-powered features).</li>
              </ul>

              <p className="mt-3">
                We may share limited user data such as name, contact details, and learning titles
                with third-party communication API providers solely for the purpose of delivering
                service-related reminders and educational notifications. No learning content is
                shared beyond what is required to generate such reminders.
              </p>

              <p className="mt-2">
                LoopRecall is not responsible for disclosures that occur as a result of incorrect
                or third-party contact information voluntarily provided by the user. Users
                acknowledge that reminders sent to such destinations may include their own
                learning content.
              </p>

              <p className="mt-3 text-xs bg-gray-50 dark:bg-gray-700 p-2 rounded">
                Where technically feasible, data shared for AI processing is minimized or
                pseudonymized. We do not intentionally share direct identity data with AI providers
                unless required for functionality.
              </p>
            </section>

            {/* 4. INTERNATIONAL TRANSFERS */}
            <section>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg flex items-center gap-2">
                <Globe size={18} className="text-teal-600" /> 4. International Data Transfers
              </h3>
              <p>Your data may be processed on secure servers located outside India (e.g., AWS/Supabase). Such transfers are conducted in accordance with <strong>Section 16 of the DPDP Act</strong> and are subject to any restrictions notified by the Government of India.</p>
            </section>

            {/* 5. YOUR RIGHTS */}
            <section>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg flex items-center gap-2">
                <UserCheck size={18} className="text-teal-600" /> 5. Your Rights as a Data Principal
              </h3>
              <ul className="list-disc pl-5 mt-2 space-y-2">
                <li><strong>Access & Correction:</strong> Obtain a summary of data and correct inaccuracies.</li>
                <li><strong>Erasure:</strong> Request deletion. Active data is deleted within 30 days (subject to legal requirements).</li>
                <li><strong>Nomination:</strong> Nominate an individual to exercise your rights in event of death/incapacity.</li>
                <li><strong>Withdrawal:</strong> Withdraw consent at any time (features may stop functioning). You may also use a registered Consent Manager.</li>
              </ul>
              <p className="mt-2 text-xs">We aim to respond to requests within 15 days (statutory max 30 days).</p>
            </section>

            {/* 6. RETENTION & SECURITY */}
            <section>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg flex items-center gap-2">
                <Database size={18} className="text-teal-600" /> 6. Data Retention & Security
              </h3>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li><strong>Retention:</strong> Personal data is retained only while your account remains active.</li>
                <li><strong>Security:</strong> We implement reasonable security safeguards, including encryption in transit and access controls, aligned with industry standards. However, no method of transmission is 100% secure.</li>
              </ul>
            </section>

            {/* 7. CHILDREN'S PRIVACY */}
            <section>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg flex items-center gap-2">
                <Lock size={18} className="text-teal-600" /> 7. Children's Privacy
              </h3>
              <p>The Service is intended only for users <strong>18 years or older</strong>. We do not knowingly collect personal data from minors. If found, we will terminate the account and delete data.</p>
              <p className="mt-2 text-xs font-bold text-gray-500">
                We do not store government-issued identification numbers (such as Aadhaar or PAN). Any age verification is performed via third-party verification if required.
              </p>
            </section>

            {/* 8. GRIEVANCE REDRESSAL */}
            <section>
              <h3 className="font-bold text-gray-900 dark:text-white mb-3 text-lg">8. Grievance Redressal</h3>
              <p>For data complaints, please contact our Grievance Officer:</p>
              <div className="mt-3 bg-gray-100 dark:bg-gray-700 p-4 rounded-lg text-sm font-mono border-l-4 border-teal-500">
                <p><strong>Name:</strong> [INSERT REAL NAME – Indian Resident]</p> 
                <p><strong>Email:</strong> support@looprecall.com</p>
                <p><strong>Address:</strong> [INSERT PHYSICAL ADDRESS, INDIA]</p>
              </div>
              <p className="mt-2 text-xs">
                We acknowledge complaints within 24 hours and aim to resolve them within 15 days. If unsatisfied, you may approach the <strong>Data Protection Board of India (DPB)</strong>.
              </p>
            </section>

          </div>
        </div>
      </div>
    </div>
  );
}