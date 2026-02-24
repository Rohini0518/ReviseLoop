import { Plus } from 'lucide-react';

interface WelcomeProps {
  onAddLearning: () => void;
  onSkip: () => void;
  onLogin: () => void;
}

function Welcome({ onAddLearning, onSkip, onLogin }: WelcomeProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-gray-800 flex items-center justify-center px-4 transition-colors duration-200">
      <div className="max-w-md w-full text-center">
        <button
          onClick={onAddLearning}
          className="mx-auto w-32 h-32 rounded-full bg-teal-500 hover:bg-teal-600 flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200 mb-8 group"
        >
          <Plus className="w-16 h-16 text-white group-hover:scale-110 transition-transform" />
        </button>

        <div className="mb-10">
          <h1 className="text-3xl font-light text-gray-800 dark:text-white mb-2">
            What did you learn today?
          </h1>
          <p className="text-lg text-gray-500 dark:text-gray-400">
            Don't forget it tomorrow.
          </p>
        </div>

        <div className="space-y-2">
          <button
            onClick={onAddLearning}
            className="w-full bg-teal-500 hover:bg-teal-600 text-white font-medium py-4 px-6 rounded-xl shadow-sm hover:shadow transition-all duration-200"
          >
            + Add your first learning
          </button>

          <button
            onClick={onSkip}
            className="w-full text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 font-medium py-3 transition-colors"
          >
            Skip to homepage
          </button>

          <button
            onClick={onLogin}
            className="w-full text-teal-600 hover:text-teal-700 dark:text-teal-400 dark:hover:text-teal-300 font-medium py-2 text-sm transition-colors mt-2"
          >
            Already have an account? Login
          </button>
        </div>
      </div>
    </div>
  );
}

export default Welcome;