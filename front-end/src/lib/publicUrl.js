const BASE = (import.meta.env.VITE_PUBLIC_PORTFOLIO_BASE_URL || `${window.location.origin}/p`).replace(/\/$/, '');
export const publicUrl = (slug) => `${BASE}/${slug}`;
