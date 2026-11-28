/* Markup and render helpers for the dialogue presentation. Progress belongs to CampusExperience. */
window.CampusDialogueView=(()=>{
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const labels={narration:'手记',thought:'心里话',memory:'回忆',system:'记录'};
  const glyphs={
    auto:'<path d="m5 3 8 5-8 5z"/>',
    log:'<path d="M3 4h10M3 8h10M3 12h7"/>',
    skip:'<path d="m3 4 4 4-4 4m6-8 4 4-4 4"/>',
    hide:'<path d="M1 8s2.5-4 7-4 7 4 7 4-2.5 4-7 4-7-4-7-4z"/><circle cx="8" cy="8" r="1.5"/>',
    reading:'<path d="M3 4h10M3 8h10M3 12h10"/><path d="M6 2v4m4 0v4m-4 0v4"/>'
  };
  const icon=name=>`<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[name]}</svg>`;
  function markup(title){
    return `
      <div class="novel-scene-veil" aria-hidden="true"></div>
      <img class="novel-character character-still" alt="" hidden>
      <video class="novel-character motion-video" hidden muted playsinline preload="none" aria-hidden="true"></video>
      <div class="novel-vignette" aria-hidden="true"></div>
      <header class="novel-header">
        <div class="novel-caption"><span>${escape(title)}</span><small id="line-counter"></small></div>
        <div class="novel-toolbar" aria-label="对白操作">
          <button id="dialogue-auto" aria-label="自动阅读" aria-pressed="false" title="自动阅读">${icon('auto')}<span>自动</span><small class="screen-reader" aria-hidden="true">关闭</small></button>
          <button id="dialogue-log" aria-label="回看对话" title="回看对话">${icon('log')}<span>回看</span></button>
          <button id="dialogue-fast" aria-label="读完本段" title="读完本段">${icon('skip')}<span>读完</span></button>
          <button id="dialogue-hide" aria-label="隐藏界面" title="隐藏界面 (H)">${icon('hide')}<span>隐藏</span></button>
          <button id="dialogue-settings" aria-label="阅读设置" title="阅读设置" aria-controls="dialogue-reading" aria-expanded="false">${icon('reading')}<span>阅读</span></button>
        </div>
      </header>
      <aside id="dialogue-reading" class="dialogue-reading" aria-label="阅读设置" hidden>
        <label for="dialogue-speed">文字速度
          <select id="dialogue-speed"><option value="slow">舒缓</option><option value="normal">标准</option><option value="fast">快速</option><option value="instant">即时</option></select>
        </label>
        <button id="dialogue-motion" aria-pressed="false"><span>人物与场景动态</span><small>关闭</small></button>
      </aside>
      <div class="dialogue-dock">
        <section class="dialogue-box" aria-label="当前对白">
          <div class="dialogue-identity">
            <div class="dialogue-speaker">
              <strong id="speaker-name"></strong>
              <span id="dialogue-register" aria-hidden="true"></span>
            </div>
          </div>
          <div class="dialogue-bubble">
            <div class="dialogue-measure" aria-hidden="true"></div>
            <div id="dialogue-text" class="dialogue-text" role="button" tabindex="0"></div>
          </div>
          <div class="dialogue-foot">
            <span id="dialogue-hint" class="dialogue-system" hidden></span>
            <button id="dialogue-next" aria-label="继续" data-start-focus>
              <span class="dialogue-page-mark" aria-hidden="true"></span>
            </button>
          </div>
        </section>
        <section id="dialogue-choices" class="dialogue-choices" aria-labelledby="dialogue-reply-label" hidden>
          <h2 id="dialogue-reply-label">你的回应</h2>
          <div class="dialogue-choice-list"></div>
          <details class="dialogue-choice-rules" id="dialogue-choice-rules" hidden><summary>时间、精力与条件</summary><ul></ul></details>
        </section>
      </div>
      <p id="dialogue-announcement" class="screen-reader" role="status" aria-atomic="true"></p>
      <button id="dialogue-show" hidden>显示对白</button>
      <section class="dialogue-log" aria-labelledby="dialogue-log-title" hidden>
        <header><h2 id="dialogue-log-title">对话回看</h2><button id="log-close">回到对话</button></header>
        <div class="log-lines"></div>
      </section>`;
  }
  function identity(root,{mode,speaker,actor,date,index,total}){
    root.dataset.dialogueActor=actor||'';
    root.querySelector('#speaker-name').textContent=mode==='spoken'?speaker:mode==='system'?labels.system:'';
    root.querySelector('#dialogue-register').textContent=mode==='memory'?date:'';
    root.querySelector('#line-counter').textContent=`${index+1} / ${total}`;
  }
  function choices(root,choices,commit){
    const list=root.querySelector('.dialogue-choice-list');
    list.replaceChildren(...choices.map((choice,i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.id=choice.id||'dialogue-choice-'+i;
      button.className='novel-choice';
      button.disabled=Boolean(choice.disabledReason);
      if(button.disabled)button.setAttribute('aria-describedby',button.id+'-reason');
      button.style.setProperty('--choice-order',Math.min(i,6));
      button.innerHTML=`<span class="choice-index" aria-hidden="true">${button.disabled?'–':i+1}</span><span class="choice-copy">${escape(choice.text)}${choice.disabledReason?`<small class="choice-reason" id="${escape(button.id)}-reason">${escape(choice.disabledReason)}</small>`:choice.note?'<small>'+escape(choice.note)+'</small>':''}</span>`;
      if(!button.disabled)button.onclick=()=>commit(button,choice.value??i);
      return button;
    }));
    return list.querySelector('button:enabled');
  }
  function log(root,history){
    let previous=null;
    const list=root.querySelector('.log-lines');
    list.innerHTML=history.map(entry=>{
      const chapter=entry.title||entry.period;
      const heading=chapter!==previous?`<h3>${escape(chapter)}</h3>`:'';
      previous=chapter;
      const name=entry.mode==='spoken'?entry.who:labels[entry.mode];
      return heading+`<div class="log-entry" data-mode="${entry.mode}"><strong>${escape(name)}</strong><p>${escape(entry.text)}</p></div>`;
    }).join('');
    list.scrollTop=list.scrollHeight;
  }
  return {markup,identity,choices,log};
})();
