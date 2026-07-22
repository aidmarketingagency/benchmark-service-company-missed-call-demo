(function(){
  // Reduced motion check
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- SMS Sequencer ----
  var delays = [320, 900, 1600, 2400, 3200, 4100];
  var ids = ['b1','typing1','b2','b3','typing2','b4'];
  var timers = [];

  function resetThread(){
    ids.forEach(function(id){ var el=document.getElementById(id); if(el){el.classList.remove('show');} });
  }

  function runThread(){
    resetThread();
    timers.forEach(clearTimeout); timers=[];
    if(reduced){ ids.forEach(function(id){ var el=document.getElementById(id); if(el) el.classList.add('show'); }); return; }
    ids.forEach(function(id,i){
      timers.push(setTimeout(function(){
        var el=document.getElementById(id); if(el) el.classList.add('show');
        // hide typing dots after AI bubble appears
        if(id==='b2') { var t=document.getElementById('typing1'); if(t) t.classList.remove('show'); }
        if(id==='b4') { var t=document.getElementById('typing2'); if(t) t.classList.remove('show'); }
      }, delays[i]));
    });
  }

  // IntersectionObserver for demo panel (re-arms on scroll re-entry)
  var panel = document.getElementById('demoPanel');
  var hasRun = false;
  if(panel && 'IntersectionObserver' in window){
    var obs = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          panel.classList.add('visible');
          runThread();
        } else {
          // re-arm: reset so it replays on scroll re-entry
          hasRun = false;
          resetThread();
        }
      });
    }, {threshold:0.18});
    obs.observe(panel);
  } else {
    if(panel) panel.classList.add('visible');
    runThread();
  }

  // Replay button
  var replayBtn = document.getElementById('replayBtn');
  if(replayBtn){
    replayBtn.addEventListener('click', function(){
      replayBtn.classList.add('spin');
      setTimeout(function(){ replayBtn.classList.remove('spin'); }, 520);
      runThread();
    });
  }

  // ---- $450 counter ----
  var statEl = document.getElementById('statNum');
  var counterTimer = null;
  function runCounter(){
    if(!statEl) return;
    if(reduced){ statEl.textContent='$450'; return; }
    var start = null; var duration = 1600; var target = 450;
    if(counterTimer) cancelAnimationFrame(counterTimer);
    statEl.textContent = '$0';
    function step(ts){
      if(!start) start=ts;
      var progress = Math.min((ts-start)/duration, 1);
      // ease-out cubic
      var eased = 1-Math.pow(1-progress,3);
      statEl.textContent = '$' + Math.floor(eased*target);
      if(progress < 1) counterTimer = requestAnimationFrame(step);
      else statEl.textContent = '$450';
    }
    counterTimer = requestAnimationFrame(step);
  }

  var mathSection = document.getElementById('mathSection');
  if(mathSection && 'IntersectionObserver' in window){
    var mathObs = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){ mathSection.classList.add('visible'); runCounter(); }
      });
    }, {threshold:0.22});
    mathObs.observe(mathSection);
  } else {
    if(mathSection) mathSection.classList.add('visible');
    runCounter();
  }

  // Stat replay button
  var statReplay = document.getElementById('statReplayBtn');
  if(statReplay){
    statReplay.addEventListener('click', function(){
      statReplay.classList.add('spin');
      setTimeout(function(){ statReplay.classList.remove('spin'); },520);
      runCounter();
    });
  }

  // ---- Reveal on scroll for other sections ----
  var reveals = document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window){
    var revObs = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting) entry.target.classList.add('visible');
      });
    }, {threshold:0.1});
    reveals.forEach(function(el){
      // demoPanel and mathSection handled separately above
      if(el.id !== 'demoPanel' && el.id !== 'mathSection') revObs.observe(el);
    });
  } else {
    reveals.forEach(function(el){ el.classList.add('visible'); });
  }

  // ---- Mobile sticky CTA: hide when real CTA is in view ----
  var stickyCta = document.getElementById('stickyCta');
  var ctaSection = document.getElementById('ctaSection');
  if(stickyCta && ctaSection && 'IntersectionObserver' in window){
    var stickyObs = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting) stickyCta.classList.add('hide');
        else stickyCta.classList.remove('hide');
      });
    }, {threshold:0.1});
    stickyObs.observe(ctaSection);
  } else if(stickyCta){
    // small screens without IO: show it
    if(window.innerWidth <= 820) stickyCta.classList.remove('hide');
  }

})();
// ── 7/16 sequencer contract override (patched 2026-07-21) ──
// play at ~15% visible; re-arm ONLY after full viewport exit; replay hard-resets.
;(function(){
  // Locate the SMS thread element (try common IDs in priority order)
  var threadIds = ['thread','thread-mobile','thread-desktop','sms-thread','sms-thread-desktop','demo-thread'];
  var threadEl = null;
  for (var _i = 0; _i < threadIds.length; _i++){
    threadEl = document.getElementById(threadIds[_i]);
    if (threadEl) break;
  }
  if (!threadEl) return; // no thread found — bail

  // Locate replay buttons (use the FIRST one if multiple)
  var replayBtns = Array.prototype.slice.call(document.querySelectorAll('[id*="replay"],[data-replay]'));

  function hardReset(){
    // Simulate a replay button click to let the existing implementation reset+play.
    // If no replay button exists, try firing a custom event the sequencer may listen for.
    if (replayBtns.length > 0){ replayBtns[0].click(); }
  }

  var _armed = true;
  function _autoplay(){
    if (!_armed) return;
    _armed = false;
    hardReset();
  }

  // playIO: fires when >= 15% of the thread is visible
  var playIO = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (e.isIntersecting && e.intersectionRatio >= 0.15){ _autoplay(); }
    });
  }, { threshold: 0.18 });
  playIO.observe(threadEl);

  // rearmIO: fires when thread fully exits the viewport (threshold:0 + !isIntersecting)
  var rearmIO = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (!e.isIntersecting){ _armed = true; }
    });
  }, { threshold: 0 });
  rearmIO.observe(threadEl);

  // Check already-visible case at init time
  var _rect = threadEl.getBoundingClientRect();
  var _vh = window.innerHeight || document.documentElement.clientHeight;
  var _vis = Math.min(_rect.bottom, _vh) - Math.max(_rect.top, 0);
  if (_rect.height > 0 && _vis / _rect.height >= 0.15){ _autoplay(); }
})();
