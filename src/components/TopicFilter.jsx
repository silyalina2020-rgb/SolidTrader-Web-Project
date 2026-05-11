// src/components/TopicFilter.jsx
export default function TopicFilter({ tags, activeCategory }) {
  const active = activeCategory || 'For you';

  return (
    <div className="flex items-center gap-0 overflow-x-auto scrollbar-hide h-[48px]">
      {tags.map(tag => {
        const href = tag === 'For you' ? '/' : `/category/${tag.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
        const isActive = active === tag;
        
        return (
          <a
            key={tag}
            href={href}
            aria-current={isActive ? 'page' : undefined}
            className={`px-4 h-full text-sm font-bold font-sans whitespace-nowrap 
                        transition-colors flex-shrink-0 border-b-2 inline-flex items-center
                        ${isActive
                          ? 'text-[#242424] border-[#242424]'
                          : 'text-[#6b6b6b] border-transparent hover:text-[#242424]'
                        }`}
          >
            {tag}
          </a>
        );
      })}
    </div>
  );
}

