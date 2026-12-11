import { useEffect, useState } from 'react';
import { listPlans, listTemplates } from '../services/catalogService.js';

export const FALLBACK_TEMPLATES = [
  { id: 'f1', slug: 'developer-minimalist', name: 'Developer Minimalist', name_ar: 'المبرمج البسيط', description: 'Focused project grid, tech stack tags, and GitHub case study cards.', description_ar: 'شبكة مشاريع مركزة، تاجات للتقنيات، وكروت مشاريع مربوطة بـ GitHub.', category: 'developers', is_premium: false, section_count: 5, config: null },
  { id: 'f2', slug: 'designer-editorial', name: 'Designer Editorial', name_ar: 'المصمم التحريري', description: 'Editorial case studies with process galleries and typographic hierarchy.', description_ar: 'دراسات حالة بأسلوب المجلات مع معارض لخطوات الشغل وتنسيق خطوط شيك.', category: 'designers', is_premium: true, section_count: 6, config: null },
  { id: 'f3', slug: 'creative-freelancer', name: 'Creative Freelancer', name_ar: 'الفريلانسر المبدع', description: 'Services overview, client testimonials, and direct inquiry callouts.', description_ar: 'عرض للخدمات، آراء العملاء، وأزرار واضحة لطلب شغل جديد.', category: 'freelancers', is_premium: false, section_count: 5, config: null },
];
export const FALLBACK_PLANS = [
  { code: 'free', name: 'Free Plan', price_cents: 0, currency: 'USD', monthly_generation_limit: 3 },
  { code: 'premium', name: 'Premium Plan', price_cents: null, currency: 'USD', monthly_generation_limit: null },
];

function useCatalogLoader(loader, fallback) {
  const [state, setState] = useState({ data: fallback, live: false, loading: true });
  useEffect(() => {
    let alive = true;
    loader().then((data) => alive && setState({ data: data.length ? data : fallback, live: true, loading: false }))
      .catch(() => alive && setState({ data: fallback, live: false, loading: false }));
    return () => { alive = false; };
  }, [loader, fallback]);
  return state;
}
export const useTemplates = () => useCatalogLoader(listTemplates, FALLBACK_TEMPLATES);
export const usePlans = () => useCatalogLoader(listPlans, FALLBACK_PLANS);
