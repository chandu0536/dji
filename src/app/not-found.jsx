import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 shadow-xs text-center space-y-4">
        <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">404</p>
        <h2 className="text-xl font-extrabold text-slate-900">Page Not Found</h2>
        <p className="text-xs text-slate-500">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="flex items-center justify-center gap-2">
          <Link
            href="/"
            className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-800"
          >
            Back to DigiTweets
          </Link>
        </div>
      </div>
    </div>
  );
}
