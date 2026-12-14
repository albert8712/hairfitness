import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { HeroSection } from '../sections/HeroSection';
import { ServicesSection } from '../sections/ServicesSection';
import { GallerySection } from '../sections/GallerySection';
import { LocationSection } from '../sections/LocationSection';
import { Footer } from '../sections/Footer';
import type { GalleryTag } from '../content/services';

export function LandingScreen() {
  const [galleryTag, setGalleryTag] = useState<GalleryTag | 'todo'>('todo');
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace('#', '');
    // pequeño delay para asegurar render
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, [location.hash]);

  const handleViewGallery = useCallback((tag: GalleryTag) => {
    setGalleryTag(tag);
    window.requestAnimationFrame(() => {
      document.getElementById('galeria')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  return (
    <>
      <Header />
      <main id="contenido">
        <HeroSection />
        <ServicesSection onViewGallery={handleViewGallery} />
        <GallerySection activeTag={galleryTag} onTagChange={setGalleryTag} />
        <LocationSection />
      </main>
      <Footer />
    </>
  );
}
