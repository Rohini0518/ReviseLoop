interface SaveOptionsModalProps {
  onClose: () => void;
  onSaveWithReminders: () => void;
  onSaveTemporarily: () => void;
}

export default function SaveOptionsModal({
  onClose,
  onSaveWithReminders,
  onSaveTemporarily,
}: SaveOptionsModalProps) {
  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm flex items-center justify-center px-4 z-50"
      onClick={onClose}
    >
      {/* Updated: Added dark:bg-gray-800 */}
      <div
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 max-w-md w-full transition-colors duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Updated: Added dark:text-white */}
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-white mb-4 text-center">
          Looks important Learning !
        </h2>

        {/* Updated: Added dark:text-gray-300 */}
        <p className="text-gray-600 dark:text-gray-300 text-center mb-8">
          How would you like to save this?
        </p>

        <button
          onClick={onSaveWithReminders}
          className="w-full py-4 bg-teal-600 text-white rounded-full font-medium hover:bg-teal-700 transition-colors mb-3 shadow-md shadow-teal-100 dark:shadow-none"
        >
          Save & get reminders
        </button>
        {/* Updated: Added dark:text-gray-400 */}
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center mb-6">
          We'll remind you using spaced repetition technique ! No Spam.
        </p>

        <button
          onClick={onSaveTemporarily}
          // Updated: Added dark:bg-gray-700, dark:border-gray-600, dark:text-white, dark:hover:bg-gray-600
          className="w-full py-3 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-white rounded-full font-medium hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
        >
          Save temporarily
        </button>
        {/* Updated: Added dark:text-gray-400 */}
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-2">
          Saved only on this device. Closing the browser will remove it.
        </p>
      </div>
    </div>
  );
}