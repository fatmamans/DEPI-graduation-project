export const templates = [
  {
    id: 'developer-minimalist', slug: 'developer-minimalist', name: 'Developer Minimalist', name_ar: 'المبرمج البسيط',
    description: 'Focused project grid, tech stack tags, and GitHub case study cards.', description_ar: 'شبكة مشاريع مركزة، تاجات للتقنيات، وكروت مشاريع مربوطة بـ GitHub.',
    category: 'developers', is_premium: false, section_count: 5,
    config: { preset: 'minimal', theme: { mode: 'dark', radius: 'md', colors: { bg: '#0b1120', surface: '#131c31', text: '#e2e8f0', muted: '#94a3b8', accent: '#22d3ee' }, fonts: { heading: 'Inter', body: 'Inter' } }, sections: [{ type: 'hero' }, { type: 'projects', variant: 'grid' }, { type: 'skills', variant: 'chips' }, { type: 'experience', variant: 'list' }, { type: 'contact' }], info_fields: ['basics', 'summary', 'skills', 'experience', 'projects'] },
  },
  {
    id: 'designer-editorial', slug: 'designer-editorial', name: 'Designer Editorial', name_ar: 'المصمم التحريري',
    description: 'Editorial case studies with process galleries and typographic hierarchy.', description_ar: 'دراسات حالة بأسلوب المجلات مع معارض لخطوات الشغل وتنسيق خطوط شيك.',
    category: 'designers', is_premium: true, section_count: 6,
    config: { preset: 'editorial', theme: { mode: 'light', radius: 'sm', colors: { bg: '#faf7f2', surface: '#ffffff', text: '#1c1917', muted: '#6b6459', accent: '#b4532a' }, fonts: { heading: 'Playfair Display', body: 'Inter' } }, sections: [{ type: 'hero' }, { type: 'about' }, { type: 'projects', variant: 'list' }, { type: 'experience', variant: 'timeline' }, { type: 'skills', variant: 'chips' }, { type: 'contact' }], info_fields: ['basics', 'summary', 'skills', 'experience', 'projects'] },
  },
  {
    id: 'creative-freelancer', slug: 'creative-freelancer', name: 'Creative Freelancer', name_ar: 'الفريلانسر المبدع',
    description: 'Services overview, client testimonials, and direct inquiry callouts.', description_ar: 'عرض للخدمات، آراء العملاء، وأزرار واضحة لطلب شغل جديد.',
    category: 'freelancers', is_premium: false, section_count: 5,
    config: { preset: 'freelance', theme: { mode: 'dark', radius: 'lg', colors: { bg: '#120d1f', surface: '#1c1530', text: '#f5f3ff', muted: '#b4a9d6', accent: '#f472b6' }, fonts: { heading: 'Space Grotesk', body: 'Inter' } }, sections: [{ type: 'hero' }, { type: 'services' }, { type: 'projects', variant: 'grid' }, { type: 'testimonials' }, { type: 'contact' }], info_fields: ['basics', 'summary', 'skills', 'projects', 'services', 'testimonials'] },
  },
  {
    id: 'technical-engineer', slug: 'technical-engineer', name: 'Technical Engineer Profile', name_ar: 'ملف المهندس التقني',
    description: 'Experience timeline with a technical skills table and engineering write-ups.', description_ar: 'خط زمني للخبرات مع جدول مهارات تقنية ومقالات هندسية.',
    category: 'developers', is_premium: false, section_count: 4,
    config: { preset: 'engineer', theme: { mode: 'dark', radius: 'sm', colors: { bg: '#0a100d', surface: '#101a15', text: '#e6f4ea', muted: '#8aa597', accent: '#4ade80' }, fonts: { heading: 'JetBrains Mono', body: 'Inter' } }, sections: [{ type: 'hero' }, { type: 'experience', variant: 'timeline' }, { type: 'skills', variant: 'table' }, { type: 'projects', variant: 'list' }], info_fields: ['basics', 'summary', 'skills', 'experience', 'projects'] },
  },
  {
    id: 'product-studio', slug: 'product-studio', name: 'Product Studio', name_ar: 'استوديو المنتجات',
    description: 'Gallery-first showcase for digital products with large visuals.', description_ar: 'معرض للمنتجات الرقمية بصور كبيرة وعرض واضح لكل مشروع.',
    category: 'designers', is_premium: true, section_count: 6,
    config: { preset: 'studio', theme: { mode: 'light', radius: 'lg', colors: { bg: '#f4f6fb', surface: '#ffffff', text: '#0f172a', muted: '#5b6477', accent: '#4f46e5' }, fonts: { heading: 'Space Grotesk', body: 'Inter' } }, sections: [{ type: 'hero' }, { type: 'projects', variant: 'grid' }, { type: 'about' }, { type: 'skills', variant: 'chips' }, { type: 'experience', variant: 'list' }, { type: 'contact' }], info_fields: ['basics', 'summary', 'skills', 'experience', 'projects'] },
  },
  {
    id: 'fresh-graduate', slug: 'fresh-graduate', name: 'Fresh Graduate Start', name_ar: 'بداية خريج حديث',
    description: 'Focus on university projects, certificates, and summer internships.', description_ar: 'تركيز على مشاريع الجامعة، الشهادات، والتدريبات الصيفية.',
    category: 'students', is_premium: false, section_count: 4,
    config: { preset: 'graduate', theme: { mode: 'light', radius: 'lg', colors: { bg: '#fffaf3', surface: '#ffffff', text: '#1f2937', muted: '#6b7280', accent: '#0f766e' }, fonts: { heading: 'Poppins', body: 'Inter' } }, sections: [{ type: 'hero' }, { type: 'education' }, { type: 'projects', variant: 'grid' }, { type: 'skills', variant: 'chips' }], info_fields: ['basics', 'summary', 'skills', 'education', 'projects', 'experience'] },
  },
];

const plans = [
  { code: 'free', name: 'Free Plan', price_cents: 0, currency: 'USD', monthly_generation_limit: 3, cv_parses_per_month: 5, premium_templates: false },
  { code: 'premium', name: 'Premium Plan', price_cents: null, currency: 'USD', monthly_generation_limit: 50, cv_parses_per_month: 50, premium_templates: true },
];

export function getTemplates(_req, res) { return res.json({ templates }); }
export function getPlans(_req, res) { return res.json({ plans }); }

export function getMyPlan(req, res) {
  const now = new Date();
  const monthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const planCode = req.user.plan_code || 'free';
  const limit = planCode === 'premium' ? 50 : 3;
  const used = req.user.ai_usage_month === monthKey ? Number(req.user.ai_usage_count || 0) : 0;
  const cvLimit = planCode === 'premium' ? 50 : 5;
  const cvUsed = req.user.cv_parse_month === monthKey ? Number(req.user.cv_parse_count || 0) : 0;
  return res.json({ plan: {
    plan_code: planCode,
    premium_templates: planCode === 'premium',
    limit,
    used,
    remaining: Math.max(0, limit - used),
    cv_parses: { limit: cvLimit, used: cvUsed, remaining: Math.max(0, cvLimit - cvUsed) },
    subscription: req.user.subscription || null,
  } });
}
