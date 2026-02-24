interface ReminderMethodModalProps {
  onClose: () => void;
  onSelectEmail: () => void;
}

export default function ReminderMethodModal({
  onClose,
  onSelectEmail,
}: ReminderMethodModalProps) {
  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm flex items-center justify-center px-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 max-w-md w-full transition-colors duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-white mb-4 text-center">
          Get reminders for this learning
        </h2>

        <p className="text-gray-600 dark:text-gray-300 text-center mb-8">
          We’ll send spaced repetition reminders to your email.
        </p>

        <button
          onClick={onSelectEmail}
          className="w-full py-4 bg-teal-600 text-white rounded-full font-medium hover:bg-teal-700 transition-colors mb-6 shadow-md shadow-teal-100 dark:shadow-none"
        >
          Continue with Email
        </button>

        <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
          We only message you about your learnings.
          No spam. Ever.
        </p>
      </div>
    </div>
  );
}