export default function Goodbye() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white p-8 rounded-xl text-center shadow-sm">
        <h1 className="text-2xl font-semibold mb-4">
          Thanks for using LoopRecall 👋
        </h1>
        <p className="text-gray-600 mb-6">
          Your learnings are safe — come back anytime.
        </p>
        <a href="/" className="text-teal-600 font-medium">
          Go home
        </a>
      </div>
    </div>
  );
}
