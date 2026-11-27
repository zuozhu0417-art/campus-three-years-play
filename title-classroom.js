/* The title loops independently of the voiced opening and the in-game scene video. */
(() => {
  'use strict';
  const title=document.getElementById('title-screen');
  const game=document.getElementById('game');
  const landscapeGate=document.getElementById('landscape-gate');
  const video=document.getElementById('title-classroom-video');
  const toggle=document.getElementById('title-film-toggle');
  const frame=video.parentElement;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let choice=null;
  let failed=false;
  let pageActive=true;

  function updateToggle() {
    toggle.hidden=failed;
    const text=video.paused?'播放背景':'暂停背景';
    if(toggle.textContent!==text)toggle.textContent=text;
  }

  function shouldPlay() {
    const auto=!reduce.matches&&window.CampusExperience.motionEnabled;
    return pageActive&&!failed&&!title.hidden&&!title.inert&&!game.inert&&!landscapeGate?.open&&!document.hidden&&(choice??auto);
  }

  function refresh() {
    if(!shouldPlay()){
      video.pause();
      updateToggle();
      return;
    }
    if(!video.hasAttribute('src'))video.src=video.dataset.src;
    if(video.paused)video.play().catch(updateToggle);
  }

  video.addEventListener('playing',()=>{
    if(!shouldPlay()){video.pause();return;}
    frame.dataset.videoReady='';
    updateToggle();
  });
  video.addEventListener('pause',updateToggle);
  video.addEventListener('error',()=>{
    failed=true;
    delete frame.dataset.videoReady;
    updateToggle();
  });
  toggle.addEventListener('click',()=>{
    choice=video.paused;
    refresh();
  });
  document.addEventListener('visibilitychange',refresh);
  document.addEventListener('campus-motion-change',()=>{
    choice=null;
    refresh();
  });
  reduce.addEventListener('change',()=>{
    choice=null;
    refresh();
  });
  const visibilityObserver=new MutationObserver(refresh);
  visibilityObserver.observe(title,{attributes:true,attributeFilter:['hidden','inert']});
  visibilityObserver.observe(game,{attributes:true,attributeFilter:['inert']});
  if(landscapeGate)visibilityObserver.observe(landscapeGate,{attributes:true,attributeFilter:['open']});
  window.addEventListener('pagehide',()=>{pageActive=false;refresh();});
  window.addEventListener('pageshow',()=>{pageActive=true;refresh();});
  updateToggle();
  refresh();
})();
