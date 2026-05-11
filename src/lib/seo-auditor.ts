// SEO Auditor logic disabled for UI-only version
export function auditPage() {
  return { score: 100, checks: [] };
}

export function checkContentQuality() {
  return true;
}

export function auditArticle(a: any, b: any) { return {}; }
export function formatAuditReportMarkdown(a: any) { return ""; }
