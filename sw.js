// Offline support for the installed app and the website.
//
// Every request goes to the network first, so an upload to the server reaches
// visitors on their next page load. The saved copy is used only when the
// network fails or is very slow, and is marked so pages can say so.
//
// You do not need to edit this file after changing pages or data.

var CACHE = 'gne-v1';
var SLOW_AFTER_MS = 6000;
var OFFLINE_HEADER = 'x-gne-offline';

var STATES = ['massachusetts', 'connecticut', 'new-hampshire', 'maine', 'rhode-island', 'vermont'];
var CODES = ['ma', 'ct', 'nh', 'me', 'ri', 'vt'];

// Saved on first visit, so it works offline before it has been opened.
var SHELL = [
  'index.html', 'explore.html', 'favorites.html', 'more.html', 'install.html', 'offline.html',
  'multi-facility-tee-times-test.html', 'indoor-tee-times-test.html', 'indoor-golf.html', 'redtail-tee-times.html',
  'featured-courses.html', 'featured-ranges.html',
  'courses/red-tail-golf-club.html', 'courses/shaker-hills-golf-club.html',
  'courses/wachusett-country-club.html', 'courses/windham-golf-course.html',
  'indoor-facilities/club-72-golf-simulators.html', 'indoor-facilities/the-back-nine-golf-maynard.html',
  'driving-ranges/sun-n-air-golf-center.html', 'driving-ranges/windham-driving-range.html',
  'css/styles.css',
  'js/config.js', 'js/teetimes.js', 'js/favorites-store.js', 'js/facilities.js',
  'js/main.js', 'js/app.js', 'js/explore.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'images/logo.png', 'images/wordmark.png',
  'data/driving-ranges.json', 'data/teetimes.json'
];
STATES.forEach(function(s){
  SHELL.push(s + '.html', 'indoor-' + s + '.html', 'par3-' + s + '.html');
});
CODES.forEach(function(c){
  SHELL.push('data/' + c + '-courses.json', 'data/' + c + '-indoor.json', 'data/' + c + '-par3.json');
});

var SCOPE = new URL(self.registration.scope);

// one saved copy per address: "?v=3" and "?q=windham" share the file's entry
function keyFor(url){
  var path = url.pathname;
  if(path.charAt(path.length - 1) === '/') path += 'index.html';
  return url.origin + path;
}

function worthSaving(response){
  return response.ok && response.type === 'basic' && !response.redirected;
}

function refresh(address){
  return caches.open(CACHE).then(function(cache){
    return fetch(address, {cache: 'no-cache'}).then(function(response){
      if(worthSaving(response)) return cache.put(keyFor(new URL(address)), response);
      if(response.status === 404) return cache.delete(address);
    }).catch(function(){});   // one missing file must not stop the rest
  });
}

// the shell, plus every page the visitor has opened
function refreshAll(){
  return caches.open(CACHE).then(function(cache){ return cache.keys(); }).then(function(keys){
    var wanted = {};
    SHELL.forEach(function(path){ wanted[new URL(path, SCOPE).href] = true; });
    keys.forEach(function(request){ wanted[request.url] = true; });
    var list = Object.keys(wanted);
    // a few at a time, so a slow phone or small server isn't flooded
    function next(){
      if(!list.length) return Promise.resolve();
      return Promise.all(list.splice(0, 6).map(refresh)).then(next);
    }
    return next();
  });
}

self.addEventListener('install', function(event){
  self.skipWaiting();
  event.waitUntil(refreshAll());
});

self.addEventListener('activate', function(event){
  event.waitUntil(
    caches.keys().then(function(names){
      return Promise.all(names.filter(function(n){ return n.indexOf('gne-') === 0 && n !== CACHE; })
        .map(function(n){ return caches.delete(n); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('message', function(event){
  if(event.data === 'refresh') event.waitUntil(refreshAll());
});

function markOffline(response){
  var headers = new Headers(response.headers);
  headers.set(OFFLINE_HEADER, '1');
  return response.blob().then(function(body){
    return new Response(body, {status: response.status, statusText: response.statusText, headers: headers});
  });
}

function networkFirst(event, url){
  var request = event.request;
  var key = keyFor(url);
  // 'no-cache' makes the browser check with the server instead of reusing an
  // old copy; requests already marked 'no-store' stay that way
  var network = fetch(request, request.cache === 'no-store' ? undefined : {cache: 'no-cache'})
    .then(function(response){
      if(worthSaving(response)){
        var copy = response.clone();
        event.waitUntil(caches.open(CACHE).then(function(cache){ return cache.put(key, copy); }));
      }
      return response;
    });
  event.waitUntil(network.catch(function(){}));

  function saved(){
    return caches.open(CACHE).then(function(cache){ return cache.match(key); });
  }

  return new Promise(function(resolve, reject){
    var done = false;
    function answer(response){
      if(!done){ done = true; resolve(response); }
    }
    function useSaved(otherwise){
      saved().then(function(copy){
        if(done) return;
        if(copy) markOffline(copy).then(answer);
        else if(otherwise) otherwise();
      });
    }
    var timer = setTimeout(function(){ useSaved(); }, SLOW_AFTER_MS);
    network.then(function(response){
      clearTimeout(timer);
      if(response.status >= 500) useSaved(function(){ answer(response); });
      else answer(response);
    }, function(err){
      clearTimeout(timer);
      useSaved(function(){
        if(request.mode === 'navigate') answer(Response.redirect(new URL('offline.html', SCOPE).href));
        else reject(err);
      });
    });
  });
}

self.addEventListener('fetch', function(event){
  var request = event.request;
  if(request.method !== 'GET') return;
  var url = new URL(request.url);
  // other sites (maps, fonts, booking) and anything server-side are left alone
  if(url.origin !== SCOPE.origin || url.pathname.indexOf(SCOPE.pathname) !== 0) return;
  if(/\.php$/i.test(url.pathname)) return;
  event.respondWith(networkFirst(event, url));
});
