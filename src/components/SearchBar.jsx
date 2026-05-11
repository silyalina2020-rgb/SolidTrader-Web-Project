// src/components/SearchBar.jsx
import { useState, useEffect } from "react";
export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 300);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    // Dispatch custom event for Astro to handle filtering
    window.dispatchEvent(new CustomEvent('solidtrader:search', { 
      detail: { query: debounced } 
    }));
  }, [debounced]);

  return (
    <div className="relative flex items-center">
      <svg className="absolute left-3 w-4 h-4 text-[#6b6b6b]" 
           fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <input
        type="search"
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder="Search SolidTrader..."
        aria-label="Search articles"
        className="w-64 rounded-full border border-[#e5e5e5] pl-9 pr-4 py-2
                   text-sm font-sans text-[#242424] bg-white
                   focus:outline-none focus:border-[#1a8917]
                   placeholder:text-[#b3b3b3]"
      />
    </div>
  );
}
