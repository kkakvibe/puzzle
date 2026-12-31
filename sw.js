/* 퍼즐이랑 놀자 서비스워커
   - 같은 주소(아이디.github.io)에 계산이랑 놀자·한자랑 놀자가 함께 있어도 서로 건드리지 않게
     저장소 이름은 'puzzle-'로 시작하고, 옛 저장소를 지울 때도 'puzzle-'로 시작하는 것만 지워요.
   - 화면(index.html)은 인터넷이 되면 새로 받아 오고(최대 4초 기다림), 안 되면 저장해 둔 것을 써요.
   - GET 요청만 다뤄요.
   - 새 버전은 기다렸다가 화면의 [바꾸기]를 누르면 바꿔요. */
const CACHE = 'puzzle-v26.12.31.23.16'; // build.py가 index.html과 같은 버전을 넣어요
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-48.png', 'splash/0e0802.webp', 'splash/314f94.webp', 'splash/3a54d9.webp', 'splash/a17b00.webp', 'splash/c31671.webp', 'splash/dongle.woff2', 'licenses/ofl-dongle.txt'];
const FRIENDS = ['snd/fx-start.wav', 'snd/fx-0.wav', 'snd/fx-1.wav', 'snd/fx-2.wav', 'snd/fx-5.wav', 'snd/fx-7.wav', 'friends/head-tiger.webp', 'friends/head-rabbit.webp', 'friends/head-frog.webp', 'friends/head-penguin.webp', 'friends/head-pig.webp', 'friends/bear-1.webp', 'friends/bear-2.webp', 'friends/bear-3.webp', 'friends/bear-4.webp', 'friends/bear-5.webp', 'friends/cat-1.webp', 'friends/cat-2.webp', 'friends/cat-3.webp', 'friends/cat-4.webp', 'friends/cat-5.webp', 'friends/chicken-1.webp', 'friends/chicken-2.webp', 'friends/chicken-3.webp', 'friends/chicken-4.webp', 'friends/chicken-5.webp', 'friends/dino-1.webp', 'friends/dino-2.webp', 'friends/dino-3.webp', 'friends/dino-4.webp', 'friends/dino-5.webp', 'friends/dog-1.webp', 'friends/dog-2.webp', 'friends/dog-3.webp', 'friends/dog-4.webp', 'friends/dog-5.webp', 'friends/dragon-1.webp', 'friends/dragon-2.webp', 'friends/dragon-3.webp', 'friends/dragon-4.webp', 'friends/dragon-5.webp', 'friends/frog-1.webp', 'friends/frog-2.webp', 'friends/frog-3.webp', 'friends/frog-4.webp', 'friends/frog-5.webp', 'friends/horse-1.webp', 'friends/horse-2.webp', 'friends/horse-3.webp', 'friends/horse-4.webp', 'friends/horse-5.webp', 'friends/monkey-1.webp', 'friends/monkey-2.webp', 'friends/monkey-3.webp', 'friends/monkey-4.webp', 'friends/monkey-5.webp', 'friends/mouse-1.webp', 'friends/mouse-2.webp', 'friends/mouse-3.webp', 'friends/mouse-4.webp', 'friends/mouse-5.webp', 'friends/ox-1.webp', 'friends/ox-2.webp', 'friends/ox-3.webp', 'friends/ox-4.webp', 'friends/ox-5.webp', 'friends/penguin-1.webp', 'friends/penguin-2.webp', 'friends/penguin-3.webp', 'friends/penguin-4.webp', 'friends/penguin-5.webp', 'friends/pig-1.webp', 'friends/pig-2.webp', 'friends/pig-3.webp', 'friends/pig-4.webp', 'friends/pig-5.webp', 'friends/rabbit-1.webp', 'friends/rabbit-2.webp', 'friends/rabbit-3.webp', 'friends/rabbit-4.webp', 'friends/rabbit-5.webp', 'friends/sheep-1.webp', 'friends/sheep-2.webp', 'friends/sheep-3.webp', 'friends/sheep-4.webp', 'friends/sheep-5.webp', 'friends/snake-1.webp', 'friends/snake-2.webp', 'friends/snake-3.webp', 'friends/snake-4.webp', 'friends/snake-5.webp', 'friends/tiger-1.webp', 'friends/tiger-2.webp', 'friends/tiger-3.webp', 'friends/tiger-4.webp', 'friends/tiger-5.webp', 'friends/turtle-1.webp', 'friends/turtle-2.webp', 'friends/turtle-3.webp', 'friends/turtle-4.webp', 'friends/turtle-5.webp']; // build.py가 friends 폴더의 파일 이름을 넣어요
const checked = new Set();

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(f => new Request(f, { cache: 'reload' })))
    // 캐릭터 그림은 몇 장이 빠져도 앱은 새로 설치되게
    .then(() => Promise.allSettled(FRIENDS.map(f => c.add(new Request(f, { cache: 'reload' })))))));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('puzzle-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  if (isPage) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const net = await Promise.race([fetch(req.url, { cache: 'no-store' }), new Promise((_, no) => setTimeout(() => no(new Error('느림')), 4000))]);
        if (net && net.ok) { cache.put('index.html', net.clone()); return net; }
        throw new Error('실패');
      } catch (err) {
        return (await cache.match('index.html')) || (await cache.match('./')) || Response.error();
      }
    })());
    return;
  }
  // 캐릭터 그림: 저장본을 바로 보여 주고 뒤에서 새 그림을 받아 둬요. 그림 파일만 바꿔 올려도 다음에 켤 때 바뀌어요
  if (url.pathname.includes('/friends/') && !checked.has(url.pathname)) {
    checked.add(url.pathname);
    e.waitUntil(fetch(req.url, { cache: 'no-cache' }).then(async res => { if (res.ok) await (await caches.open(CACHE)).put(req.url, res); }).catch(() => checked.delete(url.pathname)));
  }
  e.respondWith(caches.match(req, { cacheName: CACHE }).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
