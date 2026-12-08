/* Anonymous visit statistics (Umami Cloud, no cookies).
   Counts pages, sections seen and taps on key buttons. Never sends names, emails,
   phone numbers or anything typed into the form. Dashboard: cloud.umami.is */
(function(){
  var queue = [];
  // Send an event now, or as soon as the Umami script has loaded
  window.bbrTrack = function(name, data){
    try {
      if (window.umami && typeof umami.track === 'function') umami.track(name, data);
      else queue.push([name, data]);
    } catch (e) {}
  };
  function flush(){ if (!window.umami) return; while (queue.length) { var q = queue.shift(); try { umami.track(q[0], q[1]); } catch (e) {} } }
  var waits = 0, iv = setInterval(function(){ if (window.umami || ++waits > 40) { clearInterval(iv); flush(); } }, 250);

  // Original English wording of a translated element, so reports read the same in both languages
  function en(el){
    if (!el) return '';
    var out = '';
    (function walk(n){ for (var c = n.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3) out += (c.__rkEn !== undefined ? c.__rkEn : c.nodeValue); else walk(c); } })(el);
    return out.replace(/\s+/g, ' ').trim().slice(0, 80);
  }
  function where(el){
    if (el.closest('.sticky-cta')) return 'floating bar';
    if (el.closest('header')) return 'header';
    if (el.closest('footer')) return 'footer';
    var s = el.closest('section'); return (s && (s.id || s.className.split(' ')[0])) || 'page';
  }

  function ready(){
    var page = document.body.classList.contains('page-about') ? 'about' : 'home';

    // Taps on buttons and links
    document.addEventListener('click', function(e){
      var a = e.target.closest && e.target.closest('a,button'); if (!a) return;
      var href = a.getAttribute('href') || '';
      if (a.classList.contains('soc')) return bbrTrack('social', { network: /instagram/.test(href) ? 'Instagram' : /wa\.me/.test(href) ? 'WhatsApp' : /mailto/.test(href) ? 'Email' : 'LinkedIn', page: page });
      if (/^app\//.test(href)) return bbrTrack('client-login', { page: page });
      if (/#consult$/.test(href)) return bbrTrack('book-consultation-button', { where: where(a), page: page });
      if (/about\.html#approach/.test(href)) return bbrTrack('read-my-approach');
      if (a.classList && a.classList.contains('pkg-btn')) return bbrTrack('packages-scroll');
      if (a.closest('.hero')) return bbrTrack('hero-button', { button: en(a) });
      if (a.closest('.site-nav')) return bbrTrack('menu', { to: href.replace(/^index\.html/, '') || '/', page: page });
      if (a.closest('.basic,.pillar,.value')) return;
    });
    // Language and light/dark switches (read the new state after the switch)
    ['lang-btn', 'theme-btn'].forEach(function(id){
      var b = document.getElementById(id); if (!b) return;
      b.addEventListener('click', function(){ setTimeout(function(){
        if (id === 'lang-btn') bbrTrack('language', { to: document.documentElement.lang === 'ar' ? 'Arabic' : 'English' });
        else bbrTrack('theme', { to: document.documentElement.classList.contains('theme-light') ? 'light' : 'dark' });
      }, 50); });
    });
    // Goal cards
    document.addEventListener('change', function(e){
      if (e.target.name === 'why') bbrTrack('goal-card', { goal: en(e.target.closest('label').querySelector('.goal-t')) });
    });
    // FAQ questions opened
    document.addEventListener('toggle', function(e){
      var d = e.target; if (d.classList && d.classList.contains('faq') && d.open) bbrTrack('faq-open', { question: en(d.querySelector('summary')) });
    }, true);
    // About page cards tapped
    document.addEventListener('click', function(e){
      var c = e.target.closest && e.target.closest('.basic,.pillar,.value'); if (c) bbrTrack('about-card', { card: en(c.querySelector('h3')) });
    });
    // Sections seen (once each per visit)
    if ('IntersectionObserver' in window) {
      var names = { about: 'Meet your coach', why: 'Start where you are', plans: 'Train with me', how: 'How it works', faq: 'Questions', consult: 'Booking form', contact: 'Footer', approach: 'My approach' };
      var io = new IntersectionObserver(function(es){ es.forEach(function(x){ if (x.isIntersecting) { bbrTrack('section-view', { section: names[x.target.id] || x.target.id, page: page }); io.unobserve(x.target); } }); }, { threshold: 0.35 });
      Object.keys(names).forEach(function(id){ var el = document.getElementById(id); if (el) io.observe(el); });
    }
    // Booking form: first time someone starts filling it in
    var form = document.getElementById('consult-form');
    if (form) form.addEventListener('focusin', function once(){ bbrTrack('booking-step', { step: 1 }); form.removeEventListener('focusin', once); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
