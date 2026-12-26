// The installed-app side of the site: offline support, the offline notice,
// install buttons and the iPhone reminder. Load after js/main.js.
(function(){
  var ROOT = new URL('../', document.currentScript.src).href;
  var REFRESH_KEY = 'gne_offline_refreshed';
  var IOS_HINT_KEY = 'gne_ios_install_hint';
  var TWELVE_HOURS = 12 * 60 * 60 * 1000;

  var ua = navigator.userAgent;
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  function remembered(key){
    try{ return localStorage.getItem(key); }catch(e){ return null; }
  }
  function remember(key, value){
    try{ localStorage.setItem(key, value); }catch(e){}
  }

  // ---- offline copy and updates ----
  if('serviceWorker' in navigator && window.isSecureContext){
    navigator.serviceWorker.register(ROOT + 'sw.js', {updateViaCache: 'none'}).then(function(registration){
      document.addEventListener('visibilitychange', function(){
        if(!document.hidden) registration.update().catch(function(){});
      });
    }).catch(function(err){ console.warn('Offline support is not available', err); });

    // twice a day, bring the offline copy up to date with the server
    navigator.serviceWorker.ready.then(function(registration){
      var last = +remembered(REFRESH_KEY) || 0;
      if(navigator.onLine && Date.now() - last > TWELVE_HOURS){
        remember(REFRESH_KEY, String(Date.now()));
        // the first visit has just saved everything while installing
        if(last && registration.active) registration.active.postMessage('refresh');
      }
    });
  }

  // ---- offline notice ----
  var offlineBar = document.createElement('div');
  offlineBar.className = 'offline-bar';
  offlineBar.setAttribute('role', 'status');
  offlineBar.textContent = "You're offline. Showing saved information; maps and booking need a connection.";
  function showConnection(){
    offlineBar.hidden = navigator.onLine;
  }
  showConnection();
  document.body.insertBefore(offlineBar, document.body.firstChild);
  window.addEventListener('online', showConnection);
  window.addEventListener('offline', showConnection);

  // ---- install ----
  var installEvent = null;
  function each(selector, fn){
    Array.prototype.forEach.call(document.querySelectorAll(selector), fn);
  }

  window.addEventListener('beforeinstallprompt', function(event){
    event.preventDefault();
    installEvent = event;
    each('[data-install-button]', function(el){ el.hidden = false; });
  });
  window.addEventListener('appinstalled', function(){
    each('[data-install-button], [data-install-tip]', function(el){ el.hidden = true; });
  });
  document.addEventListener('click', function(event){
    var button = event.target.closest && event.target.closest('[data-install-button]');
    if(!button || !installEvent) return;
    installEvent.prompt();
    installEvent = null;
    button.hidden = true;
  });

  if(installed){
    each('[data-installed-note]', function(el){ el.hidden = false; });
  }else if(isIOS || isAndroid){
    each('[data-install-tip]', function(el){ el.hidden = false; });
  }

  // ---- iPhone: suggest installing before the first favorite ----
  // Favorites saved in the browser don't carry over to the Home Screen app.
  function askToInstallFirst(starButton){
    var overlay = document.createElement('div');
    overlay.className = 'install-prompt';
    overlay.innerHTML =
      '<div class="install-prompt-box" role="dialog" aria-modal="true" aria-labelledby="installPromptTitle">' +
        '<h2 id="installPromptTitle">Install the app first?</h2>' +
        '<p>On iPhone and iPad, favorites saved in the browser don\'t carry over to the Home Screen app. ' +
        'Add Golfing NE to your Home Screen, then save your favorites there.</p>' +
        '<a class="btn-mini btn-mini-accent" href="' + ROOT + 'install.html">Show me how</a>' +
        '<button type="button" class="btn-mini" data-choice="save">Save here anyway</button>' +
        '<button type="button" class="install-prompt-later" data-choice="later">Not now</button>' +
      '</div>';

    function close(){
      overlay.remove();
      document.removeEventListener('keydown', onKey);
      starButton.focus();
    }
    function onKey(event){
      if(event.key === 'Escape') close();
    }
    overlay.addEventListener('click', function(event){
      var choice = event.target.getAttribute('data-choice');
      if(choice === 'save'){
        remember(IOS_HINT_KEY, '1');
        close();
        starButton.click();
      }else if(choice === 'later' || event.target === overlay){
        close();
      }
    });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    overlay.querySelector('a').focus();
  }

  if(isIOS && !installed){
    // capture phase: runs before the star button's own handler in main.js
    document.addEventListener('click', function(event){
      var star = event.target.closest && event.target.closest('.favorite-btn[data-fav-id]');
      if(!star || remembered(IOS_HINT_KEY) || GNEFavorites.isFavorite(star.getAttribute('data-fav-id'))) return;
      event.preventDefault();
      event.stopPropagation();
      askToInstallFirst(star);
    }, true);
  }
})();
