import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import PublicNav from '../components/marketing/PublicNav.jsx';
import PublicFooter from '../components/marketing/PublicFooter.jsx';
import { FeaturedTemplates, Features, FinalCta, Hero, HowItWorks, Pricing, Testimonials, TwoWays } from '../components/marketing/Sections.jsx';

export default function LandingPage() {
  const { hash } = useLocation();
  useEffect(() => {
    document.title = 'NuraFolio — Your Portfolio, Reimagined with AI';
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    else window.scrollTo(0, 0);
  }, [hash]);

  return (
    <>
      <PublicNav />
      <main id="main">
        <Hero />
        <TwoWays />
        <HowItWorks />
        <FeaturedTemplates />
        <Features />
        <Pricing />
        <Testimonials />
        <FinalCta />
      </main>
      <PublicFooter />
    </>
  );
}
