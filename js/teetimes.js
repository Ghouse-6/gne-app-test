// The one place tee times are loaded from. Pages ask GNETeeTimes for data and
// only do the drawing, so switching to booking links or a live feed later means
// changing this file, not the pages.
//
//   GNETeeTimes.outdoor()      -> {lastUpdated, days:[{date,label,facilities:[...]}]}
//   GNETeeTimes.facility(id)   -> {lastUpdated, days:[{date,label,periods:[...]}]}
//   GNETeeTimes.indoor()       -> {lastUpdated, facilities:[{..., days:[...]}]}
//
// Load js/config.js before this file.
var GNETeeTimes = (function(){
  // resolved from this script's own address, so it works from any folder
  var DATA_URL = new URL('../data/teetimes.json', document.currentScript.src).href;
  var demo = !!(window.GNE_CONFIG && window.GNE_CONFIG.demoTeeTimes);
  var request = null;
  var offline = false;   // true when the answer is a saved copy, not the server's

  function load(){
    if(!request){
      request = fetch(DATA_URL, {cache: 'no-store'}).then(function(res){
        if(!res.ok) throw new Error('tee times: HTTP ' + res.status);
        offline = res.headers.get('x-gne-offline') === '1';   // set by sw.js
        return res.json();
      }).then(function(json){
        if(offline) showOffline(json);
        return json;
      });
      request.catch(function(){ request = null; });
    }
    return request.then(function(json){ return JSON.parse(JSON.stringify(json)); });
  }

  // "2026-08-14" + "4:40 PM" -> Date in the visitor's own time zone
  function when(date, time){
    var m = /(\d+):(\d+)\s*([AP])M/i.exec(time);
    var hour = (+m[1] % 12) + (m[3].toUpperCase() === 'P' ? 12 : 0);
    var d = date.split('-');
    return new Date(+d[0], +d[1] - 1, +d[2], hour, +m[2]);
  }

  // Real data only: never offer a time that has already gone by.
  function upcomingDays(days, now){
    return days.map(function(day){
      var facilities = day.facilities.map(function(f){
        var periods = f.periods.map(function(p){
          var times = p.times.filter(function(t){ return when(day.date, t.time) > now; });
          return Object.assign({}, p, {times: times});
        }).filter(function(p){ return p.times.length; });
        return Object.assign({}, f, {periods: periods});
      }).filter(function(f){ return f.periods.length; });
      return Object.assign({}, day, {facilities: facilities});
    }).filter(function(day){ return day.facilities.length; });
  }

  function upcomingIndoor(facilities, now){
    return facilities.map(function(f){
      var days = f.days.map(function(day){
        var windows = day.windows.filter(function(w){ return when(day.date, w.end) > now; });
        return Object.assign({}, day, {windows: windows});
      }).filter(function(day){ return day.windows.length; });
      return Object.assign({}, f, {days: days});
    }).filter(function(f){ return f.days.length; });
  }

  function outdoor(){
    return load().then(function(json){
      var section = json.outdoor;
      return {
        lastUpdated: section.lastUpdated,
        days: demo ? section.days : upcomingDays(section.days, new Date())
      };
    });
  }

  function facility(id){
    return outdoor().then(function(data){
      var days = [];
      data.days.forEach(function(day){
        day.facilities.forEach(function(f){
          if(f.id === id) days.push({date: day.date, label: day.label, periods: f.periods});
        });
      });
      return {lastUpdated: data.lastUpdated, days: days};
    });
  }

  function indoor(){
    return load().then(function(json){
      var section = json.indoor;
      return {
        lastUpdated: section.lastUpdated,
        facilities: demo ? section.facilities : upcomingIndoor(section.facilities, new Date())
      };
    });
  }

  function dateLabel(lastUpdated, withTime){
    var options = {month: 'short', day: 'numeric', year: 'numeric'};
    if(withTime){ options.hour = 'numeric'; options.minute = '2-digit'; }
    return new Date(lastUpdated).toLocaleString('en-US', options);
  }

  function updatedLabel(lastUpdated){
    var prefix = offline ? 'Offline · last updated ' : (demo ? 'Demo data · ' : 'Updated ');
    return prefix + dateLabel(lastUpdated, offline);
  }

  // A saved copy is never presented as current: say how old it is and take the
  // booking buttons away (the stylesheet hides them under .tt-offline).
  function showOffline(json){
    document.documentElement.classList.add('tt-offline');
    var part = /indoor/.test(location.pathname) ? json.indoor : json.outdoor;
    var text = "Can't reach the server. These tee times were last updated " +
      dateLabel(part.lastUpdated, true) + ' and may no longer be available. Reconnect to book.';
    var notice = document.querySelector('[data-tt-offline]');
    var anchor = document.getElementById('teetimesUpdated');
    if(!notice && anchor){
      notice = document.createElement('div');
      anchor.parentNode.parentNode.insertBefore(notice, anchor.parentNode.nextSibling);
    }
    if(!notice) return;
    notice.className = 'tt-offline-notice';
    notice.setAttribute('role', 'status');
    notice.textContent = text;
    notice.hidden = false;
  }

  // Tee times go stale: get fresh ones when the connection returns, or when the
  // app is brought back after a while in the background.
  if(document.currentScript){
    var hiddenAt = 0;
    var onTeeTimesPage = /tee-times/.test(location.pathname);
    window.addEventListener('online', function(){
      if(offline && onTeeTimesPage) location.reload();
    });
    document.addEventListener('visibilitychange', function(){
      if(document.hidden) hiddenAt = Date.now();
      else if(onTeeTimesPage && hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000) location.reload();
    });
  }

  // <div data-demo-banner hidden> and <span data-demo-badge hidden> are filled
  // in only while demo mode is on.
  function showLabels(){
    if(!demo) return;
    document.querySelectorAll('[data-demo-banner]').forEach(function(el){
      el.className = 'demo-banner';
      el.textContent = 'Demo: sample tee times for testing. These are not real availability.';
      el.hidden = false;
    });
    document.querySelectorAll('[data-demo-badge]').forEach(function(el){
      el.className = 'demo-badge';
      el.textContent = 'Demo';
      el.hidden = false;
    });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showLabels);
  else showLabels();

  return {
    demo: demo,
    outdoor: outdoor,
    facility: facility,
    indoor: indoor,
    updatedLabel: updatedLabel,
    upcomingDays: upcomingDays,
    emptyHtml: '<p class="teetimes-empty">No upcoming tee times are listed right now.</p>'
  };
})();
