import React from 'react';

import { cn } from '@/lib/utils';

import Image from 'next/image';

interface RoundImageProps {
  src: string;
  /** Leave empty when the name is written next to it */
  alt?: string;
  /** Largest displayed size in pixels; decides which file is downloaded */
  size: number;
  /** Load it first, for an image at the top of the page */
  isFirst?: boolean;
  className?: string;
}

/** A photo or logo in a circle, shown whole and downloaded at its real size */
export const RoundImage = ({
  alt = '',
  className,
  isFirst = false,
  size,
  src,
}: RoundImageProps) => (
  <Image
    src={src}
    alt={alt}
    width={size}
    height={size}
    preload={isFirst}
    className={cn('shrink-0 rounded-full object-contain', className)}
  />
);
