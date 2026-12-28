import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sui Dhagaa — Online Custom Tailoring & Brand Stitching Pakistan',
    short_name: 'Sui Dhagaa',
    description:
      'Online custom tailoring & darzi service in Pakistan. Paste any unstitched Pakistani clothing brand link and get bespoke stitching delivered to your door.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FDF6EF',
    theme_color: '#720625',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
