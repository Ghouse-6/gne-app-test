// Explore page: search and filter every facility. The list comes from
// GNEFacilities (js/facilities.js), which reads the same data files as the
// directory pages. Load after js/main.js.
(function(){
  var PAGE_SIZE = 40;
  var STATE_NAMES = {MA:'Massachusetts', CT:'Connecticut', NH:'New Hampshire', ME:'Maine', RI:'Rhode Island', VT:'Vermont'};
  var ACCESS = {
    public: ['Public', 'Public/Semi-Private', 'Public/Resort', 'Resort/Public'],
    municipal: ['Municipal', 'State-owned (DCR)']
  };
  var KIND_LABEL = {course: 'Golf course', range: 'Driving range', indoor: 'Indoor golf'};

  var els = {};
  ['exploreSearch', 'exploreState', 'exploreType', 'exploreAccess', 'exploreCount',
   'exploreNote', 'exploreList', 'exploreMore', 'exploreClear',
   'exploreRentals', 'exploreRentalNote'].forEach(function(id){
    els[id] = document.getElementById(id);
  });

  var all = [];
  var matches = [];
  var shown = 0;

  function plain(text){
    return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function matchesType(f, type){
    if(type === 'all') return true;
    if(type === 'par3') return f.par3;
    return f.kind === type;
  }

  function filters(){
    return {
      q: els.exploreSearch.value.trim(),
      state: els.exploreState.value,
      type: els.exploreType.value,
      access: els.exploreAccess.value,
      rentals: els.exploreRentals.checked ? '1' : ''
    };
  }

  // keep the choices in the address, so Back returns to the same results
  function remember(f){
    var params = new URLSearchParams();
    Object.keys(f).forEach(function(key){
      if(f[key] && f[key] !== 'all') params.set(key, f[key]);
    });
    var query = params.toString();
    history.replaceState(null, '', location.pathname + (query ? '?' + query : ''));
  }

  function restore(){
    var params = new URLSearchParams(location.search);
    els.exploreSearch.value = params.get('q') || '';
    els.exploreRentals.checked = params.get('rentals') === '1';
    [['exploreState', 'state'], ['exploreType', 'type'], ['exploreAccess', 'access']].forEach(function(pair){
      var select = els[pair[0]], value = params.get(pair[1]);
      select.value = value || 'all';
      if(select.selectedIndex < 0) select.value = 'all';
    });
  }

  function card(f){
    var typeName = GNEFacilities.typeNames[f.kind];
    var place = f.town + ', ' + f.state;
    var star = favoriteButtonHtml({
      id: 'slug:' + f.id, name: f.name, town: place, region: f.region, href: f.page, type: typeName
    });

    var badges = '';
    if(f.member) badges += '<span class="member-badge">&#9733; Member</span>';
    badges += '<span class="explore-kind">' + KIND_LABEL[f.kind] + (f.par3 ? ' · Par 3' : '') + '</span>';
    if(f.rentalClubs) badges += rentalTagHtml();
    if(f.type){
      var style = TYPE_STYLE[f.type] || {cls: 'semi', label: f.type};
      badges += '<span class="badge ' + style.cls + '">' + escapeHtml(style.label) + '</span>';
    }

    var meta = [place, f.region, f.holes ? f.holes + ' holes' : ''].filter(Boolean).map(escapeHtml).join(' &middot; ');

    var links = f.page
      ? '<a href="' + escapeHtml(f.page) + '">View facility</a>'
      : '<a href="' + escapeHtml(f.listPage) + '">State list</a>';
    if(f.website) links += '<a href="' + escapeHtml(f.website) + '" target="_blank" rel="noopener">Website &#8599;</a>';
    if(f.bookingUrl) links += '<a href="' + escapeHtml(f.bookingUrl) + '" target="_blank" rel="noopener">Book &#8599;</a>';

    return '<li class="explore-card' + (f.member ? ' is-member' : '') + '">' +
      '<div class="explore-main">' +
        '<div class="explore-badges">' + badges + '</div>' +
        '<h2>' + (f.page ? '<a href="' + escapeHtml(f.page) + '">' + escapeHtml(f.name) + '</a>' : escapeHtml(f.name)) + '</h2>' +
        '<p class="explore-meta">' + meta + '</p>' +
        (f.address ? '<p class="explore-meta">' + escapeHtml(f.address) + '</p>' : '') +
        '<p class="explore-links">' + links + '</p>' +
      '</div>' +
      star +
    '</li>';
  }

  function showMore(){
    var next = matches.slice(shown, shown + PAGE_SIZE);
    els.exploreList.insertAdjacentHTML('beforeend', next.map(card).join(''));
    shown += next.length;
    els.exploreMore.hidden = shown >= matches.length;
  }

  function apply(){
    // only golf courses are marked public or municipal
    var noAccess = els.exploreType.value === 'indoor' || els.exploreType.value === 'range';
    if(noAccess) els.exploreAccess.value = 'all';
    els.exploreAccess.disabled = noAccess;

    var f = filters();
    var words = plain(f.q).split(/\s+/).filter(Boolean);
    matches = all.filter(function(item){
      return (f.state === 'all' || item.state === f.state) &&
        matchesType(item, f.type) &&
        (f.access === 'all' || ACCESS[f.access].indexOf(item.type) !== -1) &&
        (!f.rentals || item.rentalClubs) &&
        words.every(function(word){ return item.search.indexOf(word) !== -1; });
    });

    els.exploreCount.textContent = matches.length + (matches.length === 1 ? ' facility' : ' facilities');
    els.exploreNote.hidden = f.access === 'all';
    els.exploreRentalNote.hidden = !f.rentals;
    els.exploreClear.hidden = !(f.q || f.rentals || f.state !== 'all' || f.type !== 'all' || f.access !== 'all');
    els.exploreList.innerHTML = matches.length ? '' : '<li class="explore-empty">Nothing matches. Try fewer filters or a shorter search.</li>';
    shown = 0;
    showMore();
    remember(f);
  }

  restore();
  els.exploreSearch.addEventListener('input', apply);
  ['exploreState', 'exploreType', 'exploreAccess'].forEach(function(id){
    els[id].addEventListener('change', apply);
  });
  els.exploreRentals.addEventListener('change', apply);
  els.exploreMore.addEventListener('click', showMore);
  els.exploreClear.addEventListener('click', function(){
    els.exploreSearch.value = '';
    els.exploreRentals.checked = false;
    els.exploreState.value = els.exploreType.value = els.exploreAccess.value = 'all';
    apply();
  });

  GNEFacilities.load()
    .then(function(catalog){
      all = catalog.list.map(function(item){
        item.search = plain([item.name, item.town, item.region, item.address, item.state, STATE_NAMES[item.state]].join(' '));
        return item;
      }).sort(function(a, b){
        return (b.member ? 1 : 0) - (a.member ? 1 : 0) || a.name.localeCompare(b.name);
      });
      apply();
    })
    .catch(function(err){
      console.error('Could not load facilities', err);
      els.exploreCount.textContent = 'The list could not be loaded. Check your connection and reload.';
    });
})();
