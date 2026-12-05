'use strict';

const CACHE_NAME = 'smk25ii-offline-v1';
const FILES = [
  '.',
  'index.html',
  'style.css',
  'app.js',
  'manifest.webmanifest',
  'icon.svg',
  'Acoustic Drum Kit/China 1.wav',
  'Acoustic Drum Kit/Crash_Attk_1.wav',
  'Acoustic Drum Kit/Crash_Attk_11.wav',
  'Acoustic Drum Kit/Crash_Attk_12.wav',
  'Acoustic Drum Kit/Cymb01.wav',
  'Acoustic Drum Kit/Cymb02.wav',
  'Acoustic Drum Kit/D70 RIDE BE2.wav',
  'Acoustic Drum Kit/D70 RIDE BE21.wav',
  'Acoustic Drum Kit/H tom 1.wav',
  'Acoustic Drum Kit/Hats.wav',
  'Acoustic Drum Kit/i5s splash.wav',
  'Acoustic Drum Kit/Kick 1.wav',
  'Acoustic Drum Kit/Kick 2.wav',
  'Acoustic Drum Kit/L tom 1.wav',
  'Acoustic Drum Kit/magic-chime-sfx.wav',
  'Acoustic Drum Kit/Paiste_CupBell_1.wav',
  'Acoustic Drum Kit/Paiste_CupBell_2.wav',
  'Acoustic Drum Kit/Paiste_ride_1.wav',
  'Acoustic Drum Kit/Paiste_ride_11.wav',
  'Acoustic Drum Kit/Paiste_ride_2.wav',
  'Acoustic Drum Kit/piatto aperto 1.wav',
  'Acoustic Drum Kit/piatto aperto 2.wav',
  'Acoustic Drum Kit/piatto aperto 3.wav',
  'Acoustic Drum Kit/piatto chiuso 1.wav',
  'Acoustic Drum Kit/piatto chiuso 2.wav',
  'Acoustic Drum Kit/piatto chiuso 3.wav',
  'Acoustic Drum Kit/piatto chiuso 4.wav',
  'Acoustic Drum Kit/PiccoloSnare mfL.wav',
  'Acoustic Drum Kit/prd20tp111.wav',
  'Acoustic Drum Kit/rull 1.wav',
  'Acoustic Drum Kit/rull 2.wav',
  'Acoustic Drum Kit/rull 3.wav',
  'Acoustic Drum Kit/SideSticks.wav',
  'Acoustic Drum Kit/Slow Zild st.wav',
  'Acoustic Drum Kit/Slow Zild st1.wav',
  'Acoustic Drum Kit/Slow Zild st2.wav',
  'Acoustic Drum Kit/snare 1.wav',
  'Acoustic Drum Kit/snare 2.wav',
  'Acoustic Drum Kit/snare 3.wav',
  'Acoustic Drum Kit/snare 4.wav',
  'Acoustic Drum Kit/SplashUf_r.wav',
  'Acoustic Drum Kit/StereoSplash.wav',
  'Acoustic Drum Kit/Zildjan 10st.wav',
  'Acoustic Drum Kit/Zildjan 12st.wav'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(FILES.map((file) => new URL(file, self.registration.scope)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames
      .filter((name) => name.startsWith('smk25ii-offline-') && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;

    try {
      return await fetch(request);
    } catch (error) {
      if (request.mode === 'navigate') {
        const appShell = await cache.match(new URL('index.html', self.registration.scope));
        if (appShell) return appShell;
      }
      throw error;
    }
  })());
});
