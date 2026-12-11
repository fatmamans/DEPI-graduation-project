-- NuraFolio — 0003: seed data (plans + templates). Safe to re-run.

-- Plans. Premium price and limits are placeholders you can change at any time, e.g.:
--   update public.plans set price_cents = 900, monthly_generation_limit = 100 where code = 'premium';
-- (monthly_generation_limit = null means unlimited; price_cents = null shows "Configured Plan".)
insert into public.plans
  (code, name, price_cents, currency, monthly_generation_limit, regen_cost, cv_parses_per_month, premium_templates, advanced_ai, sort_order)
values
  ('free',    'Free Plan',    0,    'USD', 3,  1, 5,  false, false, 1),
  ('premium', 'Premium Plan', null, 'USD', 50, 1, 50, true,  true,  2)
on conflict (code) do update set
  name = excluded.name,
  premium_templates = excluded.premium_templates,
  advanced_ai = excluded.advanced_ai,
  sort_order = excluded.sort_order;

-- Templates. `config` drives both the preview and the AI/non-AI generation:
--   theme:       colours (hex), fonts (must be in the app's font whitelist), radius, mode
--   sections:    ordered section types the template ships with
--   info_fields: which blocks of the "your information" form this template needs
insert into public.templates
  (slug, name, name_ar, description, description_ar, category, is_premium, section_count, sort_order, config)
values
  ('developer-minimalist', 'Developer Minimalist', 'المبرمج البسيط',
   'Focused project grid, tech stack tags, and GitHub case study cards.',
   'شبكة مشاريع مركزة، تاجات للتقنيات، وكروت مشاريع مربوطة بـ GitHub.',
   'developers', false, 5, 1,
   '{"preset":"minimal",
     "theme":{"mode":"dark","radius":"md",
              "colors":{"bg":"#0b1120","surface":"#131c31","text":"#e2e8f0","muted":"#94a3b8","accent":"#22d3ee"},
              "fonts":{"heading":"Inter","body":"Inter"}},
     "sections":[{"type":"hero"},{"type":"projects","variant":"grid"},{"type":"skills","variant":"chips"},{"type":"experience","variant":"list"},{"type":"contact"}],
     "info_fields":["basics","summary","skills","experience","projects"]}'::jsonb),

  ('designer-editorial', 'Designer Editorial', 'المصمم التحريري',
   'Editorial case studies with process galleries and typographic hierarchy.',
   'دراسات حالة بأسلوب المجلات مع معارض لخطوات الشغل وتنسيق خطوط شيك.',
   'designers', true, 6, 2,
   '{"preset":"editorial",
     "theme":{"mode":"light","radius":"sm",
              "colors":{"bg":"#faf7f2","surface":"#ffffff","text":"#1c1917","muted":"#6b6459","accent":"#b4532a"},
              "fonts":{"heading":"Playfair Display","body":"Inter"}},
     "sections":[{"type":"hero"},{"type":"about"},{"type":"projects","variant":"list"},{"type":"experience","variant":"timeline"},{"type":"skills","variant":"chips"},{"type":"contact"}],
     "info_fields":["basics","summary","skills","experience","projects"]}'::jsonb),

  ('creative-freelancer', 'Creative Freelancer', 'الفريلانسر المبدع',
   'Services overview, client testimonials, and direct inquiry callouts.',
   'عرض للخدمات، آراء العملاء، وأزرار واضحة لطلب شغل جديد.',
   'freelancers', false, 5, 3,
   '{"preset":"freelance",
     "theme":{"mode":"dark","radius":"lg",
              "colors":{"bg":"#120d1f","surface":"#1c1530","text":"#f5f3ff","muted":"#b4a9d6","accent":"#f472b6"},
              "fonts":{"heading":"Space Grotesk","body":"Inter"}},
     "sections":[{"type":"hero"},{"type":"services"},{"type":"projects","variant":"grid"},{"type":"testimonials"},{"type":"contact"}],
     "info_fields":["basics","summary","skills","projects","services","testimonials"]}'::jsonb),

  ('technical-engineer', 'Technical Engineer Profile', 'ملف المهندس التقني',
   'Experience timeline with a technical skills table and engineering write-ups.',
   'خط زمني للخبرات مع جدول مهارات تقنية ومقالات هندسية.',
   'developers', false, 4, 4,
   '{"preset":"engineer",
     "theme":{"mode":"dark","radius":"sm",
              "colors":{"bg":"#0a100d","surface":"#101a15","text":"#e6f4ea","muted":"#8aa597","accent":"#4ade80"},
              "fonts":{"heading":"JetBrains Mono","body":"Inter"}},
     "sections":[{"type":"hero"},{"type":"experience","variant":"timeline"},{"type":"skills","variant":"table"},{"type":"projects","variant":"list"}],
     "info_fields":["basics","summary","skills","experience","projects"]}'::jsonb),

  ('product-studio', 'Product Studio', 'استوديو المنتجات',
   'Gallery-first showcase for digital products with large visuals.',
   'معرض للمنتجات الرقمية بصور كبيرة وعرض واضح لكل مشروع.',
   'designers', true, 6, 5,
   '{"preset":"studio",
     "theme":{"mode":"light","radius":"lg",
              "colors":{"bg":"#f4f6fb","surface":"#ffffff","text":"#0f172a","muted":"#5b6477","accent":"#4f46e5"},
              "fonts":{"heading":"Space Grotesk","body":"Inter"}},
     "sections":[{"type":"hero"},{"type":"projects","variant":"grid"},{"type":"about"},{"type":"skills","variant":"chips"},{"type":"experience","variant":"list"},{"type":"contact"}],
     "info_fields":["basics","summary","skills","experience","projects"]}'::jsonb),

  ('fresh-graduate', 'Fresh Graduate Start', 'بداية خريج حديث',
   'Focus on university projects, certificates, and summer internships.',
   'تركيز على مشاريع الجامعة، الشهادات، والتدريبات الصيفية.',
   'students', false, 4, 6,
   '{"preset":"graduate",
     "theme":{"mode":"light","radius":"lg",
              "colors":{"bg":"#fffaf3","surface":"#ffffff","text":"#1f2937","muted":"#6b7280","accent":"#0f766e"},
              "fonts":{"heading":"Poppins","body":"Inter"}},
     "sections":[{"type":"hero"},{"type":"education"},{"type":"projects","variant":"grid"},{"type":"skills","variant":"chips"}],
     "info_fields":["basics","summary","skills","education","projects","experience"]}'::jsonb)
on conflict (slug) do update set
  name = excluded.name,
  name_ar = excluded.name_ar,
  description = excluded.description,
  description_ar = excluded.description_ar,
  category = excluded.category,
  is_premium = excluded.is_premium,
  section_count = excluded.section_count,
  sort_order = excluded.sort_order,
  config = excluded.config;
