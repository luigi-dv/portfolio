import { articleCard, cardContentType, cardSize } from '@/lib/social-card';

export const alt = 'Products and studio of Luigelo Davila, led by Syncflow';
export const size = cardSize;
export const contentType = cardContentType;

export default function VenturesImage() {
  return articleCard({
    art: 'autopilot',
    facts: [
      { label: 'Syncflow users', value: '1,200+' },
      { label: 'Live on both', value: 'Web + iOS' },
    ],
    label: 'Products and studio',
    title: 'Syncflow and the studio behind it',
  });
}
