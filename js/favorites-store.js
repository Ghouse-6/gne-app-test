// Where favorites are kept. This is the only file that touches the storage, so
// adding accounts later means changing it and nothing else.
//
// A saved favorite is {id, name, town, region, href, type, photo}. The id is
// "slug:" + the facility's permanent id from the data files. The prefix is
// kept so favorites saved before every facility had an id still match.
//
// Load before js/main.js.
var GNEFavorites = (function(){
  var STORAGE_KEY = 'gne_favorites';
  var CHANGED = 'gne:favorites-changed';

  function read(){
    try{
      var list = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(list) ? list.filter(function(f){ return f && f.id; }) : [];
    }catch(e){
      return [];
    }
  }

  function announce(list){
    document.dispatchEvent(new CustomEvent(CHANGED, {detail: list}));
  }

  function write(list){
    try{
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }catch(e){}
    announce(list);
  }

  // Ask the browser not to clear saved data when it is short of space. Where
  // that isn't supported, or is refused, favorites work as before.
  function askToPersist(){
    var storage = navigator.storage;
    if(!storage || !storage.persist || !storage.persisted) return;
    storage.persisted()
      .then(function(already){ return already || storage.persist(); })
      .catch(function(){});
  }

  // ids of everything saved, for marking many buttons at once
  function ids(){
    var set = {};
    read().forEach(function(f){ set[f.id] = true; });
    return set;
  }

  function isFavorite(id){
    return !!ids()[id];
  }

  function add(facility){
    var list = read();
    if(!list.some(function(f){ return f.id === facility.id; })){
      list.push(facility);
      write(list);
      askToPersist();
    }
  }

  function remove(id){
    write(read().filter(function(f){ return f.id !== id; }));
  }

  function toggle(facility){
    if(isFavorite(facility.id)){
      remove(facility.id);
      return false;
    }
    add(facility);
    return true;
  }

  // keep other open tabs in step
  window.addEventListener('storage', function(e){
    if(e.key === STORAGE_KEY || e.key === null) announce(read());
  });

  return {read: read, ids: ids, isFavorite: isFavorite, add: add, remove: remove, toggle: toggle};
})();
