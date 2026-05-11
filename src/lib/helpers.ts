export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric'
  });
}

export function formatDatetime(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

export function truncate(str: string | null, len = 80): string {
  if (!str) return '—';
  return str.length > len ? str.slice(0, len) + '…' : str;
}

export function estimateReadTime(content: string | null): number {
  if (!content) return 0;
  const words = content.replace(/<[^>]+>/g, '').trim().split(/\s+/).length;
  return Math.ceil(words / 265);
}
