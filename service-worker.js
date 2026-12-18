
const CACHE_NAME = "pixlpaule-v4";

const START_FILES = [
    "./",
    "./index.html",
    "./manifest.json",
    "./bilder/mara.jpeg",
    "./bilder/Pixlpaule-logo.png",
    "./bilder/reh_startseite_web.webp",
    "./bilder/DSC_4476_Mummeline2.webp",
    "./bilder/DSC_3886_web.jpg",
    "./bilder/favicon.png",
    "./bilder/app-icon-180.png",
    "./bilder/app-icon-512.png"
];

// Service Worker installieren
self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(START_FILES))
            .then(() => self.skipWaiting())
    );
});

// Alte Caches löschen und neue Version aktivieren
self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys => {
            return Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

// Anfragen behandeln
self.addEventListener("fetch", event => {
    const request = event.request;

    if (request.method !== "GET") {
        return;
    }

    const url = new URL(request.url);

    // Nur Dateien der eigenen Website behandeln
    if (url.origin !== self.location.origin) {
        return;
    }

    // HTML-Seiten: Netzwerk zuerst, Cache als Rückfall
    if (request.mode === "navigate") {
        event.respondWith(
            fetch(request)
                .then(response => {
                    if (response.ok) {
                        const copy = response.clone();
                        caches.open(CACHE_NAME)
                            .then(cache => cache.put(request, copy));
                    }

                    return response;
                })
                .catch(async () => {
                    return await caches.match(request)
                        || await caches.match("./index.html");
                })
        );

        return;
    }

    // Bilder und andere Dateien: Cache zuerst
    event.respondWith(
        caches.match(request).then(cachedResponse => {
            if (cachedResponse) {
                return cachedResponse;
            }

            return fetch(request).then(response => {
                if (response.ok) {
                    const copy = response.clone();

                    caches.open(CACHE_NAME)
                        .then(cache => cache.put(request, copy));
                }

                return response;
            });
        })
    );
});
