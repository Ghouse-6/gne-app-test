// Every facility in one list, read from the same data files the directory pages
// use. Nothing is copied: this only combines them.
//
//   GNEFacilities.load() -> Promise of {list: [...], byId: {...}}
var GNEFacilities = (function(){
  // resolved from this script's own address, so it works from any folder
  var ROOT = new URL('../', document.currentScript.src).href;
  var STATES = [
    {code: 'MA', file: 'ma', page: 'massachusetts'},
    {code: 'CT', file: 'ct', page: 'connecticut'},
    {code: 'NH', file: 'nh', page: 'new-hampshire'},
    {code: 'ME', file: 'me', page: 'maine'},
    {code: 'RI', file: 'ri', page: 'rhode-island'},
    {code: 'VT', file: 'vt', page: 'vermont'}
  ];
  var TYPE_NAMES = {course: 'Golf Courses', range: 'Driving Ranges', indoor: 'Indoor Golf Facilities'};
  var request = null;

  // one dropped request out of many should not lose the whole list, so a
  // failed file is asked for again, twice, after a short pause
  function getJson(file, tries){
    tries = tries || 1;
    return fetch(ROOT + 'data/' + file, {cache: 'no-store'}).then(function(res){
      if(!res.ok) throw new Error(file + ': HTTP ' + res.status);
      return res.json();
    }).catch(function(err){
      if(tries >= 3) throw err;
      return new Promise(function(resolve){ setTimeout(resolve, 300 * tries); })
        .then(function(){ return getJson(file, tries + 1); });
    });
  }

  function entry(kind, state, r, listPage, folder){
    return {
      id: r.id,
      kind: kind,
      state: state,
      name: r.name || r.facility,
      town: r.town || '',
      region: kind === 'course' ? (r.region || '') : '',
      type: r.type || '',
      holes: r.holes,
      par3: false,
      member: !!r.member,
      rentalClubs: !!r.rentalClubs,
      carts: !!r.carts,
      drivingRange: !!r.drivingRange,
      practiceGreen: !!r.practiceGreen,
      address: r.address || '',
      website: r.website || '',
      bookingUrl: r.bookingUrl || '',
      page: r.slug ? folder + '/' + r.slug + '.html' : '',
      listPage: listPage
    };
  }

  function build(){
    var jobs = [];
    STATES.forEach(function(s){
      jobs.push(getJson(s.file + '-courses.json'), getJson(s.file + '-par3.json'), getJson(s.file + '-indoor.json'));
    });
    jobs.push(getJson('driving-ranges.json'));

    return Promise.all(jobs).then(function(files){
      var list = [], byId = {};
      function add(item){
        if(!byId[item.id]){ byId[item.id] = item; list.push(item); }
        return byId[item.id];
      }
      STATES.forEach(function(s, i){
        files[i * 3].forEach(function(r){
          add(entry('course', s.code, r, s.page + '.html', 'courses'));
        });
        // a par 3 course that is also in the course list shares its id
        files[i * 3 + 1].forEach(function(r){
          add(entry('course', s.code, r, 'par3-' + s.page + '.html', 'courses')).par3 = true;
        });
        files[i * 3 + 2].forEach(function(r){
          add(entry('indoor', s.code, r, 'indoor-' + s.page + '.html', 'indoor-facilities'));
        });
      });
      files[files.length - 1].forEach(function(r){
        add(entry('range', r.state, r, 'featured-ranges.html', 'driving-ranges'));
      });
      return {list: list, byId: byId};
    });
  }

  function load(){
    if(!request){
      request = build();
      request.catch(function(){ request = null; });
    }
    return request;
  }

  return {load: load, typeNames: TYPE_NAMES};
})();
