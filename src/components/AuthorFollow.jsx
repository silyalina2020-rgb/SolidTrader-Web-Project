import React, { useState, useEffect } from 'react';

const AUTHOR_FOLLOW_KEY = 'solid_trader_followed_authors';

const AuthorFollow = ({ authorId = 'staff' }) => {
  const [isFollowing, setIsFollowing] = useState(false);

  useEffect(() => {
    try {
      const followed = JSON.parse(localStorage.getItem(AUTHOR_FOLLOW_KEY) || '[]');
      if (followed.includes(authorId)) {
        setIsFollowing(true);
      }
    } catch (e) {
      console.error('Error reading localStorage:', e);
    }
  }, [authorId]);

  const toggleFollow = () => {
    const newState = !isFollowing;
    setIsFollowing(newState);
    
    try {
      let followed = JSON.parse(localStorage.getItem(AUTHOR_FOLLOW_KEY) || '[]');
      if (newState) {
        if (!followed.includes(authorId)) followed.push(authorId);
      } else {
        followed = followed.filter(id => id !== authorId);
      }
      localStorage.setItem(AUTHOR_FOLLOW_KEY, JSON.stringify(followed));
    } catch (e) {
      console.error('Error updating localStorage:', e);
    }
  };

  return (
    <div className="flex items-center gap-4 flex-wrap">
      <button
        onClick={toggleFollow}
        className={`text-xs sm:text-sm rounded-full px-3 sm:px-4 py-1 font-sans transition-all duration-300 border ${
          isFollowing
            ? 'bg-[#1a8917] text-white border-[#1a8917] hover:bg-[#156e12] hover:border-[#156e12] shadow-sm'
            : 'text-[#1a8917] border-[#1a8917] hover:bg-[#1a8917] hover:text-white'
        }`}
      >
        {isFollowing ? 'Following' : 'Follow'}
      </button>

      <div className="flex items-center gap-3 ml-2 border-l border-[#e5e5e5] pl-4">
        {/* Facebook */}
        <a href="https://web.facebook.com/solidtraderr/" target="_blank" rel="noopener noreferrer" className="text-[#6b6b6b] hover:text-[#1877F2] transition-all duration-300 hover:scale-110">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
          </svg>
        </a>

        {/* X (formerly Twitter) */}
        <a href="https://x.com/solidtraderr" target="_blank" rel="noopener noreferrer" className="text-[#6b6b6b] hover:text-[#000000] transition-all duration-300 hover:scale-110">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
          </svg>
        </a>

        {/* Pinterest */}
        <a href="https://uk.pinterest.com/SolidTrader/" target="_blank" rel="noopener noreferrer" className="text-[#6b6b6b] hover:text-[#E60023] transition-all duration-300 hover:scale-110">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.965 1.406-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z"/>
          </svg>
        </a>

        {/* YouTube */}
        <a href="https://www.youtube.com/channel/UC7n4MLWx5PFcBman771LwOw" target="_blank" rel="noopener noreferrer" className="text-[#6b6b6b] hover:text-[#FF0000] transition-all duration-300 hover:scale-110">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
          </svg>
        </a>
      </div>
    </div>
  );
};

export default AuthorFollow;
