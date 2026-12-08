/* Smooth movement for clicks: gliding scroll to sections, soft page-to-page fades,
   gentle button presses, and fades for form steps and FAQ answers.
   Turned off automatically for visitors who ask their phone for reduced motion. */
(function(){
var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var html = document.documentElement;

// Keep the page at a fixed size: no pinch or double-tap zoom (iPhone ignores the page setting for pinch)
['gesturestart', 'gesturechange'].forEach(function(ev){ document.addEventListener(ev, function(e){ e.preventDefault(); }, {passive:false}); });
document.addEventListener('touchmove', function(e){ if (e.touches && e.touches.length > 1) e.preventDefault(); }, {passive:false});

var css = document.createElement('style');
css.textContent = [
  '@view-transition{navigation:auto}',
  'html{touch-action:manipulation}',
  /* Header stays at the top; full-width background without widening the page */
  'html,body{overflow-x:clip}',
  'body>div>header{position:sticky !important;top:0;z-index:70;transition:padding .25s ease,transform .3s ease}',
  'body>div>header.rk-hide{transform:translateY(-100%)}',
  '.sticky-cta.show.rk-hide{transform:translateY(110%);visibility:hidden;transition:transform .3s ease,visibility 0s .3s}',
  'body>div>header::before{content:"";position:absolute;z-index:-1;top:0;bottom:0;left:50%;width:100vw;margin-left:-50vw;background:#FBF4F3;border-bottom:1px solid transparent;transition:border-color .25s ease}',
  'body>div>header.rk-scrolled{padding-top:10px !important;padding-bottom:10px !important}',
  'body>div>header.rk-scrolled::before{border-bottom-color:#EBD9D7}',
  'html{scroll-padding-top:84px}',
  /* Back to top button */
  '.to-top{position:fixed;inset-inline-end:20px;bottom:calc(20px + env(safe-area-inset-bottom));z-index:55;width:48px;height:48px;border-radius:50%;border:0;background:var(--accent);color:#FFFFFF;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;box-shadow:0 10px 26px rgba(200,16,46,.28);opacity:0;visibility:hidden;transform:translateY(12px) scale(.9);transition:opacity .25s ease,transform .25s ease,visibility 0s .25s,bottom .3s ease,background-color .2s ease,color .2s ease}',
  '.to-top.on{opacity:1;visibility:visible;transform:none;transition:opacity .25s ease,transform .25s ease,visibility 0s,bottom .3s ease,background-color .2s ease,color .2s ease}',
  '.to-top.on:active{transform:scale(.94);background:#A50D26}',
  '.to-top:focus-visible{outline:2px solid var(--accent);outline-offset:3px}',
  '@media (hover:hover){.to-top:hover{background:#A50D26}}',
  '@media (max-width:720px){.to-top{inset-inline-end:16px;width:42px;height:42px}.to-top svg{width:17px;height:17px}.to-top.lift{bottom:calc(84px + env(safe-area-inset-bottom))}}',
  /* Buttons: soft colour change and a small press */
  '.btn,.lang-btn,.menu-btn,.site-nav a,a[style*="border-radius:999px"],.sticky-cta a,.why-opt span,.choice span,.day span{transition:transform .18s ease,background-color .2s ease,border-color .2s ease,box-shadow .2s ease,color .2s ease,filter .2s ease}',
  '.btn:active,.lang-btn:active,.menu-btn:active,a[style*="border-radius:999px"]:active,.sticky-cta a:active{transform:scale(.97)}',
  '.why-opt input:active+span,.choice input:active+span,.day input:not(:disabled):active+span{transform:scale(.97)}',
  '@media (hover:hover){.btn-primary:hover,a[style*="background:var(--accent)"]:hover,.sticky-cta a:hover{background:#A50D26 !important}.btn-ghost:hover{background:#141414;color:#FFFFFF}.site-nav a:hover{color:var(--accent)}}',
  /* Menu button turns red on hover (and on tap on phones) */
  '@media (hover:hover){.menu-btn:hover{background:var(--accent);border-color:var(--accent) !important;color:#FFFFFF !important}}',
  '.menu-btn:active{background:var(--accent);border-color:var(--accent) !important;color:#FFFFFF !important}',
  /* Name in the header turns red on hover */
  'body>div>header>a:first-child{transition:color .2s ease}',
  '@media (hover:hover){body>div>header>a:first-child:hover{color:var(--accent)}}',
  'body>div>header>a:first-child:active{color:var(--accent)}',
  /* Menu links: thin red underline slides in on hover; the current page stays underlined */
  '@media (min-width:721px){.site-nav a{position:relative}.site-nav a::after{content:"";position:absolute;left:14px;right:14px;bottom:7px;height:2px;border-radius:2px;background:var(--accent);transform:scaleX(0);transform-origin:left center;transition:transform .28s ease}[dir=rtl] .site-nav a::after{transform-origin:right center}.site-nav a[aria-current]::after{transform:scaleX(1)}}',
  '@media (min-width:721px) and (hover:hover){.site-nav a:hover::after{transform:scaleX(1)}}',
  /* WhatsApp button turns a deeper red on hover (and on tap on phones) */
  '@media (hover:hover){a[href*="wa.me"]:hover{background:#A50D26 !important;filter:none}}',
  'a[href*="wa.me"]:active{background:#A50D26 !important;filter:none}',
  '.btn-primary:active,a[style*="background:var(--accent)"]:active,.sticky-cta a:active{background:#A50D26 !important}',
  /* Instagram button turns red on hover (and on tap on phones) */
  '@media (hover:hover){a[href*="instagram.com"]:hover{background:var(--accent);border-color:var(--accent) !important;color:#FFFFFF}}',
  'a[href*="instagram.com"]:active{background:var(--accent);border-color:var(--accent) !important;color:#FFFFFF}',
  /* Form steps and FAQ answers fade in */
  '.js-steps .step:not([hidden]){animation:rk-step .4s ease both}',
  '.faq[open]>:not(summary){animation:rk-step .35s ease both}',
  '.why-msg:not([hidden]){animation:rk-step .35s ease both}',
  '@keyframes rk-step{from{opacity:0;transform:translateY(8px)}}',
  '@media (prefers-reduced-motion:reduce){@view-transition{navigation:none}.js-steps .step:not([hidden]),.faq[open]>:not(summary),.why-msg:not([hidden]){animation:none}*{transition-duration:0s !important}}'
].join('\n');
document.head.appendChild(css);

/* ---- Gliding scroll ---- */
var raf = null;
function ease(t){ return t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2; }
function stop(){ if (raf) { cancelAnimationFrame(raf); raf = null; html.style.scrollBehavior = ''; } }
['wheel','touchstart','keydown'].forEach(function(ev){ addEventListener(ev, stop, {passive:true}); });
var header = null;
function headerH(){ header = header || document.querySelector('body>div>header'); return header ? header.offsetHeight : 0; }
// Going down, the header slides away, so sections can sit right at the top; going up, leave room for it.
function targetY(el){
  if (el === document.body) return 0;
  var y = el.getBoundingClientRect().top + scrollY;
  return Math.max(0, y - (y > scrollY + headerH() ? 0 : headerH()) - 8);
}
function glide(el, done){
  stop();
  var start = scrollY, dist = targetY(el) - start;
  if (reduce || Math.abs(dist) < 2) { scrollTo(0, start + dist); if (done) done(); return; }
  var dur = Math.min(1100, Math.max(450, Math.abs(dist) * .35)), t0 = null;
  html.style.scrollBehavior = 'auto';
  function step(ts){
    if (t0 === null) t0 = ts;
    var p = Math.min(1, (ts - t0) / dur);
    // Re-measure so the glide still lands correctly if images or fonts shift the page
    dist = targetY(el) - start;
    scrollTo(0, start + dist * ease(p));
    if (p < 1) raf = requestAnimationFrame(step);
    else { raf = null; html.style.scrollBehavior = ''; if (done) done(); }
  }
  raf = requestAnimationFrame(step);
}
function focusQuietly(el){
  if (el === document.body) return;
  if (!el.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) el.setAttribute('tabindex', '-1');
  try { el.focus({preventScroll:true}); } catch(e) {}
}
function find(hash){
  var id = decodeURIComponent((hash || '').slice(1));
  if (!id) return null;
  return id === 'top' ? document.body : document.getElementById(id);
}
window.rkGlide = glide;

/* Compact header with a thin line once the page is scrolled */
/* Hide the header while scrolling down, bring it back as soon as the visitor scrolls up */
var lastY = scrollY;
function onScroll(){
  var h = document.querySelector('body>div>header'); if (!h) return;
  var y = Math.max(0, scrollY), d = y - lastY;
  h.classList.toggle('rk-scrolled', y > 8);
  var menuOpen = !!h.querySelector('.site-nav.open'), focused = h.contains(document.activeElement) && document.activeElement !== document.body;
  var cta = document.querySelector('.sticky-cta');
  if (y <= h.offsetHeight || menuOpen) h.classList.remove('rk-hide');
  else if (d > 6 && !focused) h.classList.add('rk-hide');
  else if (d < -6) h.classList.remove('rk-hide');
  // The floating "Book a free consult" button follows the same rule
  if (cta) {
    var ctaFocused = cta.contains(document.activeElement);
    if (d > 6 && !ctaFocused) cta.classList.add('rk-hide');
    else if (d < -6) cta.classList.remove('rk-hide');
  }
  // Back to top: shows with the header once the visitor is a screen or more down the page
  if (toTop) {
    toTop.classList.toggle('on', y > innerHeight && !h.classList.contains('rk-hide'));
    toTop.classList.toggle('lift', !!(cta && cta.classList.contains('show') && !cta.classList.contains('rk-hide')));
  }
  if (Math.abs(d) > 6 || y <= h.offsetHeight) lastY = y;
}
var toTop = null;
function makeToTop(){
  if (toTop) return;
  var I = window.rkI18n, label = function(){ return I ? I.t('Back to top') : 'Back to top'; };
  toTop = document.createElement('button');
  toTop.type = 'button'; toTop.className = 'to-top'; toTop.setAttribute('aria-label', label());
  toTop.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/></svg>';
  toTop.addEventListener('click', function(){
    if (location.hash) history.pushState(null, '', location.pathname + location.search);
    glide(document.body, function(){ var logo = document.querySelector('body>div>header>a'); if (logo) try { logo.focus({preventScroll:true}); } catch(e) {} });
  });
  document.body.appendChild(toTop);
  if (I) I.onChange(function(){ toTop.setAttribute('aria-label', label()); });
  // Follow the floating consult button as it appears and disappears
  var c = document.querySelector('.sticky-cta');
  if (c && window.MutationObserver) new MutationObserver(onScroll).observe(c, {attributes:true, attributeFilter:['class']});
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', makeToTop); else makeToTop();
document.addEventListener('focusin', function(e){ var h = document.querySelector('body>div>header'); if (h && h.contains(e.target)) h.classList.remove('rk-hide'); });
addEventListener('scroll', onScroll, {passive:true});
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onScroll); else onScroll();

function page(p){ return p.replace(/\/index\.html$/, '/'); }
document.addEventListener('click', function(e){
  var a = e.target.closest && e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
  var url; try { url = new URL(a.href, location.href); } catch(err) { return; }
  // Header logo: on the home page it glides to the top (handled below); elsewhere it opens the home page.

  if (url.origin !== location.origin) return;
  if (page(url.pathname) === page(location.pathname)) {
    var el = find(url.hash);
    if (!el) return;
    e.preventDefault();
    if (el === document.body) { if (location.hash) history.pushState(null, '', location.pathname + location.search); }
    else if (url.hash !== location.hash) history.pushState(null, '', url.hash);
    glide(el, function(){ focusQuietly(el); });
  } else if (url.hash && !reduce) {
    // Going to a section on the other page: open that page at the top, then glide down
    try { sessionStorage.setItem('rk_glide', url.hash); } catch(err) { return; }
    e.preventDefault();
    location.href = url.pathname + url.search;
  }
});

function arrive(){
  var h = null;
  try { h = sessionStorage.getItem('rk_glide'); sessionStorage.removeItem('rk_glide'); } catch(e) {}
  if (!h) return;
  var el = find(h);
  if (!el) return;
  history.replaceState(null, '', h);
  setTimeout(function(){ glide(el, function(){ focusQuietly(el); }); }, 350);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrive); else arrive();

/* iPad/iPhone "bounce" past the end of the page shows the page background:
   while the visitor is in the lower half of the page, use the footer colour there so the bounce looks seamless */
(function(){
  var root = document.documentElement, dark = false;
  function check(){
    var foot = document.querySelector('footer'); if (!foot) return;
    var c = getComputedStyle(foot).backgroundColor;
    var want = scrollY > (root.scrollHeight - innerHeight) / 2;
    if (want !== dark || want) { dark = want; root.style.backgroundColor = want && c && c !== 'rgba(0, 0, 0, 0)' ? c : ''; }
  }
  addEventListener('scroll', check, {passive:true});
  addEventListener('resize', check);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', check); else check();
})();
})();
