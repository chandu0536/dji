export default function Loading() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="w-8 h-8 rounded-full border-3 border-indigo-600 border-t-transparent animate-spin" />
        <p className="text-sm font-semibold text-slate-600">Loading DigiTweets...</p>
      </div>
    </div>
  );
}
