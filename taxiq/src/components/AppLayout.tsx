'use client';
import React, { useState, useEffect } from 'react';
import Header from './Header';
import AnnouncementBanner from './AnnouncementBanner';
import Footer from './Footer';
import MobileBottomNav from './MobileBottomNav';
import ServiceWorkerManager from './ServiceWorkerManager';

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  // Dark is the default (matches the FOUC guard in layout.tsx). Only an
  // explicit 'false' in storage means the user chose light.
  const [darkMode, setDarkMode] = useState(true);
  const [country, setCountry] = useState('Rwanda');

  useEffect(() => {
    const saved = localStorage.getItem('taxiq-dark-mode');
    if (saved === 'false') {
      setDarkMode(false);
      document.documentElement.classList.remove('dark');
    } else {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    }
    const savedCountry = localStorage.getItem('taxiq-country');
    if (savedCountry) setCountry(savedCountry);
  }, []);

  const toggleDark = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem('taxiq-dark-mode', String(next));
    if (next) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handleCountryChange = (c: string) => {
    setCountry(c);
    localStorage.setItem('taxiq-country', c);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-300">
      <Header
        darkMode={darkMode}
        toggleDark={toggleDark}
        country={country}
        onCountryChange={handleCountryChange}
      />
      <AnnouncementBanner />
      {/* pb-16 on mobile to clear the fixed bottom nav */}
      <main className="flex-1 pb-16 lg:pb-0">{children}</main>
      <div className="hidden lg:block">
        <Footer />
      </div>
      <MobileBottomNav country={country} onCountryChange={handleCountryChange} />
      <ServiceWorkerManager />
    </div>
  );
}
