import React from 'react';
import { HeroSection } from '../components/hero/HeroSection';
import { HomeSections } from '../components/sections/HomeSections';

export const HomePage: React.FC = () => {
  return (
    <>
      <HeroSection />
      <HomeSections />
    </>
  );
};
