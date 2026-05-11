import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "../../lib/supabase";

/**
 * @typedef {Object} PostEditorProps
 * @property {'create'|'edit'} mode
 * @property {object|null} [post]
 * @property {Array<string>} [categories]
 * @property {string} [action]
 */

/**
 * @param {PostEditorProps} props
 */

const ToolbarBtn = ({ label, onClick, svgPath, groupEnd, children }) => (
  <button
    type="button"
    onClick={onClick}
    onMouseDown={(e) => e.preventDefault()}
    className={`p-[6px] text-[#3c434a] hover:bg-[#e0e0e0] hover:text-[#135e96] 
               text-[13px] font-sans transition-colors flex items-center justify-center
               ${groupEnd ? 'border-r border-[#dcdcdd] pr-3 mr-2' : 'mr-1 rounded-sm'}`}
    title={label}
    aria-label={label}
  >
    {svgPath ? (
      <svg stroke="currentColor" fill="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" className="w-[18px] h-[18px]">
        <path d={svgPath} />
      </svg>
    ) : children ? children : <span className="font-bold px-1">{label}</span>}
  </button>
);

export default function PostEditor({ mode, post = null, categories = [], action, session }) {
  const [title, setTitle] = useState(post?.title ?? '');
  const [description, setDescription] = useState(post?.description ?? '');
  const [content, setContent] = useState(post?.content ?? '');
  const [category, setCategory] = useState(post?.category ?? '');
  const [slug, setSlug] = useState(post?.slug ?? '');
  const [imageUrl, setImageUrl] = useState(post?.image_url ?? '');
  const [seoTitle, setSeoTitle] = useState(post?.seo_title ?? '');
  const [metaDescription, setMetaDescription] = useState(post?.meta_description ?? '');
  const [ogTitle, setOgTitle] = useState(post?.og_title ?? '');
  const [ogDescription, setOgDescription] = useState(post?.og_description ?? '');
  const [ogImage, setOgImage] = useState(post?.og_image ?? '');
  const [canonicalUrl, setCanonicalUrl] = useState(post?.canonical_url ?? '');
  const [focusKeyword, setFocusKeyword] = useState(post?.focus_keyword ?? '');
  const [secondaryKeywords, setSecondaryKeywords] = useState(post?.secondary_keywords?.join(', ') ?? '');
  const [schemaType, setSchemaType] = useState(post?.schema_type ?? 'NewsArticle');
  const [jsonLd, setJsonLd] = useState(post?.json_ld ? JSON.stringify(post.json_ld, null, 2) : '');
  const [tags, setTags] = useState(post?.tags ? (Array.isArray(post.tags) ? post.tags.join(', ') : post.tags) : '');
  const [robots, setRobots] = useState(post?.robots ?? 'index, follow');
  const [sitemapPriority, setSitemapPriority] = useState(post?.sitemap_priority ?? 0.8);
  const [sitemapChangefreq, setSitemapChangefreq] = useState(post?.sitemap_changefreq ?? 'daily');
  const [readingTime, setReadingTime] = useState(post?.reading_time ?? 0);
  const [slugEdited, setSlugEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved'
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState('visual');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSeoSettings, setShowSeoSettings] = useState(false);
  const [wordCount, setWordCount] = useState(0);

  useEffect(() => {
    // Ensure edit mode loads any existing post fields and body content into the editor.
    if (mode === 'edit' && post) {
      setTitle(post.title ?? '');
      setDescription(post.description ?? '');
      setContent(post.content ?? '');
      setCategory(post.category ?? '');
      setSlug(post.slug ?? '');
      setImageUrl(post.image_url ?? '');
      setSeoTitle(post.seo_title ?? '');
      setMetaDescription(post.meta_description ?? '');
      setOgTitle(post.og_title ?? '');
      setOgDescription(post.og_description ?? '');
      setOgImage(post.og_image ?? '');
      setCanonicalUrl(post.canonical_url ?? '');
      setFocusKeyword(post.focus_keyword ?? '');
      setSecondaryKeywords(post.secondary_keywords?.join(', ') ?? '');
      setSchemaType(post.schema_type ?? 'NewsArticle');
      setTags(post.tags ? (Array.isArray(post.tags) ? post.tags.join(', ') : post.tags) : '');
      setJsonLd(post.json_ld ? JSON.stringify(post.json_ld, null, 2) : '');
      setRobots(post.robots ?? 'index, follow');
      setSitemapPriority(post.sitemap_priority ?? 0.8);
      setSitemapChangefreq(post.sitemap_changefreq ?? 'daily');
      setReadingTime(post.reading_time ?? 0);

      if (visualRef.current) {
        visualRef.current.innerHTML = post.content || '';
      }
    }
  }, [mode, post]);

  const editorRef = useRef(null);
  const visualRef = useRef(null);
  const formRef = useRef(null);

  const syncVisualToContent = useCallback(() => {
    if (visualRef.current) {
      setContent(visualRef.current.innerHTML);
    }
  }, []);

  const initRef = useRef(false);
  // Use a callback ref to set content as soon as the div mounts
  const setVisualRef = useCallback((node) => {
    visualRef.current = node;
    if (node && !initRef.current) {
      node.innerHTML = post?.content || '';
      initRef.current = true;
    }
  }, [post]);

  // Only sync to visual when switching TO visual tab
  useEffect(() => {
    if (activeTab === 'visual' && visualRef.current) {
      if (visualRef.current.innerHTML !== content) {
        visualRef.current.innerHTML = content;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const execCmd = (cmd, value = null) => {
    document.execCommand(cmd, false, value);
    syncVisualToContent();
  };

  useEffect(() => {
    if (!slugEdited && mode === 'create') {
      const generated = title.toLowerCase().trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 80);
      setSlug(generated);
    }
  }, [title, mode, slugEdited]);

  useEffect(() => {
    const stripped = content.replace(/<[^>]+>/g, '').trim();
    setWordCount(stripped ? stripped.split(/\s+/).length : 0);
  }, [content]);

  // Auto-save in edit mode (debounced 3s after last change)
  const autoSaveTimer = useRef(null);
  useEffect(() => {
    if (mode !== 'edit' || !post?.id || !title.trim()) return;
    setAutoSaveStatus('saving');
    clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(async () => {
      try {
        const res = await fetch('/api/posts/manage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'edit', id: post.id, title,
            content: activeTab === 'visual' ? (visualRef.current?.innerHTML || content) : content,
            description: description || null, category: category || 'Trading',
            image_url: imageUrl || null, slug,
          }),
          credentials: 'include',
        });
        setAutoSaveStatus(res.ok ? 'saved' : 'idle');
        setTimeout(() => setAutoSaveStatus('idle'), 3000);
      } catch { setAutoSaveStatus('idle'); }
    }, 3000);
    return () => clearTimeout(autoSaveTimer.current);
  }, [title, content, description, category, imageUrl, slug]);

  const uploadImageFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `posts/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await supabase.storage.from('post-images').upload(path, file, { upsert: false });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from('post-images').getPublicUrl(path);
      setImageUrl(data.publicUrl);
    } catch (e) {
      setError(`Image upload failed: ${e.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleHtmlAction = (actionType) => {
    const textarea = editorRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selection = text.substring(start, end);
    
    let replacement = '';
    if (actionType === 'hr') replacement = '\n<hr />\n';
    else if (actionType === 'ul' || actionType === 'ol') replacement = `\n<${actionType}>\n  <li>${selection || 'List item'}</li>\n</${actionType}>\n`;
    else if (actionType === 'pre') replacement = `\n<pre><code>${selection || 'Code here'}</code></pre>\n`;
    else if (actionType === 'a') {
      const url = window.prompt('Enter a URL for this link:');
      if (!url) return;
      replacement = `<a href="${url}">${selection || url}</a>`;
    }
    else replacement = `<${actionType}>${selection || 'text'}</${actionType}>`;

    const newValue = text.substring(0, start) + replacement + text.substring(end);
    setContent(newValue);
    
    setTimeout(() => {
      textarea.focus();
      const cursorOffset = replacement.length;
      textarea.setSelectionRange(start + cursorOffset, start + cursorOffset);
    }, 10);
  };

  // ToolbarBtn definition moved outside component


  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (activeTab === 'visual') {
      syncVisualToContent();
    }
    
    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const payload = {
        mode,
        id: post?.id ?? null,
        title,
        description: description || null,
        content: activeTab === 'visual' ? visualRef.current?.innerHTML || content : content,
        category: category || 'Trading',
        image_url: imageUrl || null,
        slug,
        seo_title: seoTitle || null,
        meta_description: metaDescription || null,
        og_title: ogTitle || null,
        og_description: ogDescription || null,
        og_image: ogImage || null,
        canonical_url: canonicalUrl || null,
        focus_keyword: focusKeyword || null,
        secondary_keywords: secondaryKeywords
          ? secondaryKeywords.split(',').map(s => s.trim()).filter(Boolean)
          : null,
        schema_type: schemaType,
        tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        json_ld: (() => {
          if (!jsonLd || !jsonLd.trim()) return null;
          try { return JSON.parse(jsonLd); }
          catch { throw new Error('Invalid JSON in Schema/JSON-LD field. Please fix the JSON syntax.'); }
        })(),
        robots,
        sitemap_priority: parseFloat(sitemapPriority),
        sitemap_changefreq: sitemapChangefreq,
        reading_time: parseInt(readingTime) || 0,
      };

      const res = await fetch('/api/posts/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'include',
      });

      const result = await res.json();

      if (!res.ok) {
        const msg = [result.error, result.details, result.hint].filter(Boolean).join(' | ');
        throw new Error(msg || `HTTP ${res.status}`);
      }

      setSuccess(true);
      setTimeout(() => {
        window.location.href = mode === 'create' ? '/admin?created=success' : '/admin?updated=success';
      }, 1500);

    } catch (err) {
      setError(err.message || 'An unknown error occurred.');
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/posts/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id: post?.id }),
        credentials: 'include'
      });
      
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.error || `HTTP ${res.status}`);
      }
      
      window.location.href = '/admin?deleted=success';
    } catch (err) {
      setError(`Delete failed: ${err.message}`);
      setSaving(false);
      setShowDeleteModal(false);
    }
  };

  return (
    <div id="post-editor-container" className="font-sans relative z-0">
      <style dangerouslySetInnerHTML={{ __html: `
        .wp-editor-content h2 { font-size: 1.7rem; font-weight: bold; margin-top: 1.5em; margin-bottom: 0.5em; }
        .wp-editor-content h3 { font-size: 1.4rem; font-weight: bold; margin-top: 1.5em; margin-bottom: 0.5em; }
        .wp-editor-content p { margin-bottom: 1em; line-height: 1.8; }
        .wp-editor-content ul { list-style: disc; padding-left: 2em; margin-bottom: 1em; }
        .wp-editor-content ol { list-style: decimal; padding-left: 2em; margin-bottom: 1em; }
        .wp-editor-content blockquote { border-left: 4px solid #c3c4c7; padding-left: 1em; margin-left: 0; color: #50575e; font-style: italic; }
        .wp-editor-content a { color: #2271b1; text-decoration: underline; }
        .wp-editor-focus:empty:before { content: attr(placeholder); color: #8c8f94; pointer-events: none; display: block; }
        
        /* Fixes for leakage */
        .wp-editor-content { 
          position: relative; 
          z-index: 1; 
          clear: both; 
          overflow-wrap: break-word; 
          overflow: auto;
          contain: content; /* Isolates layout/paint/style from the rest of the UI */
        }
        .wp-editor-content * { 
          max-width: 100% !important; 
        }
      `}} />

      {/* Toast Notification */}
      {success && (
        <div className="fixed top-[32px] right-[32px] z-[200] animate-fade-in">
          <div className="bg-[#fff] border-l-4 border-[#00a32a] pl-4 pr-6 py-3 shadow-[0_3px_12px_rgba(0,0,0,0.15)] flex items-center gap-3">
            <svg className="w-5 h-5 text-[#00a32a]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
            </svg>
            <span className="font-sans font-medium text-[14px] text-[#1d2327]">Post {mode === 'create' ? 'published' : 'updated'}. Redirecting...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-[#fff] border-l-4 border-[#d63638] px-4 py-3 mb-6 font-sans flex items-start gap-3 shadow-sm">
          <div>
            <p className="font-semibold text-[#1d2327] mb-1">Publishing failed.</p>
            <p className="text-[13px] text-[#50575e] font-mono whitespace-pre-wrap">{error}</p>
          </div>
        </div>
      )}

      <form id="post-form" ref={formRef} onSubmit={handleSubmit} className="flex flex-col lg:flex-row gap-5 items-start">
        
        {/* Main Content Area */}
        <div className="flex-1 w-full space-y-4">
          <input
            type="text" name="title" value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="Add title"
            className="w-full text-[2rem] font-sans text-[#1d2327] border border-[#c3c4c7] px-4 py-3 bg-[#fff] focus:outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1] placeholder:text-[#8c8f94] rounded-sm transition-shadow"
            required
          />

          <div className="bg-[#fff] border border-[#c3c4c7] rounded-sm shadow-sm flex flex-col pt-1 z-10 relative">
            <div className="sticky top-0 z-30 bg-[#fff] rounded-t-sm">
            <div className="flex items-center justify-between px-2 pt-1 border-b-0 relative z-20">
              <div className="flex space-x-1 ml-auto translate-y-[1px] relative">
                <button type="button" onClick={() => {
                  if (activeTab === 'html') {
                    if (visualRef.current) visualRef.current.innerHTML = content;
                  }
                  setActiveTab('visual');
                }} className={`px-4 py-1.5 text-[13px] font-semibold font-sans border transition-colors ${activeTab === 'visual' ? 'bg-[#f0f0f1] text-[#2c3338] border-[#c3c4c7] border-b-[#f0f0f1] rounded-t-sm' : 'bg-[#fff] text-[#2271b1] border-transparent border-b-[#c3c4c7] hover:text-[#135e96]'}`}>Visual</button>
                <button type="button" onClick={() => {
                  syncVisualToContent();
                  setActiveTab('html');
                }} className={`px-4 py-1.5 text-[13px] font-semibold font-sans border transition-colors ${activeTab === 'html' ? 'bg-[#f0f0f1] text-[#2c3338] border-[#c3c4c7] border-b-[#f0f0f1] rounded-t-sm' : 'bg-[#fff] text-[#2271b1] border-transparent border-b-[#c3c4c7] hover:text-[#135e96]'}`}>Text</button>
              </div>
            </div>

            <div className="border-t border-[#c3c4c7] bg-[#f0f0f1] relative z-20 w-full overflow-hidden" style={{ display: activeTab === 'visual' ? 'block' : 'none' }}>
              <div className="px-1 py-[4px] flex flex-wrap items-center gap-y-1">
                    <ToolbarBtn label="Bold" svgPath="M7 5h6.5a4.5 4.5 0 010 9H7V5zm3 3v3h3.5a1.5 1.5 0 000-3H10zM10 11v3h4a1.5 1.5 0 000-3h-4z" onClick={() => execCmd('bold')} />
                    <ToolbarBtn label="Italic" svgPath="M10 5h6M8 19h6M13.5 5l-3 14" onClick={() => execCmd('italic')} />
                    <ToolbarBtn label="Underline" onClick={() => execCmd('underline')}><span className="font-bold px-1 underline">U</span></ToolbarBtn>
                    <ToolbarBtn label="Strikethrough" onClick={() => execCmd('strikeThrough')} groupEnd><span className="font-bold px-1 line-through">S</span></ToolbarBtn>
                    
                    <div className="flex items-center ml-1 border-[#dcdcdd] pr-2 mr-2 border-r groupEnd">
                        <select 
                          title="Font Family"
                          onChange={(e) => {
                            if (e.target.value) {
                              execCmd('fontName', e.target.value);
                              e.target.value = '';
                            }
                          }}
                          className="text-[13px] border border-transparent hover:border-[#c3c4c7] outline-none bg-transparent rounded-sm px-1 py-0.5 text-[#3c434a] cursor-pointer appearance-none pr-4"
                          style={{ backgroundImage: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%233c434a%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right .2rem top 50%', backgroundSize: '.65rem auto' }}
                        >
                          <option value="">Font</option>
                          <option value="Arial">Arial</option>
                          <option value="Georgia">Georgia</option>
                          <option value="Impact">Impact</option>
                          <option value="Tahoma">Tahoma</option>
                          <option value="Times New Roman">Times New Roman</option>
                          <option value="Verdana">Verdana</option>
                        </select>
                    </div>
                    
                    <ToolbarBtn label="Heading 2" onClick={() => execCmd('formatBlock', 'H2')}><span className="font-bold px-1">H2</span></ToolbarBtn>
                    <ToolbarBtn label="Heading 3" onClick={() => execCmd('formatBlock', 'H3')}><span className="font-bold px-1">H3</span></ToolbarBtn>
                    <ToolbarBtn label="Paragraph" onClick={() => execCmd('formatBlock', 'P')} groupEnd><span className="font-bold px-1">P</span></ToolbarBtn>

                    <ToolbarBtn label="Bulleted List" svgPath="M9 7h11M9 12h11M9 17h11M5 7a1 1 0 11-2 0 1 1 0 012 0zm0 5a1 1 0 11-2 0 1 1 0 012 0zm0 5a1 1 0 11-2 0 1 1 0 012 0z" onClick={() => execCmd('insertUnorderedList')} />
                    <ToolbarBtn label="Numbered List" svgPath="M9 7h11M9 12h11M9 17h11M5 5v4M4 6h2M4 11h2c1.5 0 1.5 2 0 2H4M4 16h2v3M4 17.5h2" onClick={() => execCmd('insertOrderedList')} />
                    <ToolbarBtn label="Blockquote" svgPath="M6 10c-1.1 0-2 .9-2 2v4h4v-6H6zm8 0c-1.1 0-2 .9-2 2v4h4v-6h-2z" onClick={() => execCmd('formatBlock', 'blockquote')} groupEnd />

                    <ToolbarBtn label="Align Left" svgPath="M3 6h18M3 12h12M3 18h18" onClick={() => execCmd('justifyLeft')} />
                    <ToolbarBtn label="Align Center" svgPath="M3 6h18M6 12h12M3 18h18" onClick={() => execCmd('justifyCenter')} />
                    <ToolbarBtn label="Align Right" svgPath="M3 6h18M9 12h12M3 18h18" onClick={() => execCmd('justifyRight')} groupEnd />
                    
                    <ToolbarBtn label="Insert Link" svgPath="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" onClick={() => {
                        const url = prompt('Enter URL:');
                        if (url) execCmd('createLink', url);
                      }} />
                    <ToolbarBtn label="Insert Image" svgPath="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" onClick={() => {
                        window.open('https://supabase.com/dashboard', '_blank');
                        setTimeout(() => {
                           const url = prompt('Upload your image to Supabase and paste the Public URL here:');
                           if (url) execCmd('insertImage', url);
                        }, 100);
                      }} />
                      
                    <div className="flex flex-wrap items-center ml-1 border-l border-[#dcdcdd] pl-1 mr-2 border-r pr-2 groupEnd">
                      {/* Font Size */}
                      <div className="relative flex items-center mx-1">
                        <select 
                          title="Font Size"
                          onChange={(e) => {
                            if (e.target.value) {
                              execCmd('fontSize', e.target.value);
                              e.target.value = '';
                            }
                          }}
                          className="text-[13px] border border-transparent hover:border-[#c3c4c7] outline-none bg-transparent rounded-sm px-1 py-0.5 text-[#3c434a] cursor-pointer appearance-none pr-4"
                          style={{ backgroundImage: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%233c434a%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right .2rem top 50%', backgroundSize: '.65rem auto' }}
                        >
                          <option value="">Size</option>
                          <option value="1">Small</option>
                          <option value="2">Medium</option>
                          <option value="3">Normal</option>
                          <option value="4">Large</option>
                          <option value="5">X-Large</option>
                          <option value="6">XX-Large</option>
                          <option value="7">Huge</option>
                        </select>
                      </div>

                      {/* Text Color */}
                      <div className="relative flex items-center mx-1" title="Text Color">
                        <label className="cursor-pointer flex items-center p-[4px] hover:bg-[#e0e0e0] rounded-sm text-[#3c434a]">
                          <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M5.5,21.5H18.5V18.5H5.5V21.5M10.93,6L8.46,12.5H15.54L13.07,6H10.93M12,2L18,17H15.17L13.88,13.5H10.12L8.83,17H6L12,2Z"/>
                          </svg>
                          <input 
                            type="color" 
                            onChange={(e) => execCmd('foreColor', e.target.value)}
                            className="absolute opacity-0 w-full h-full cursor-pointer top-0 left-0"
                          />
                        </label>
                      </div>

                      {/* Background Color */}
                      <div className="relative flex items-center mx-1" title="Background Color">
                        <label className="cursor-pointer flex items-center p-[4px] hover:bg-[#e0e0e0] rounded-sm text-[#3c434a]">
                          <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19,11.5C19,11.5 17,13.67 17,15A2,2 0 0,0 19,17A2,2 0 0,0 21,15C21,13.67 19,11.5 19,11.5M5.21,10L10,5.21L14.79,10M16.56,8.94L7.62,0L6.21,1.41L8.59,3.79L3.44,8.94C2.85,9.53 2.85,10.47 3.44,11.06L8.94,16.56C9.23,16.85 9.62,17 10,17C10.38,17 10.77,16.85 11.06,16.56L16.56,11.06C17.15,10.47 17.15,9.53 16.56,8.94Z" />
                          </svg>
                          <input 
                            type="color" 
                            onChange={(e) => execCmd('hiliteColor', e.target.value)}
                            className="absolute opacity-0 w-full h-full cursor-pointer top-0 left-0"
                          />
                        </label>
                      </div>
                    </div>

                    <ToolbarBtn label="Remove Formatting" onClick={() => execCmd('removeFormat')}><span className="font-bold px-1">Clear</span></ToolbarBtn>
              </div>
            </div>

            <div className="border-t border-[#c3c4c7] bg-[#f0f0f1] relative z-20 w-full overflow-hidden" style={{ display: activeTab === 'html' ? 'block' : 'none' }}>
              <div className="px-1 py-[4px] flex flex-wrap items-center gap-y-1">
                    <ToolbarBtn label="Bold" onClick={() => handleHtmlAction('strong')}><span className="font-bold">b</span></ToolbarBtn>
                    <ToolbarBtn label="Italic" onClick={() => handleHtmlAction('em')}><span className="font-bold italic">i</span></ToolbarBtn>
                    <ToolbarBtn label="Link" onClick={() => handleHtmlAction('a')}><span className="font-bold text-[#2271b1]">link</span></ToolbarBtn>
                    <ToolbarBtn label="Unordered List" onClick={() => handleHtmlAction('ul')}><span className="font-bold">ul</span></ToolbarBtn>
                    <ToolbarBtn label="Ordered List" onClick={() => handleHtmlAction('ol')}><span className="font-bold">ol</span></ToolbarBtn>
                    <ToolbarBtn label="List Item" onClick={() => handleHtmlAction('li')}><span className="font-bold">li</span></ToolbarBtn>
                    <ToolbarBtn label="Code" onClick={() => handleHtmlAction('code')}><span className="font-bold font-mono">code</span></ToolbarBtn>
              </div>
            </div>
            </div>{/* end sticky toolbar wrapper */}

            <div className="bg-[#fff] border-t border-[#c3c4c7] relative z-10 w-full overflow-hidden">
                <textarea
                  ref={editorRef}
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  style={{ display: activeTab === 'html' ? 'block' : 'none' }}
                  className="w-full min-h-[450px] p-5 font-mono text-[13px] text-[#2c3338] focus:outline-none resize-y leading-relaxed bg-[#fff] relative z-10"
                />
                <div
                  ref={setVisualRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={syncVisualToContent}
                  onBlur={syncVisualToContent}
                  placeholder="Start writing or type / to choose a block"
                  style={{ display: activeTab === 'visual' ? 'block' : 'none' }}
                  className="w-full min-h-[450px] p-6 font-serif text-[16px] text-[#2c3338] focus:outline-none leading-relaxed wp-editor-content wp-editor-focus bg-[#fff] relative z-10"
                />
            </div>
            
            <div className="bg-[#f0f0f1] border-t border-[#c3c4c7] py-1 px-3 flex justify-between items-center rounded-b-sm relative z-20">
              <span className="flex items-center gap-1.5 text-[12px] font-sans">
                {autoSaveStatus === 'saving' && (
                  <><svg className="w-3 h-3 animate-spin text-[#2271b1]" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg><span className="text-[#2271b1]">Auto-saving...</span></>
                )}
                {autoSaveStatus === 'saved' && (
                  <><svg className="w-3 h-3 text-[#00a32a]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"/></svg><span className="text-[#00a32a]">Saved</span></>
                )}
                {autoSaveStatus === 'idle' && <span className="text-[#8c8f94]">p</span>}
              </span>
              <span className="text-[12px] text-[#50575e] font-sans font-medium bg-[#e5e5e5] px-2 py-0.5 rounded-full">{wordCount} words</span>
            </div>
          </div>

          <div className="bg-[#fff] border border-[#c3c4c7] rounded-sm shadow-sm pt-0 relative z-10">
            <div className="px-4 py-3 border-b border-[#c3c4c7] bg-[#fff] flex justify-between items-center">
              <h3 className="text-[14px] font-semibold text-[#1d2327] font-sans m-0">Excerpt</h3>
              <button type="button" className="text-[#a7aaad] hover:text-[#1d2327] transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/></svg></button>
            </div>
            <div className="p-4 bg-[#fff]">
              <textarea
                name="description" value={description}
                onChange={e => setDescription(e.target.value)}
                rows={2}
                placeholder="Write an excerpt (optional)"
                className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[13px] font-sans text-[#2c3338] bg-[#fff] resize-y focus:outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1] transition-shadow"
                maxLength={160}
              />
              <p className="text-[12px] text-[#646970] mt-1">Excerpts are optional hand-crafted summaries of your content that can be used in your theme.</p>
            </div>
          </div>

          {/* SEO & Advanced Settings */}
          <div className="bg-[#fff] border border-[#c3c4c7] rounded-sm shadow-sm relative z-10">
            <button 
              type="button" 
              onClick={() => setShowSeoSettings(!showSeoSettings)}
              className="w-full px-4 py-3 border-b border-[#c3c4c7] bg-[#fff] flex justify-between items-center hover:bg-[#fafafa]"
            >
              <h3 className="text-[14px] font-semibold text-[#1d2327] font-sans m-0 flex items-center gap-2">
                <svg className="w-4 h-4 text-[#1a8917]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                </svg>
                SEO & Advanced Settings
              </h3>
              <svg className={`w-4 h-4 transition-transform ${showSeoSettings ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/>
              </svg>
            </button>
            
            {showSeoSettings && (
              <div className="p-5 bg-white space-y-6 animate-fade-in">
                
                {/* Search Appearance */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="text-[13px] font-bold text-[#1d2327] border-b border-[#e5e5e5] pb-2">Search Appearance</h4>
                    
                    <div>
                      <label className="block text-[12px] font-bold text-[#3c434a] mb-1">SEO Title</label>
                      <input 
                        type="text" value={seoTitle} onChange={e => setSeoTitle(e.target.value)}
                        placeholder="Title used by Search Engines"
                        className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[13px] focus:border-[#2271b1] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[12px] font-bold text-[#3c434a] mb-1">Meta Description</label>
                      <textarea 
                        value={metaDescription} onChange={e => setMetaDescription(e.target.value)}
                        rows={3} placeholder="Description used by Search Engines"
                        className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[13px] focus:border-[#2271b1] focus:outline-none resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[12px] font-bold text-[#3c434a] mb-1">Focus Keyword</label>
                      <input 
                        type="text" value={focusKeyword} onChange={e => setFocusKeyword(e.target.value)}
                        placeholder="main, keyword"
                        className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[13px] focus:border-[#2271b1] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-[13px] font-bold text-[#1d2327] border-b border-[#e5e5e5] pb-2">Social Sharing (Open Graph)</h4>
                    
                    <div>
                      <label className="block text-[12px] font-bold text-[#3c434a] mb-1">OG Title</label>
                      <input 
                        type="text" value={ogTitle} onChange={e => setOgTitle(e.target.value)}
                        placeholder="Title for Facebook/Twitter"
                        className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[13px] focus:border-[#2271b1] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[12px] font-bold text-[#3c434a] mb-1">OG Image URL</label>
                      <input 
                        type="url" value={ogImage} onChange={e => setOgImage(e.target.value)}
                        placeholder="https://... (Image for social sharing)"
                        className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[13px] focus:border-[#2271b1] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[12px] font-bold text-[#3c434a] mb-1">Secondary Keywords</label>
                      <input 
                        type="text" value={secondaryKeywords} onChange={e => setSecondaryKeywords(e.target.value)}
                        placeholder="crypto, trading, news (comma separated)"
                        className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[13px] focus:border-[#2271b1] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Technical SEO */}
                <div className="pt-4 border-t border-[#e5e5e5] grid md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-[12px] font-bold text-[#3c434a] mb-1">Canonical URL</label>
                    <input 
                      type="url" value={canonicalUrl} onChange={e => setCanonicalUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[13px] focus:border-[#2271b1] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-[#3c434a] mb-1">Robots Tag</label>
                    <select 
                      value={robots} onChange={e => setRobots(e.target.value)}
                      className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[13px] focus:border-[#2271b1] focus:outline-none bg-white"
                    >
                      <option value="index, follow">index, follow (Default)</option>
                      <option value="noindex, follow">noindex, follow</option>
                      <option value="index, nofollow">index, nofollow</option>
                      <option value="noindex, nofollow">noindex, nofollow</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-[#3c434a] mb-1">Schema Type</label>
                    <select 
                      value={schemaType} onChange={e => setSchemaType(e.target.value)}
                      className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[13px] focus:border-[#2271b1] focus:outline-none bg-white"
                    >
                      <option value="NewsArticle">NewsArticle</option>
                      <option value="Article">Article</option>
                      <option value="BlogPosting">BlogPosting</option>
                      <option value="TechArticle">TechArticle</option>
                      <option value="Review">Review</option>
                    </select>
                  </div>
                </div>

                {/* Sitemap & Indexing */}
                <div className="pt-4 border-t border-[#e5e5e5] grid md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-[12px] font-bold text-[#3c434a] mb-1">Sitemap Priority</label>
                    <input 
                      type="number" step="0.1" min="0" max="1"
                      value={sitemapPriority} onChange={e => setSitemapPriority(e.target.value)}
                      className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[13px] focus:border-[#2271b1] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-[#3c434a] mb-1">Change Frequency</label>
                    <select 
                      value={sitemapChangefreq} onChange={e => setSitemapChangefreq(e.target.value)}
                      className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[13px] focus:border-[#2271b1] focus:outline-none bg-white"
                    >
                      <option value="always">Always</option>
                      <option value="hourly">Hourly</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[12px] font-bold text-[#3c434a] mb-1">Est. Reading Time (min)</label>
                    <input 
                      type="number" value={readingTime} onChange={e => setReadingTime(e.target.value)}
                      className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[13px] focus:border-[#2271b1] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Advanced Data */}
                <div className="pt-4 border-t border-[#e5e5e5]">
                  <label className="block text-[12px] font-bold text-[#3c434a] mb-1">Custom JSON-LD (JSON)</label>
                  <textarea 
                    value={jsonLd} onChange={e => setJsonLd(e.target.value)}
                    rows={4} placeholder="{ '@context': 'https://schema.org', ... }"
                    className="w-full border border-[#8c8f94] rounded-sm px-3 py-2 text-[12px] font-mono focus:border-[#2271b1] focus:outline-none"
                  />
                  <p className="text-[11px] text-[#646970] mt-1">Leave empty to use automatic schema generation.</p>
                </div>

              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="w-full lg:w-[280px] flex-shrink-0 space-y-4 relative z-10 lg:sticky lg:top-6 lg:self-start">
          
          <div className="bg-[#fff] border border-[#c3c4c7] rounded-sm shadow-sm">
            <div className="px-4 py-3 border-b border-[#c3c4c7] bg-[#fff] flex justify-between items-center">
              <h3 className="text-[14px] font-semibold text-[#1d2327] font-sans m-0">Publish</h3>
              <button type="button" className="text-[#a7aaad] hover:text-[#1d2327] transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/></svg></button>
            </div>
            <div className="p-4 bg-[#fff] space-y-3">
              <div className="flex items-center gap-2 text-[13px] text-[#50575e]">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                <span>Status: <strong>{mode === 'edit' ? 'Published' : 'Draft'}</strong></span>
              </div>
              <div className="flex items-center gap-2 text-[13px] text-[#50575e]">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                <span>Visibility: <strong>Public</strong></span>
              </div>
            </div>
            <div className="bg-[#f6f7f7] px-4 py-3 border-t border-[#c3c4c7] flex justify-between items-center rounded-b-sm">
              {mode === 'edit' ? (
                <button type="button" onClick={() => setShowDeleteModal(true)} className="text-[13px] text-[#b32d2e] hover:text-[#d63638] underline">Move to Trash</button>
              ) : <span></span>}
              <button type="submit" disabled={saving || !title.trim()} className="bg-[#2271b1] text-[#fff] font-sans text-[13px] font-semibold rounded-[3px] px-4 py-1.5 hover:bg-[#135e96] transition-colors disabled:opacity-50 border border-[#2271b1]">
                {saving ? 'Saving...' : mode === 'create' ? 'Publish' : 'Update'}
              </button>
            </div>
          </div>

          <div className="bg-[#fff] border border-[#c3c4c7] rounded-sm shadow-sm">
            <div className="px-4 py-3 border-b border-[#c3c4c7] bg-[#fff] flex justify-between items-center">
              <h3 className="text-[14px] font-semibold text-[#1d2327] font-sans m-0">Categories</h3>
              <button type="button" className="text-[#a7aaad] hover:text-[#1d2327] transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"/></svg></button>
            </div>
            <div className="p-4 bg-[#fff]">
              <div className="space-y-2 max-h-[150px] overflow-y-auto pr-2 border border-[#8c8f94] p-2 rounded-sm bg-[#fff]">
                {categories.map(cat => (
                  <label key={cat} className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="post_category" value={cat} checked={category === cat} onChange={e => setCategory(e.target.value)} className="text-[#2271b1] focus:ring-[#2271b1]" />
                    <span className="text-[13px] text-[#2c3338]">{cat}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-[#fff] border border-[#c3c4c7] rounded-sm shadow-sm">
            <div className="px-4 py-3 border-b border-[#c3c4c7] bg-[#fff] flex justify-between items-center">
              <h3 className="text-[14px] font-semibold text-[#1d2327] font-sans m-0">Permalink</h3>
            </div>
            <div className="p-4 bg-[#fff]">
              <input type="text" value={slug} onChange={e => { setSlug(e.target.value); setSlugEdited(true); }} className="w-full border border-[#8c8f94] rounded-sm px-2 py-1.5 text-[13px] font-mono text-[#2c3338] bg-[#fff] focus:outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1] transition-shadow" />
            </div>
          </div>

          <div className="bg-[#fff] border border-[#c3c4c7] rounded-sm shadow-sm">
            <div className="px-4 py-3 border-b border-[#c3c4c7] bg-[#fff] flex justify-between items-center">
              <h3 className="text-[14px] font-semibold text-[#1d2327] font-sans m-0">Tags</h3>
            </div>
            <div className="p-4 bg-[#fff]">
              <input 
                type="text" 
                value={tags} 
                onChange={e => setTags(e.target.value)} 
                placeholder="altcoins, bitcoin, trading"
                className="w-full border border-[#8c8f94] rounded-sm px-2 py-1.5 text-[13px] font-sans text-[#2c3338] bg-[#fff] focus:outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1] transition-shadow" 
              />
              <p className="text-[11px] text-[#646970] mt-2 italic">Separate tags with commas</p>
            </div>
          </div>

          <div className="bg-[#fff] border border-[#c3c4c7] rounded-sm shadow-sm">
            <div className="px-4 py-3 border-b border-[#c3c4c7] bg-[#fff] flex justify-between items-center">
              <h3 className="text-[14px] font-semibold text-[#1d2327] font-sans m-0">Featured image</h3>
            </div>
            <div className="p-4 bg-[#fff]">
              {imageUrl ? (
                <div className="mb-3 relative group">
                  <img src={imageUrl} alt="Featured" className="w-full h-auto object-cover rounded shadow-sm border border-[#c3c4c7]" />
                  <button type="button" onClick={() => setImageUrl('')} className="absolute top-2 right-2 bg-white/90 p-1.5 rounded-sm shadow text-[#d63638] hover:bg-white hover:text-black transition-colors" title="Remove image">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
                  </button>
                </div>
              ) : (
                <label
                  className={`flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-sm cursor-pointer transition-colors mb-3 ${dragOver ? 'border-[#2271b1] bg-[#f0f6ff]' : 'border-[#c3c4c7] bg-[#fafafa] hover:bg-[#f0f0f1]'}`}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) uploadImageFile(f); }}
                >
                  <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) uploadImageFile(f); }} />
                  {uploading ? (
                    <svg className="w-5 h-5 animate-spin text-[#2271b1]" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>
                  ) : (
                    <>
                      <svg className="w-6 h-6 text-[#8c8f94] mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                      <span className="text-[12px] text-[#646970]">Drop image or <span className="text-[#2271b1]">browse</span></span>
                    </>
                  )}
                </label>
              )}
              <input type="url" name="image_url" value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="Or paste image URL" className="w-full border border-[#8c8f94] rounded-sm px-2 py-1.5 text-[13px] font-sans text-[#2c3338] bg-[#fff] focus:outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1] transition-shadow" />
            </div>
          </div>

        </div>

        {showDeleteModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6">
            <div className="bg-[#fff] p-0 max-w-[400px] w-full shadow-[0_3px_12px_rgba(0,0,0,0.15)] rounded-sm border border-[#c3c4c7]">
              <div className="px-4 py-3 border-b border-[#c3c4c7]">
                <h3 className="text-[16px] font-semibold text-[#1d2327] font-sans">Move to Trash</h3>
              </div>
              <div className="p-4">
                <p className="text-[13px] text-[#3c434a] font-sans mb-6">Are you sure you want to move this post to trash?</p>
                <div className="flex gap-3 justify-end mt-2">
                  <button type="button" onClick={() => setShowDeleteModal(false)} className="bg-transparent border border-[#2271b1] text-[#2271b1] font-sans text-[13px] font-semibold rounded-[3px] px-4 py-1.5 hover:bg-[#f6f7f7]">Cancel</button>
                  <button type="button" onClick={handleDelete} className="bg-[#d63638] border border-[#d63638] text-[#fff] font-sans text-[13px] font-semibold rounded-[3px] px-4 py-1.5 hover:bg-[#b32d2e]">Move to Trash</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
