// Mock SEO logic for UI-only version
export function generateMetadata() {
  return {};
}

export function generateSchema() {
  return "";
}

export function getCanonicalUrl() {
  return "";
}

export function truncateText(text: string, length: number) {
  if (!text) return "";
  if (text.length <= length) return text;
  return text.substring(0, length) + "...";
}

export function generateNewsArticleSchema(a: any, b: any) { return ""; }
export function generateOrganizationSchema() { return ""; }
export function generateWebSiteSchema(a: any) { return ""; }
export function generateBreadcrumbSchema(a: any) { return ""; }
export function generateFAQSchema(a: any, b: any) { return ""; }
export function generateOpenGraphTags(a: any, b: any) { return {}; }
export function generateTwitterCardTags(a: any, b: any) { return {}; }
