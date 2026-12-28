'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Holds the animations inside it while they are off screen. Browsers keep
 * animating SVG nobody can see, on the main thread.
 */
export const SceneMotion = (props: React.ComponentPropsWithoutRef<'div'>) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute('data-paused', !entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref} {...props} />;
};
