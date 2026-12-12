import React from 'react';
import { useApp } from '../context/AppContext';
import { HeroSection } from '../components/hero/HeroSection';
import { HomeSections } from '../components/sections/HomeSections';

export const HomePage: React.FC = () => {
  const { settings } = useApp();
  const showHero = settings.sectionVisibility?.hero !== false;

  return (
    <>
      {showHero && <HeroSection />}
      <HomeSections />
    </>
  );
};
