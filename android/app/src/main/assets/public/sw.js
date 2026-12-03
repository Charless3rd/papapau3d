/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "62bce3649c65cd0901503b00285c206c"
  }, {
    "url": "pwa-512x512.png",
    "revision": "eb3b9f919337e35c7e442a4ad1b8d5ce"
  }, {
    "url": "pwa-192x192.png",
    "revision": "4342bc6e69b923d3b26e1077f165d929"
  }, {
    "url": "offline.html",
    "revision": "3d3b754a7f9750ca4b5e7acf85081d37"
  }, {
    "url": "index.html",
    "revision": "bb72f6d687d4e2ff0ed1d0e0b9c56946"
  }, {
    "url": "icon.svg",
    "revision": "8e436d023e6aa3863b191a87d5fdd7f4"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "bcfb0f6b3d3746ca9343ae3b6d14cfd5"
  }, {
    "url": "assets/index-DZkHKk-S.css",
    "revision": null
  }, {
    "url": "assets/index-C2w2JvYh.js",
    "revision": null
  }, {
    "url": "assets/aistudio/minigun_dcbb30e7.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_ee0a0f96.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_d3e588eb.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_7379049b.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_4e647c98.png",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "bcfb0f6b3d3746ca9343ae3b6d14cfd5"
  }, {
    "url": "icon.svg",
    "revision": "8e436d023e6aa3863b191a87d5fdd7f4"
  }, {
    "url": "pwa-192x192.png",
    "revision": "4342bc6e69b923d3b26e1077f165d929"
  }, {
    "url": "pwa-512x512.png",
    "revision": "eb3b9f919337e35c7e442a4ad1b8d5ce"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "62bce3649c65cd0901503b00285c206c"
  }, {
    "url": "manifest.webmanifest",
    "revision": "3f76fb5ce1cb6240c6450809afbf75e9"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//, /^\/ws/]
  }));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
