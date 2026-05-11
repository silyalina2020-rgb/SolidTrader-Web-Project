// src/components/ClapButton.jsx
import { useState } from "react";
export default function ClapButton({ initialCount = 247 }) {
  const [count, setCount] = useState(initialCount);
  const [scale, setScale] = useState(false);
  
  const handleClap = () => {
    setCount(c => c + 1);
    setScale(true);
    setTimeout(() => setScale(false), 200);
  };

  return (
    <div className="flex flex-col items-center gap-3 my-12">
      <button
        onClick={handleClap}
        aria-label={`Clap for this article — ${count} claps`}
        className={`w-16 h-16 rounded-full border-2 border-[#e5e5e5] 
                   flex items-center justify-center text-2xl cursor-pointer
                   hover:border-[#1a8917] transition-all duration-200
                   ${scale ? 'scale-125' : 'scale-100'}`}
      >
        👏
      </button>
      <span className="text-sm font-sans text-[#6b6b6b]">{count} claps</span>
    </div>
  );
}
