import { useState } from 'react';

export default function NewsletterSubscribe() {
  const [email, setEmail]   = useState('');
  const [state, setState]   = useState('idle'); // idle | loading | success | already | error
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setState('loading');
    setErrorMsg('');
    try {
      const res  = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Something went wrong.');
        setState('error');
      } else if (data.alreadySubscribed) {
        setState('already');
      } else {
        setState('success');
        setEmail('');
      }
    } catch {
      setErrorMsg('Network error. Please try again.');
      setState('error');
    }
  };

  return (
    <div className="border-y border-[#e5e5e5] bg-[#faf9f7]">
      <div className="max-w-[1192px] mx-auto px-6 py-4">

        {state === 'success' ? (
          <p className="text-sm font-sans text-[#1a8917] font-medium">
            ✓ You're in! Check your inbox.
          </p>
        ) : state === 'already' ? (
          <p className="text-sm font-sans text-[#6b6b6b]">
            ✓ You're already subscribed.
          </p>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col sm:flex-row sm:items-center gap-3"
          >
            {/* Label */}
            <span className="font-sans text-[13px] text-[#6b6b6b] whitespace-nowrap flex-shrink-0">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#1a8917] mr-1.5 align-middle" />
              Join 12,000+ hunters getting the hottest free airdrops
            </span>

            {/* Input + button row */}
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="your@email.com"
                className="flex-1 min-w-0 bg-white border border-[#e5e5e5] text-[#242424] font-sans text-[13px] px-3 py-1.5 rounded focus:outline-none focus:border-[#1a8917] transition-colors placeholder-[#b3b3b3]"
              />
              <button
                type="submit"
                disabled={state === 'loading'}
                className="flex-shrink-0 border border-[#242424] text-[#242424] font-sans text-[12px] font-medium px-4 py-1.5 rounded hover:bg-[#242424] hover:text-white transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {state === 'loading' ? '...' : 'Subscribe'}
              </button>
            </div>

            {state === 'error' && (
              <p className="text-[12px] font-sans text-red-500 sm:ml-2">{errorMsg}</p>
            )}
          </form>
        )}

      </div>
    </div>
  );
}
