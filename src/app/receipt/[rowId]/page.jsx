import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { readErpStore } from '../../../lib/erpStore';
import { formatINR } from '../../../utils/helpers';

export const dynamic = 'force-dynamic';

export default async function InfluencerReceiptPage({ params }) {
  const { rowId } = await params;
  const store = readErpStore();

  let foundRow = null;
  let foundCamp = null;
  for (const camp of store.campaigns || []) {
    const r = (camp.trackerRows || []).find((x) => x.id === rowId);
    if (r) {
      foundRow = r;
      foundCamp = camp;
      break;
    }
  }

  const creator = foundRow
    ? (store.creators || []).find((c) => c.id === foundRow.creatorId)
    : null;

  const isImageProof =
    typeof foundRow?.payoutScreenshot === 'string' &&
    foundRow.payoutScreenshot.startsWith('data:image');

  return (
    <div className="min-h-screen bg-slate-100 py-12 px-4">
      <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <img
            src="/digitweets-logo.png"
            alt="DigiTweets"
            className="h-8 bg-white rounded px-2 py-0.5"
          />
          <span className="text-xs font-bold text-emerald-400">Payment Receipt</span>
        </div>

        {foundRow ? (
          <div className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
              <div>
                <h1 className="font-bold text-slate-900">Payment Sent for Your Reel!</h1>
                <p className="text-xs text-slate-500">
                  {creator?.name} (@{creator?.handle}) • {foundCamp?.name}
                </p>
              </div>
            </div>

            {isImageProof ? (
              <img
                src={foundRow.payoutScreenshot}
                alt="Payment proof"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 max-h-80 object-contain"
              />
            ) : (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-5 text-center space-y-1">
                <p className="text-xs font-bold text-emerald-800 uppercase">Amount Credited</p>
                <p className="text-3xl font-extrabold text-emerald-700">
                  {formatINR(foundRow.lockedCreatorPrice)}
                </p>
                <p className="text-xs font-mono text-slate-600 mt-1">
                  {foundRow.payoutScreenshot || 'UPI Settled'}
                </p>
              </div>
            )}

            <Link
              href="/influencer"
              className="block w-full text-center py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
            >
              Open Influencer Dashboard
            </Link>
          </div>
        ) : (
          <div className="p-6 text-center text-sm text-slate-500 space-y-3">
            <p>Receipt not found.</p>
            <Link
              href="/influencer"
              className="inline-block px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold"
            >
              Go to Influencer Panel
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
