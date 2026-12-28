import cv from '@/data/cv.json';

import { articleCard, cardContentType, cardSize } from '@/lib/social-card';

export const alt = 'CV of Luigelo Davila, senior full-stack engineer';
export const size = cardSize;
export const contentType = cardContentType;

export default function CvImage() {
  return articleCard({
    art: 'cv',
    facts: [
      { label: 'Based in', value: cv.basics.location },
      { label: 'Languages', value: String(cv.languages.length) },
    ],
    label: 'CV',
    title: 'Senior full-stack engineer: web, iOS and cloud',
  });
}
