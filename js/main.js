// Smooth-scroll for in-page nav links
document.querySelectorAll('a[href^="#"]').forEach(function(a){
  a.addEventListener('click', function(e){
    var target = document.querySelector(a.getAttribute('href'));
    if(target){
      e.preventDefault();
      target.scrollIntoView({behavior:'smooth', block:'start'});
    }
  });
});

// Nav dropdown (e.g. "Golf Courses" with state sublinks): click to toggle,
// close on outside click or Escape.
document.querySelectorAll('.nav-dropdown').forEach(function(dropdown){
  var toggle = dropdown.querySelector('.nav-dropdown-toggle');
  toggle.addEventListener('click', function(e){
    e.stopPropagation();
    var isOpen = dropdown.classList.contains('open');
    document.querySelectorAll('.nav-dropdown.open').forEach(function(d){
      d.classList.remove('open');
      d.querySelector('.nav-dropdown-toggle').setAttribute('aria-expanded', 'false');
    });
    if(!isOpen){
      dropdown.classList.add('open');
      toggle.setAttribute('aria-expanded', 'true');
    }
  });
});
document.addEventListener('click', function(){
  document.querySelectorAll('.nav-dropdown.open').forEach(function(d){
    d.classList.remove('open');
    d.querySelector('.nav-dropdown-toggle').setAttribute('aria-expanded', 'false');
  });
});
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape'){
    document.querySelectorAll('.nav-dropdown.open').forEach(function(d){
      d.classList.remove('open');
      d.querySelector('.nav-dropdown-toggle').setAttribute('aria-expanded', 'false');
    });
  }
});

// Mobile nav: hamburger button opens the primary nav as a dropdown panel
// below the header on narrow viewports; closes on outside click, Escape,
// or link click.
document.querySelectorAll('.nav-mobile-toggle').forEach(function(btn){
  var header = btn.closest('header.site');
  if(!header) return;
  btn.addEventListener('click', function(e){
    e.stopPropagation();
    var isOpen = header.classList.toggle('nav-open');
    btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
});
function closeMobileNav(header){
  header.classList.remove('nav-open');
  var btn = header.querySelector('.nav-mobile-toggle');
  if(btn) btn.setAttribute('aria-expanded', 'false');
}
document.addEventListener('click', function(e){
  document.querySelectorAll('header.site.nav-open').forEach(function(h){
    if(!h.contains(e.target)) closeMobileNav(h);
  });
});
document.querySelectorAll('header.site nav.primary a').forEach(function(a){
  a.addEventListener('click', function(){
    var header = a.closest('header.site');
    if(header) closeMobileNav(header);
  });
});
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape'){
    document.querySelectorAll('header.site.nav-open').forEach(closeMobileNav);
  }
});

