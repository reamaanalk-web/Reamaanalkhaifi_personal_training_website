/* Light / dark mode switch for every page. Dark is the default; each visitor's choice is remembered.
   The light styles live in theme-light.css and apply when <html> has the class "theme-light". */
(function(){
  var KEY='rk_theme', root=document.documentElement;
  function load(){ try{ return localStorage.getItem(KEY); }catch(e){ return null; } }
  function save(v){ try{ localStorage.setItem(KEY,v); }catch(e){} }
  var theme=load()==='light'?'light':'dark';
  function apply(){
    root.classList.toggle('theme-light',theme==='light');
    var m=document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute('content',theme==='light'?'#FBF4F3':'#0E0809');
    var b=document.getElementById('theme-btn'); if(!b) return;
    var I=window.rkI18n, label=theme==='light'?'Switch to dark mode':'Switch to light mode';
    b.setAttribute('aria-label',I?I.t(label):label); b.setAttribute('aria-pressed',theme==='light'?'true':'false');
  }
  apply(); // before the page paints, so there is no flash of the other theme
  function toggle(){
    theme=theme==='light'?'dark':'light'; save(theme);
    var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(document.startViewTransition&&!reduce) document.startViewTransition(apply); else apply();
  }
  function ready(){
    var b=document.getElementById('theme-btn'); if(!b) return;
    b.addEventListener('click',toggle); apply();
    if(window.rkI18n) rkI18n.onChange(apply);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',ready); else ready();
})();