// Mobile sub-nav: hamburger-style toggle collapses the "Quick links" row
// into a dropdown panel on narrow viewports; closes on outside click, Escape,
// or link click.
document.querySelectorAll('.subnav-mobile-toggle').forEach(function(btn){
  var nav = btn.closest('nav.subnav');
  if(!nav) return;
  btn.addEventListener('click', function(e){
    e.stopPropagation();
    var isOpen = nav.classList.toggle('subnav-open');
    btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
});
function closeSubnav(nav){
  nav.classList.remove('subnav-open');
  var btn = nav.querySelector('.subnav-mobile-toggle');
  if(btn) btn.setAttribute('aria-expanded', 'false');
}
document.addEventListener('click', function(e){
  document.querySelectorAll('nav.subnav.subnav-open').forEach(function(n){
    if(!n.contains(e.target)) closeSubnav(n);
  });
});
document.querySelectorAll('nav.subnav .subnav-inner a').forEach(function(a){
  a.addEventListener('click', function(){
    var nav = a.closest('nav.subnav');
    if(nav) closeSubnav(nav);
  });
});
document.addEventListener('keydown', function(e){
  if(e.key === 'Escape'){
    document.querySelectorAll('nav.subnav.subnav-open').forEach(closeSubnav);
  }
});

// Favorites: the storage lives in js/favorites-store.js (GNEFavorites). This
// part draws the star buttons and wires up any ".favorite-btn" (toggle save) or
// ".favorite-remove-btn" (remove) anywhere on the page, including rows added
// later by loadDirectory/loadSimpleList.
function buildFavoriteId(c){
  return 'slug:' + (c.id || c.slug);
}

// the star button for one row of a directory table
function rowFavoriteHtml(record, type, href){
  if(!record.id && !record.slug) return '';
  return favoriteButtonHtml({
    id: buildFavoriteId(record), name: record.name || record.facility, town: record.town,
    region: record.region || '', href: href || '', type: type
  });
}

function favoriteButtonHtml(course, opts){
  opts = opts || {};
  var extraClass = opts.pill ? ' favorite-btn-pill' : '';
  var label = opts.pill ? '<span class="favorite-btn-label">Save</span>' : '';
  return (
    '<button type="button" class="favorite-btn' + extraClass + '" ' +
      'data-fav-id="' + escapeHtml(course.id) + '" ' +
      'data-fav-name="' + escapeHtml(course.name || '') + '" ' +
      'data-fav-town="' + escapeHtml(course.town || '') + '" ' +
      'data-fav-region="' + escapeHtml(course.region || '') + '" ' +
      'data-fav-href="' + escapeHtml(course.href || '') + '" ' +
      'data-fav-type="' + escapeHtml(course.type || '') + '" ' +
      'data-fav-photo="' + escapeHtml(course.photo || '') + '" ' +
      'aria-pressed="false">' +
      '<svg width="' + (opts.pill ? 14 : 15) + '" height="' + (opts.pill ? 14 : 15) + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.16 6.6.62-5 4.6 1.4 6.62L12 17.3l-5.9 3.2 1.4-6.62-5-4.6 6.6-.62L12 2.5z" stroke-linejoin="round"/></svg>' +
      label +
    '</button>'
  );
}

(function(){
  function syncButton(btn, saved){
    var active = !!saved[btn.getAttribute('data-fav-id')];
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.title = active ? 'Remove from favorites' : 'Save to favorites';
    var label = btn.querySelector('.favorite-btn-label');
    var labelText = active ? 'Saved' : 'Save';
    if(label && label.textContent !== labelText) label.textContent = labelText;
  }

  function syncAll(){
    var saved = GNEFavorites.ids();
    document.querySelectorAll('.favorite-btn[data-fav-id]').forEach(function(btn){
      syncButton(btn, saved);
    });
  }

  document.addEventListener('click', function(e){
    var toggleBtn = e.target.closest('.favorite-btn[data-fav-id]');
    if(toggleBtn){
      e.preventDefault();
      GNEFavorites.toggle({
        id: toggleBtn.getAttribute('data-fav-id'),
        name: toggleBtn.getAttribute('data-fav-name') || '',
        town: toggleBtn.getAttribute('data-fav-town') || '',
        region: toggleBtn.getAttribute('data-fav-region') || '',
        href: toggleBtn.getAttribute('data-fav-href') || '',
        type: toggleBtn.getAttribute('data-fav-type') || '',
        photo: toggleBtn.getAttribute('data-fav-photo') || ''
      });
      return;
    }
    var removeBtn = e.target.closest('.favorite-remove-btn[data-fav-id]');
    if(removeBtn){
      e.preventDefault();
      GNEFavorites.remove(removeBtn.getAttribute('data-fav-id'));
    }
  });

  document.addEventListener('gne:favorites-changed', syncAll);
  document.addEventListener('DOMContentLoaded', syncAll);
  new MutationObserver(syncAll).observe(document.documentElement, {childList: true, subtree: true});
})();

// Featured-card carousel (e.g. indoor-massachusetts.html "Featured indoor
// golf facilities"): arrow buttons scroll the row by one card's width.
document.querySelectorAll('.featured-carousel').forEach(function(carousel){
  var scroller = carousel.querySelector('.featured-grid');
  if(!scroller) return;
  var prevBtn = carousel.querySelector('.carousel-arrow.prev');
  var nextBtn = carousel.querySelector('.carousel-arrow.next');
  function scrollByCard(dir){
    var card = scroller.querySelector('.featured-card');
    var gap = parseFloat(getComputedStyle(scroller).columnGap) || 0;
    var amount = card ? card.getBoundingClientRect().width + gap : scroller.clientWidth;
    scroller.scrollBy({left: dir * amount, behavior: 'smooth'});
  }
  if(prevBtn) prevBtn.addEventListener('click', function(){ scrollByCard(-1); });
  if(nextBtn) nextBtn.addEventListener('click', function(){ scrollByCard(1); });
});

function escapeHtml(value){
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Wires click-to-sort onto a table's "Course"/"Town" header cells (matched
// by header text, case-insensitive — headers with no matching key are left
// alone). getItems/setItems read and replace the caller's current item
// list; rerender repaints the table afterward.
function attachTableSort(table, getItems, setItems, rerender){
  if(!table) return;
  var sortKeys = {'course': 'name', 'facility': 'facility', 'town': 'town'};
  var sortState = {key: null, dir: 1};
  var headerCells = table.querySelectorAll('thead th');
  headerCells.forEach(function(th){
    var key = sortKeys[th.textContent.trim().toLowerCase()];
    if(!key) return;
    th.classList.add('sortable');
    th.addEventListener('click', function(){
      sortState.dir = (sortState.key === key) ? sortState.dir * -1 : 1;
      sortState.key = key;
      setItems(getItems().slice().sort(function(a, b){
        var av = (a[key] || '').toString().toLowerCase();
        var bv = (b[key] || '').toString().toLowerCase();
        if(av < bv) return -1 * sortState.dir;
        if(av > bv) return 1 * sortState.dir;
        return 0;
      }));
      headerCells.forEach(function(h){ h.classList.remove('sort-asc', 'sort-desc'); });
      th.classList.add(sortState.dir === 1 ? 'sort-asc' : 'sort-desc');
      rerender();
    });
  });
}

// Shared loader for the imported-data directory sections (Massachusetts
// courses, indoor golf, etc.): fetches a JSON file, builds a "group by"
// dropdown with live counts, renders a table, and wires up filtering.
// Pages only need to include the sections they actually use — a missing
// select/tbody pair (e.g. this page has no Connecticut table) is skipped.
function loadDirectory(opts){
  if(!document.getElementById(opts.selectId) || !document.getElementById(opts.tbodyId)) return;
  fetch(opts.url, {cache: 'no-store'})
    .then(function(res){ return res.json(); })
    .then(function(items){
      var counts = {};
      items.forEach(function(item){
        var key = item[opts.groupKey];
        counts[key] = (counts[key] || 0) + 1;
      });

      var select = document.getElementById(opts.selectId);
      var optionsHtml = ['<option value="all">All ' + opts.groupLabel + ' — ' + items.length + ' ' + opts.itemLabel + '</option>'];
      Object.keys(counts).forEach(function(key){
        optionsHtml.push(
          '<option value="' + escapeHtml(key) + '">' + escapeHtml(key) + ' — ' + counts[key] + ' ' + opts.itemLabel + '</option>'
        );
      });
      select.innerHTML = optionsHtml.join('');

      var tbody = document.getElementById(opts.tbodyId);
      var countEl = document.getElementById(opts.countId);
      var currentItems = items;
      var rentalBox = addRentalFilter(items, tbody, function(){ renderRows(); });

      function renderRows(){
        tbody.innerHTML = currentItems.map(function(item){
          return '<tr data-group="' + escapeHtml(item[opts.groupKey]) + '">' + opts.renderRow(item) + '</tr>';
        }).join('');
        var val = select.value;
        var visible = 0;
        var rentalsOnly = !!rentalBox && rentalBox.checked;
        tbody.querySelectorAll('tr').forEach(function(row, i){
          var show = (val === 'all' || row.getAttribute('data-group') === val) &&
            (!rentalsOnly || !!currentItems[i].rentalClubs);
          row.style.display = show ? '' : 'none';
          if(show) visible++;
        });
        countEl.textContent = visible;
      }

      renderRows();

      select.addEventListener('change', renderRows);

      attachTableSort(tbody.closest('table'),
        function(){ return currentItems; },
        function(sorted){ currentItems = sorted; },
        renderRows);
    })
    .catch(function(err){
      console.error('Could not load ' + opts.url, err);
    });
}

// Massachusetts directory: loaded from data/ma-courses.json (imported from
// Massachusetts_Public_Golf_Courses.xlsx).
var TYPE_STYLE = {
  'Public': {cls:'public', label:'Public'},
  'Municipal': {cls:'municipal', label:'Municipal'},
  'Semi-Private': {cls:'semi', label:'Semi-Private'},
  'State-owned (DCR)': {cls:'state', label:'State-Owned (DCR)'},
  'Public/Semi-Private': {cls:'semi', label:'Public / Semi-Private'},
  'Public/Resort': {cls:'public', label:'Public / Resort'},
  'Resort/Public': {cls:'public', label:'Resort / Public'},
  'Military': {cls:'state', label:'Military'}
};

// "Rental Clubs" label, shown for records marked "rentalClubs": true
var RENTAL_ICON = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(24 12 13)"><rect x="8.5" y="9.5" width="7" height="12.5" rx="2"/><path d="M8 12h8"/><path d="M10 15h4v4h-4z"/><path d="M10.5 9.5V5M13.5 9.5V4"/><ellipse cx="9.4" cy="4" rx="2" ry="1.6" fill="currentColor"/><path d="M13.5 4.4V2.6l3.2-.6.3 2z" fill="currentColor"/></g></svg>';

function rentalTagHtml(){
  return '<span class="rental-tag">' + RENTAL_ICON + 'Rental Clubs</span>';
}

// The other facility labels. Each shows for records with that field set to true.
var FEATURES = [
  {key: 'carts', label: 'Carts', icon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h12M6 5l-1 9M14 5l3 7"/><path d="M2.5 17v-3h9l2 2 3-4c3 0 4.5 2 4.5 5h-2"/><path d="M10 17h5"/><circle cx="7" cy="17.5" r="2.3"/><circle cx="17" cy="17.5" r="2.3"/></svg>'},
  {key: 'drivingRange', label: 'Driving Range', icon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11h14l-1.5 10h-11z"/><circle cx="8.5" cy="8.5" r="2.3"/><circle cx="15.5" cy="8.5" r="2.3"/><circle cx="12" cy="5.5" r="2.3"/><path d="M6 15h12"/></svg>'},
  {key: 'practiceGreen', label: 'Practice Green', icon: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17V3l7 3-7 3"/><ellipse cx="12" cy="18" rx="9" ry="3.5"/></svg>'}
];

// every label a record has, as a list of <span>s
function featureSpans(c){
  var spans = c.rentalClubs ? [rentalTagHtml()] : [];
  FEATURES.forEach(function(f){
    if(c[f.key]) spans.push('<span class="rental-tag">' + f.icon + f.label + '</span>');
  });
  return spans;
}

function featureTagsHtml(c){
  var spans = featureSpans(c);
  return spans.length ? '<div class="feature-tags">' + spans.join('') + '</div>' : '';
}

// in the directory tables the labels run on one line under the course name
function nameCellHtml(c, content){
  var count = featureSpans(c).length;
  var cls = count ? ' class="has-features' + (count > 2 ? ' has-many-features' : '') + '"' : '';
  return '<td' + cls + '>' + content + '</td>';
}

// Adds a "Rental clubs only" checkbox above a directory table. Pages whose
// list has no facility marked yet don't get one.
function addRentalFilter(items, tbody, onChange){
  if(!items.some(function(item){ return item.rentalClubs; })) return null;
  var table = tbody.closest('.table-scroll') || tbody.closest('table');
  var label = document.createElement('label');
  label.className = 'rental-filter';
  label.innerHTML = '<input type="checkbox">' + RENTAL_ICON + '<span>Rental clubs only</span>' +
    '<span class="rental-hint" hidden>Shows the courses confirmed so far. Others may rent clubs too.</span>';
  table.parentNode.insertBefore(label, table);
  var box = label.querySelector('input');
  box.addEventListener('change', function(){
    label.querySelector('.rental-hint').hidden = !box.checked;
    onChange();
  });
  return box;
}

function renderCourseRow(c){
  var style = TYPE_STYLE[c.type] || {cls:'semi', label:c.type};
  var note = c.notes ? '<div class="course-note">' + escapeHtml(c.notes) + '</div>' : '';
  var holes = (c.holes === null || c.holes === undefined)
    ? '<span class="holes-unknown" title="Hole count not confirmed">—</span>'
    : c.holes;
  var nameHtml = c.slug
    ? '<a class="course-name course-link" href="courses/' + escapeHtml(c.slug) + '.html">' + escapeHtml(c.name) + '</a>'
    : '<div class="course-name">' + escapeHtml(c.name) + '</div>';
  var favBtn = rowFavoriteHtml(c, 'Golf Courses', c.slug ? 'courses/' + c.slug + '.html' : '');
  return (
    nameCellHtml(c, '<div class="course-name-row">' + favBtn + nameHtml + '</div>' + featureTagsHtml(c) + note) +
    '<td class="town">' + escapeHtml(c.town) + '</td>' +
    '<td class="holes tabular">' + holes + '</td>' +
    '<td><span class="badge ' + style.cls + '">' + escapeHtml(style.label) + '</span></td>'
  );
}

function renderMACourseRow(c){
  var style = TYPE_STYLE[c.type] || {cls:'semi', label:c.type};
  var note = c.notes ? '<div class="course-note">' + escapeHtml(c.notes) + '</div>' : '';
  var holes = (c.holes === null || c.holes === undefined)
    ? '<span class="holes-unknown" title="Hole count not confirmed">—</span>'
    : c.holes;
  var nameHtml = c.slug
    ? '<a class="course-name course-link" href="courses/' + escapeHtml(c.slug) + '.html">' + escapeHtml(c.name) + '</a>'
    : '<div class="course-name">' + escapeHtml(c.name) + '</div>';
  var exploreBtn = (c.showActions && c.slug)
    ? '<a class="btn-mini" href="courses/' + escapeHtml(c.slug) + '.html">Explore Course</a>'
    : '';
  var bookBtn = (c.showActions && c.bookingUrl)
    ? '<a class="btn-mini btn-mini-accent" href="' + escapeHtml(c.bookingUrl) + '" target="_blank" rel="noopener">Book Tee Time</a>'
    : '';
  var favBtn = rowFavoriteHtml(c, 'Golf Courses', c.slug ? 'courses/' + c.slug + '.html' : '');
  return (
    nameCellHtml(c, '<div class="course-name-row">' + favBtn + nameHtml + '</div>' + featureTagsHtml(c) + note) +
    '<td class="action-cell">' + exploreBtn + '</td>' +
    '<td class="town">' + escapeHtml(c.town) + '</td>' +
    '<td class="holes tabular">' + holes + '</td>' +
    '<td><span class="badge ' + style.cls + '">' + escapeHtml(style.label) + '</span></td>' +
    '<td class="action-cell">' + bookBtn + '</td>'
  );
}

loadDirectory({
  url: 'data/ma-courses.json',
  selectId: 'regionSelect',
  tbodyId: 'maTableBody',
  countId: 'maCount',
  groupKey: 'region',
  groupLabel: 'Regions',
  itemLabel: 'Courses',
  renderRow: renderMACourseRow
});

// Connecticut directory: loaded from data/ct-courses.json (imported from
// CT_GolfCourses.xlsx).
loadDirectory({
  url: 'data/ct-courses.json',
  selectId: 'ctRegionSelect',
  tbodyId: 'ctTableBody',
  countId: 'ctCount',
  groupKey: 'region',
  groupLabel: 'Regions',
  itemLabel: 'Courses',
  renderRow: renderMACourseRow
});

// New Hampshire directory: loaded from data/nh-courses.json (imported from
// NH_Golf_Courses.xlsx).
loadDirectory({
  url: 'data/nh-courses.json',
  selectId: 'nhRegionSelect',
  tbodyId: 'nhTableBody',
  countId: 'nhCount',
  groupKey: 'region',
  groupLabel: 'Regions',
  itemLabel: 'Courses',
  renderRow: renderCourseRow
});

// Vermont directory: loaded from data/vt-courses.json (imported from
// VT_Golf_Courses.xlsx).
loadDirectory({
  url: 'data/vt-courses.json',
  selectId: 'vtRegionSelect',
  tbodyId: 'vtTableBody',
  countId: 'vtCount',
  groupKey: 'region',
  groupLabel: 'Regions',
  itemLabel: 'Courses',
  renderRow: renderCourseRow
});

// Rhode Island directory: loaded from data/ri-courses.json (imported from
// RI_Golf_Courses.xlsx).
loadDirectory({
  url: 'data/ri-courses.json',
  selectId: 'riRegionSelect',
  tbodyId: 'riTableBody',
  countId: 'riCount',
  groupKey: 'region',
  groupLabel: 'Regions',
  itemLabel: 'Courses',
  renderRow: renderCourseRow
});

// Maine directory: loaded from data/me-courses.json (imported from
// ME_Golf_Courses.xlsx).
loadDirectory({
  url: 'data/me-courses.json',
  selectId: 'meRegionSelect',
  tbodyId: 'meTableBody',
  countId: 'meCount',
  groupKey: 'region',
  groupLabel: 'Regions',
  itemLabel: 'Courses',
  renderRow: renderCourseRow
});

// Simple (non-grouped) list loader for county/region-split course tables:
// fetches a JSON file and renders straight into a table, with a plain count
// readout and no dropdown filter. Pages only need to include the tbody they
// actually use — a missing tbody is skipped.
function loadSimpleList(opts){
  var tbody = document.getElementById(opts.tbodyId);
  if(!tbody) return;
  fetch(opts.url, {cache:'no-store'})
    .then(function(res){ return res.json(); })
    .then(function(items){
      var currentItems = items;
      var countEl = document.getElementById(opts.countId);
      var rentalBox = addRentalFilter(items, tbody, function(){ renderRows(); });

      function renderRows(){
        var rows = rentalBox && rentalBox.checked
          ? currentItems.filter(function(item){ return item.rentalClubs; })
          : currentItems;
        tbody.innerHTML = rows.map(function(item){
          return '<tr>' + opts.renderRow(item) + '</tr>';
        }).join('');
        if(countEl) countEl.textContent = rows.length;
      }

      renderRows();

      attachTableSort(tbody.closest('table'),
        function(){ return currentItems; },
        function(sorted){ currentItems = sorted; },
        renderRows);
    })
    .catch(function(err){
      console.error('Could not load ' + opts.url, err);
    });
}

function renderIndoorRow(f){
  var nameHtml = f.slug
    ? '<a class="course-name course-link" href="indoor-facilities/' + escapeHtml(f.slug) + '.html">' + escapeHtml(f.facility) + '</a>'
    : '<div class="course-name">' + escapeHtml(f.facility) + '</div>';
  var access247Icon = f.access247
    ? '<span class="access-247" title="24/7 access"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3.5 2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>24/7</span>'
    : '';
  var techBadge = f.tech
    ? '<span class="tech-badge" title="' + escapeHtml(f.tech) + ' launch monitors"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' + escapeHtml(f.tech) + '</span>'
    : '';
  var exploreBtn = f.slug
    ? '<a class="btn-mini btn-mini-accent" href="indoor-facilities/' + escapeHtml(f.slug) + '.html">Explore Facility</a>'
    : '';
  var favBtn = rowFavoriteHtml(f, 'Indoor Golf Facilities', f.slug ? 'indoor-facilities/' + f.slug + '.html' : '');
  return (
    '<td><div class="course-name-row">' + favBtn + nameHtml + '</div>' +
      '<div class="facility-badges">' + access247Icon + techBadge + '</div></td>' +
    '<td class="town">' + escapeHtml(f.town) + '</td>' +
    '<td class="address">' + escapeHtml(f.address) + '</td>' +
    '<td class="action-cell">' + exploreBtn + '</td>'
  );
}

// Indoor golf directories: loaded from data/<state>-indoor.json (split from
// the original Indoor_Golf.xlsx import, one file per state).
loadSimpleList({
  url: 'data/ma-indoor.json',
  tbodyId: 'maIndoorTableBody',
  countId: 'maIndoorCount',
  renderRow: renderIndoorRow
});

loadSimpleList({
  url: 'data/ct-indoor.json',
  tbodyId: 'ctIndoorTableBody',
  countId: 'ctIndoorCount',
  renderRow: renderIndoorRow
});

loadSimpleList({
  url: 'data/nh-indoor.json',
  tbodyId: 'nhIndoorTableBody',
  countId: 'nhIndoorCount',
  renderRow: renderIndoorRow
});

loadSimpleList({
  url: 'data/vt-indoor.json',
  tbodyId: 'vtIndoorTableBody',
  countId: 'vtIndoorCount',
  renderRow: renderIndoorRow
});

loadSimpleList({
  url: 'data/ri-indoor.json',
  tbodyId: 'riIndoorTableBody',
  countId: 'riIndoorCount',
  renderRow: renderIndoorRow
});

loadSimpleList({
  url: 'data/me-indoor.json',
  tbodyId: 'meIndoorTableBody',
  countId: 'meIndoorCount',
  renderRow: renderIndoorRow
});

// Par 3 course directories: loaded from data/<state>-par3.json (imported
// from Par3_golf_courses.xlsx).
function renderPar3Row(c){
  var holes = (c.holes === null || c.holes === undefined)
    ? '<span class="holes-unknown" title="Hole count not confirmed">—</span>'
    : c.holes;
  return (
    '<td><div class="course-name-row">' + rowFavoriteHtml(c, 'Golf Courses') +
      '<div class="course-name">' + escapeHtml(c.name) + '</div></div></td>' +
    '<td class="town">' + escapeHtml(c.town) + '</td>' +
    '<td class="holes tabular">' + holes + '</td>'
  );
}

loadDirectory({
  url: 'data/ma-par3.json',
  selectId: 'maPar3RegionSelect',
  tbodyId: 'maPar3TableBody',
  countId: 'maPar3Count',
  groupKey: 'region',
  groupLabel: 'Regions',
  itemLabel: 'Courses',
  renderRow: renderPar3Row
});

loadDirectory({
  url: 'data/ct-par3.json',
  selectId: 'ctPar3RegionSelect',
  tbodyId: 'ctPar3TableBody',
  countId: 'ctPar3Count',
  groupKey: 'region',
  groupLabel: 'Regions',
  itemLabel: 'Courses',
  renderRow: renderPar3Row
});

loadDirectory({
  url: 'data/nh-par3.json',
  selectId: 'nhPar3RegionSelect',
  tbodyId: 'nhPar3TableBody',
  countId: 'nhPar3Count',
  groupKey: 'region',
  groupLabel: 'Regions',
  itemLabel: 'Courses',
  renderRow: renderPar3Row
});

loadDirectory({
  url: 'data/vt-par3.json',
  selectId: 'vtPar3RegionSelect',
  tbodyId: 'vtPar3TableBody',
  countId: 'vtPar3Count',
  groupKey: 'region',
  groupLabel: 'Regions',
  itemLabel: 'Courses',
  renderRow: renderPar3Row
});

loadDirectory({
  url: 'data/ri-par3.json',
  selectId: 'riPar3RegionSelect',
  tbodyId: 'riPar3TableBody',
  countId: 'riPar3Count',
  groupKey: 'region',
  groupLabel: 'Regions',
  itemLabel: 'Courses',
  renderRow: renderPar3Row
});

loadDirectory({
  url: 'data/me-par3.json',
  selectId: 'mePar3RegionSelect',
  tbodyId: 'mePar3TableBody',
  countId: 'mePar3Count',
  groupKey: 'region',
  groupLabel: 'Regions',
  itemLabel: 'Courses',
  renderRow: renderPar3Row
});

// Massachusetts by-region directories: loaded from data/ma-<region>.json
// (split from data/ma-courses.json), one page per region, linked from the
// region card grid on massachusetts.html. Reuses renderMACourseRow so the
// Explore Course / Book Tee Time buttons still show up where showActions
// is set (e.g. Wachusett, Red Tail).
loadSimpleList({
  url: 'data/ma-greater-boston.json',
  tbodyId: 'maGreaterBostonTableBody',
  countId: 'maGreaterBostonCount',
  renderRow: renderMACourseRow
});

loadSimpleList({
  url: 'data/ma-north-shore.json',
  tbodyId: 'maNorthShoreTableBody',
  countId: 'maNorthShoreCount',
  renderRow: renderMACourseRow
});

loadSimpleList({
  url: 'data/ma-central-worcester.json',
  tbodyId: 'maCentralWorcesterTableBody',
  countId: 'maCentralWorcesterCount',
  renderRow: renderMACourseRow
});

loadSimpleList({
  url: 'data/ma-pioneer-valley.json',
  tbodyId: 'maPioneerValleyTableBody',
  countId: 'maPioneerValleyCount',
  renderRow: renderMACourseRow
});

loadSimpleList({
  url: 'data/ma-berkshires.json',
  tbodyId: 'maBerkshiresTableBody',
  countId: 'maBerkshiresCount',
  renderRow: renderMACourseRow
});

loadSimpleList({
  url: 'data/ma-south-shore.json',
  tbodyId: 'maSouthShoreTableBody',
  countId: 'maSouthShoreCount',
  renderRow: renderMACourseRow
});

loadSimpleList({
  url: 'data/ma-bristol-county.json',
  tbodyId: 'maBristolCountyTableBody',
  countId: 'maBristolCountyCount',
  renderRow: renderMACourseRow
});

loadSimpleList({
  url: 'data/ma-cape-cod.json',
  tbodyId: 'maCapeCodTableBody',
  countId: 'maCapeCodCount',
  renderRow: renderMACourseRow
});

// Connecticut by-region directories: loaded from data/ct-<county>.json
// (split from data/ct-courses.json), one page per county, linked from the
// region card grid on connecticut.html. Reuses renderCourseRow since CT
// records have no slug/showActions fields.
loadSimpleList({
  url: 'data/ct-fairfield-county.json',
  tbodyId: 'ctFairfieldCountyTableBody',
  countId: 'ctFairfieldCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/ct-hartford-county.json',
  tbodyId: 'ctHartfordCountyTableBody',
  countId: 'ctHartfordCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/ct-litchfield-county.json',
  tbodyId: 'ctLitchfieldCountyTableBody',
  countId: 'ctLitchfieldCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/ct-middlesex-county.json',
  tbodyId: 'ctMiddlesexCountyTableBody',
  countId: 'ctMiddlesexCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/ct-new-haven-county.json',
  tbodyId: 'ctNewHavenCountyTableBody',
  countId: 'ctNewHavenCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/ct-new-london-county.json',
  tbodyId: 'ctNewLondonCountyTableBody',
  countId: 'ctNewLondonCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/ct-tolland-county.json',
  tbodyId: 'ctTollandCountyTableBody',
  countId: 'ctTollandCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/ct-windham-county.json',
  tbodyId: 'ctWindhamCountyTableBody',
  countId: 'ctWindhamCountyCount',
  renderRow: renderMACourseRow
});

// Maine by-region directories: loaded from data/me-<region>.json (split
// from data/me-courses.json), one page per region, linked from the region
// card grid on maine.html. Reuses renderCourseRow since ME records have no
// slug/showActions fields.
loadSimpleList({
  url: 'data/me-greater-portland-casco-bay.json',
  tbodyId: 'meGreaterPortlandCascoBayTableBody',
  countId: 'meGreaterPortlandCascoBayCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/me-beaches.json',
  tbodyId: 'meBeachesTableBody',
  countId: 'meBeachesCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/me-mid-coast-islands.json',
  tbodyId: 'meMidCoastIslandsTableBody',
  countId: 'meMidCoastIslandsCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/me-kennebec-valley.json',
  tbodyId: 'meKennebecValleyTableBody',
  countId: 'meKennebecValleyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/me-highlands.json',
  tbodyId: 'meHighlandsTableBody',
  countId: 'meHighlandsCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/me-downeast-acadia.json',
  tbodyId: 'meDowneastAcadiaTableBody',
  countId: 'meDowneastAcadiaCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/me-lakes-mountains.json',
  tbodyId: 'meLakesMountainsTableBody',
  countId: 'meLakesMountainsCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/me-aroostook-county.json',
  tbodyId: 'meAroostookCountyTableBody',
  countId: 'meAroostookCountyCount',
  renderRow: renderCourseRow
});

// New Hampshire by-region directories: loaded from data/nh-<county>.json
// (split from data/nh-courses.json), one page per county, linked from the
// region card grid on new-hampshire.html. Reuses renderCourseRow since NH
// records have no slug/showActions fields.
loadSimpleList({
  url: 'data/nh-belknap-county.json',
  tbodyId: 'nhBelknapCountyTableBody',
  countId: 'nhBelknapCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/nh-carroll-county.json',
  tbodyId: 'nhCarrollCountyTableBody',
  countId: 'nhCarrollCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/nh-cheshire-county.json',
  tbodyId: 'nhCheshireCountyTableBody',
  countId: 'nhCheshireCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/nh-coos-county.json',
  tbodyId: 'nhCoosCountyTableBody',
  countId: 'nhCoosCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/nh-grafton-county.json',
  tbodyId: 'nhGraftonCountyTableBody',
  countId: 'nhGraftonCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/nh-hillsborough-county.json',
  tbodyId: 'nhHillsboroughCountyTableBody',
  countId: 'nhHillsboroughCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/nh-merrimack-county.json',
  tbodyId: 'nhMerrimackCountyTableBody',
  countId: 'nhMerrimackCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/nh-rockingham-county.json',
  tbodyId: 'nhRockinghamCountyTableBody',
  countId: 'nhRockinghamCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/nh-strafford-county.json',
  tbodyId: 'nhStraffordCountyTableBody',
  countId: 'nhStraffordCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/nh-sullivan-county.json',
  tbodyId: 'nhSullivanCountyTableBody',
  countId: 'nhSullivanCountyCount',
  renderRow: renderCourseRow
});

// Vermont by-region directories: loaded from data/vt-<county>.json (split
// from data/vt-courses.json), one page per county, linked from the region
// card grid on vermont.html. Reuses renderCourseRow since VT records have
// no slug/showActions fields.
loadSimpleList({
  url: 'data/vt-addison-county.json',
  tbodyId: 'vtAddisonCountyTableBody',
  countId: 'vtAddisonCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/vt-bennington-county.json',
  tbodyId: 'vtBenningtonCountyTableBody',
  countId: 'vtBenningtonCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/vt-caledonia-county.json',
  tbodyId: 'vtCaledoniaCountyTableBody',
  countId: 'vtCaledoniaCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/vt-chittenden-county.json',
  tbodyId: 'vtChittendenCountyTableBody',
  countId: 'vtChittendenCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/vt-franklin-county.json',
  tbodyId: 'vtFranklinCountyTableBody',
  countId: 'vtFranklinCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/vt-grand-isle-county.json',
  tbodyId: 'vtGrandIsleCountyTableBody',
  countId: 'vtGrandIsleCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/vt-lamoille-county.json',
  tbodyId: 'vtLamoilleCountyTableBody',
  countId: 'vtLamoilleCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/vt-orange-county.json',
  tbodyId: 'vtOrangeCountyTableBody',
  countId: 'vtOrangeCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/vt-orleans-county.json',
  tbodyId: 'vtOrleansCountyTableBody',
  countId: 'vtOrleansCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/vt-rutland-county.json',
  tbodyId: 'vtRutlandCountyTableBody',
  countId: 'vtRutlandCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/vt-washington-county.json',
  tbodyId: 'vtWashingtonCountyTableBody',
  countId: 'vtWashingtonCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/vt-windham-county.json',
  tbodyId: 'vtWindhamCountyTableBody',
  countId: 'vtWindhamCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/vt-windsor-county.json',
  tbodyId: 'vtWindsorCountyTableBody',
  countId: 'vtWindsorCountyCount',
  renderRow: renderCourseRow
});

// Rhode Island by-region directories: loaded from data/ri-<county>.json
// (split from data/ri-courses.json), one page per county, linked from the
// region card grid on rhode-island.html. Reuses renderCourseRow since RI
// records have no slug/showActions fields.
loadSimpleList({
  url: 'data/ri-kent-county.json',
  tbodyId: 'riKentCountyTableBody',
  countId: 'riKentCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/ri-newport-county.json',
  tbodyId: 'riNewportCountyTableBody',
  countId: 'riNewportCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/ri-providence-county.json',
  tbodyId: 'riProvidenceCountyTableBody',
  countId: 'riProvidenceCountyCount',
  renderRow: renderCourseRow
});

loadSimpleList({
  url: 'data/ri-washington-county.json',
  tbodyId: 'riWashingtonCountyTableBody',
  countId: 'riWashingtonCountyCount',
  renderRow: renderCourseRow
});

// Event submission form (submit-event.html): posts to submit-event.php via
// fetch instead of a real page load, since the form has no server to submit
// to otherwise. Shows inline success/error feedback and leaves the page in
// place either way.
(function(){
  var form = document.getElementById('submit-event-form');
  if(!form) return;
  var statusEl = document.getElementById('eventFormStatus');
  var submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', function(e){
    e.preventDefault();
    statusEl.hidden = true;
    submitBtn.disabled = true;

    fetch('submit-event.php', {method: 'POST', body: new FormData(form)})
      .then(function(res){
        return res.json().then(function(data){ return {ok: res.ok, data: data}; });
      })
      .then(function(result){
        if(result.ok && result.data.success){
          form.reset();
          statusEl.className = 'form-status form-status-success';
          statusEl.textContent = 'Thanks! Your event has been submitted and is pending review.';
        } else {
          var errors = (result.data && result.data.errors) || ['Something went wrong. Please check the form and try again.'];
          statusEl.className = 'form-status form-status-error';
          statusEl.innerHTML = errors.map(escapeHtml).join('<br>');
        }
        statusEl.hidden = false;
      })
      .catch(function(){
        statusEl.className = 'form-status form-status-error';
        statusEl.textContent = 'Could not reach the server. Please try again later.';
        statusEl.hidden = false;
      })
      .finally(function(){
        submitBtn.disabled = false;
      });
  });
})();

// Upcoming Events (events.html): fetches approved events from events.php,
// renders them as line rows (scales better than cards once the list gets
// long), and refetches with a ?category= filter when a tab is clicked.
(function(){
  var grid = document.getElementById('eventsGrid');
  if(!grid) return;
  var tabs = document.querySelectorAll('.category-tab');
  var countEl = document.getElementById('eventsCount');
  var sortStateBtn = document.getElementById('sortStateBtn');
  var sortMonthBtn = document.getElementById('sortMonthBtn');
  var currentItems = [];
  var groupBy = null; // null, 'state', or 'month'
  var sortDir = null; // null = default (date order from the server), 'asc', 'desc'

  function formatDate(dateStr){
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'});
  }

  function formatTime(timeStr){
    if(!timeStr) return '';
    var parts = timeStr.split(':');
    var hour = parseInt(parts[0], 10);
    var suffix = hour >= 12 ? 'PM' : 'AM';
    var hour12 = hour % 12 || 12;
    return hour12 + ':' + parts[1] + ' ' + suffix;
  }

  var STATE_ABBR = {
    'Massachusetts': 'MA', 'New Hampshire': 'NH', 'Maine': 'ME',
    'Connecticut': 'CT', 'Vermont': 'VT', 'Rhode Island': 'RI'
  };

  function placeholderCard(message){
    return '<div class="event-row placeholder"><p>' + escapeHtml(message) + '</p></div>';
  }

  function renderCard(ev){
    var registerBtn = ev.register_link
      ? '<a class="btn-mini btn-mini-accent" href="' + escapeHtml(ev.register_link) + '" target="_blank" rel="noopener">Register</a>'
      : '';
    var feeTag = ev.fee ? '<span class="tag">' + escapeHtml(ev.fee) + '</span>' : '';
    var time = formatTime(ev.event_time);
    var desc = ev.description ? '<p class="event-row-desc">' + escapeHtml(ev.description) + '</p>' : '';
    var stateAbbr = STATE_ABBR[ev.state] || ev.state || '';
    return (
      '<div class="event-row">' +
        '<div class="event-row-date">' + formatDate(ev.event_date) + (time ? '<span class="event-row-time">' + time + '</span>' : '') + '</div>' +
        '<div class="event-row-body">' +
          '<h3>' + escapeHtml(ev.title) + '</h3>' +
          '<div class="event-row-meta">' + escapeHtml(ev.facility_name) + ', ' + escapeHtml(ev.town) + (stateAbbr ? ', ' + escapeHtml(stateAbbr) : '') + '</div>' +
          desc +
        '</div>' +
        '<div class="event-row-tags"><span class="tag">' + escapeHtml(ev.category) + '</span>' + feeTag + '</div>' +
        '<div class="event-row-action">' + registerBtn + '</div>' +
      '</div>'
    );
  }

  function monthLabel(ev){
    return new Date(ev.event_date + 'T00:00:00').toLocaleDateString('en-US', {month: 'long', year: 'numeric'});
  }

  function monthKey(ev){
    var d = new Date(ev.event_date + 'T00:00:00');
    return d.getFullYear() * 12 + d.getMonth();
  }

  // Groups items into contiguous {label, items} buckets, assuming same-key
  // items are already adjacent (true once sortedItems() has sorted by the
  // matching field).
  function groupItems(items, labelFn){
    var groups = [];
    var byLabel = {};
    items.forEach(function(ev){
      var label = labelFn(ev);
      if(!byLabel[label]){
        byLabel[label] = {label: label, items: []};
        groups.push(byLabel[label]);
      }
      byLabel[label].items.push(ev);
    });
    return groups;
  }

  function renderItems(items){
    if(countEl) countEl.textContent = items.length;
    if(!items.length){
      grid.innerHTML = placeholderCard('No upcoming events in this category yet.');
      return;
    }
    if(groupBy){
      // Already sorted by the matching field, so same-group events are
      // contiguous — break them into headed groups so it's obvious at a glance.
      var labelFn = groupBy === 'state' ? function(ev){ return ev.state || 'Other'; } : monthLabel;
      grid.innerHTML = groupItems(items, labelFn).map(function(g){
        return (
          '<div class="event-group-heading">' + escapeHtml(g.label) +
            ' <span class="event-group-count">(' + g.items.length + ')</span>' +
          '</div>' + g.items.map(renderCard).join('')
        );
      }).join('');
    } else {
      grid.innerHTML = items.map(renderCard).join('');
    }
  }

  function sortedItems(){
    if(!groupBy || !sortDir) return currentItems;
    var copy = currentItems.slice();
    if(groupBy === 'state'){
      copy.sort(function(a, b){
        var cmp = (a.state || '').localeCompare(b.state || '');
        return sortDir === 'asc' ? cmp : -cmp;
      });
    } else {
      copy.sort(function(a, b){
        var cmp = monthKey(a) - monthKey(b);
        return sortDir === 'asc' ? cmp : -cmp;
      });
    }
    return copy;
  }

  function display(items){
    currentItems = items;
    renderItems(sortedItems());
  }

  function updateSortBtns(){
    if(sortStateBtn){
      var stateDir = groupBy === 'state' ? sortDir : null;
      sortStateBtn.textContent = stateDir === 'asc' ? 'Sort by State (A–Z)' : stateDir === 'desc' ? 'Sort by State (Z–A)' : 'Sort by State';
      sortStateBtn.classList.toggle('active', !!stateDir);
    }
    if(sortMonthBtn){
      var monthDir = groupBy === 'month' ? sortDir : null;
      sortMonthBtn.textContent = monthDir === 'asc' ? 'Sort by Month (Earliest First)' : monthDir === 'desc' ? 'Sort by Month (Latest First)' : 'Sort by Month';
      sortMonthBtn.classList.toggle('active', !!monthDir);
    }
  }

  function cycleSort(type){
    if(groupBy !== type){
      groupBy = type;
      sortDir = 'asc';
    } else if(sortDir === 'asc'){
      sortDir = 'desc';
    } else {
      groupBy = null;
      sortDir = null;
    }
    updateSortBtns();
    renderItems(sortedItems());
  }

  // Local/demo fallback: environments without a live PHP + MySQL backend
  // (e.g. this repo's python http.server preview) can't run events.php, so
  // fall back to the static data/events-demo.json sample data instead,
  // filtering client-side the way events.php filters server-side.
  function loadDemo(category){
    fetch('data/events-demo.json', {cache: 'no-store'})
      .then(function(res){ return res.json(); })
      .then(function(items){
        var filtered = category && category !== 'all'
          ? items.filter(function(ev){ return ev.category === category; })
          : items;
        display(filtered);
      })
      .catch(function(err){
        console.error('Could not load events', err);
        if(countEl) countEl.textContent = 0;
        grid.innerHTML = placeholderCard('Could not load events right now.');
      });
  }

  function load(category){
    var url = 'events.php' + (category && category !== 'all' ? '?category=' + encodeURIComponent(category) : '');
    grid.innerHTML = placeholderCard('Loading events…');
    fetch(url, {cache: 'no-store'})
      .then(function(res){ return res.json(); })
      .then(display)
      .catch(function(){ loadDemo(category); });
  }

  tabs.forEach(function(tab){
    tab.addEventListener('click', function(){
      tabs.forEach(function(t){ t.classList.remove('active'); });
      tab.classList.add('active');
      load(tab.getAttribute('data-category'));
    });
  });

  if(sortStateBtn) sortStateBtn.addEventListener('click', function(){ cycleSort('state'); });
  if(sortMonthBtn) sortMonthBtn.addEventListener('click', function(){ cycleSort('month'); });

  load('all');
})();

// Bottom bar: Explore, Tee Times, Favorites, More. Added to every page here;
// the stylesheet shows it on phone and tablet widths only.
(function(){
  var root = new URL('../', document.currentScript.src);
  var here = location.pathname.slice(root.pathname.length);
  var tabs = [
    {href: 'explore.html', label: 'Explore',
     match: /^(explore\.html|courses\/|indoor-facilities\/|driving-ranges\/|(massachusetts|connecticut|new-hampshire|vermont|rhode-island|maine)\.html|(ma|ct|nh|me|ri|vt)-|indoor-(?!tee)|par3-)/,
     icon: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'},
    {href: 'multi-facility-tee-times-test.html', label: 'Tee Times',
     match: /tee-times/,
     icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'},
    {href: 'favorites.html', label: 'Favorites',
     match: /^favorites\.html/,
     icon: '<path d="M12 3.5l2.6 5.4 5.9.7-4.4 4 1.2 5.9L12 16.6l-5.3 2.9 1.2-5.9-4.4-4 5.9-.7z"/>'},
    {href: 'more.html', label: 'More',
     match: /^more\.html/,
     icon: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.2"/>'}
  ];
  var bar = document.createElement('nav');
  bar.className = 'tabbar';
  bar.setAttribute('aria-label', 'App');
  bar.innerHTML = tabs.map(function(t){
    return '<a href="' + escapeHtml(new URL(t.href, root).href) + '"' + (t.match.test(here) ? ' aria-current="page"' : '') + '>' +
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + t.icon + '</svg>' +
      '<span>' + t.label + '</span></a>';
  }).join('');
  document.body.appendChild(bar);
  document.body.classList.add('has-tabbar');
})();
