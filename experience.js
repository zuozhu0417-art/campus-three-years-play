/* Presentation and short games. Original source, MIT. No remote dependencies. */
window.CampusExperience = (() => {
  'use strict';
  const names={linyao:'林遥',zhaocheng:'赵程',teacher:'韩老师',mother:'妈妈',you:'你',narrator:'九月 · 手记'};
  const root=document.getElementById('overlay-root');
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let current=null,period='九月';
  const history=[];
  const characters=window.CampusCharacters;
  let motionOn=(()=>{try{const pref=localStorage.getItem('campus-motion-v3');return pref===null?!matchMedia('(prefers-reduced-motion: reduce)').matches:pref==='on';}catch{return false;}})();
  function setMotion(value){motionOn=Boolean(value);try{localStorage.setItem('campus-motion-v3',motionOn?'on':'off');}catch{}current?.refreshMotion?.();document.dispatchEvent(new Event('campus-motion-change'));}
  function mount(kind,html,done){
    if(current)throw Error('An experience is already open');
    const previous=document.activeElement,el=document.createElement('section');
    el.className='experience '+kind;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
    el.setAttribute('aria-label',kind==='novel'?'校园对话':kind==='cg'?'校园短片':kind==='campus-object-scene'?'校园现场':'校园小游戏');
    el.innerHTML=html;root.append(el);document.getElementById('game').classList.add('experience-active');document.getElementById('toast').hidden=true;
    const underneath=[...root.children].filter(x=>x!==el).map(x=>[x,x.inert]);underneath.forEach(([x])=>x.inert=true);
    const play=document.getElementById('play-screen'),oldInert=play.inert;play.inert=true;const title=document.getElementById('title-screen'),oldTitleInert=title.inert;title.inert=true;
    const clean=[];let ended=false;
    const session={el,key:null,pause:null,clean,finish(value){
      if(ended)return;ended=true;clean.forEach(f=>f());el.remove();current=null;play.inert=oldInert;title.inert=oldTitleInert;document.getElementById('game').classList.remove('experience-active');
      underneath.forEach(([x,v])=>x.inert=v);if(previous?.isConnected)previous.focus({preventScroll:true});
      if(done)done(value);
    }};
    current=session;
    queueMicrotask(()=>(el.querySelector('[data-start-focus]')||el.querySelector('button:not(:disabled)'))?.focus({preventScroll:true}));
    return session;
  }
  document.addEventListener('keydown',e=>{
    if(!current)return;
    if(e.key==='Tab'){
      const items=[...current.el.querySelectorAll('button:not(:disabled),select,summary,[tabindex="0"]')].filter(x=>x.tabIndex>=0&&x.getClientRects().length&&!x.closest('[inert]'));
      if(!items.length){e.preventDefault();return;}
      const index=items.indexOf(document.activeElement);
      if(e.shiftKey&&(index<=0)){e.preventDefault();items.at(-1).focus();}
      else if(!e.shiftKey&&(index===items.length-1||index<0)){e.preventDefault();items[0].focus();}
    }else current.key?.(e);
    e.stopImmediatePropagation();
  },true);
  window.addEventListener('blur',()=>current?.pause?.());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)current?.pause?.();});
  const dialogueView=window.CampusDialogueView;
  const narrationChannels=['thought','memory','system'];
  const dialogueSpeeds={slow:52,normal:27,fast:13,instant:0};
  const dialogueSpeedKey='campus-dialogue-speed-v1';
  let dialogueSpeed='normal';
  try{
    const stored=localStorage.getItem(dialogueSpeedKey);
    if(Object.hasOwn(dialogueSpeeds,stored))dialogueSpeed=stored;
  }catch{}
  const textSegmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh-CN',{granularity:'grapheme'}):null;

  function dialogue({lines,choices=[],title='',detail='',scene=null,historyLog=history,cinematic=false,onLeave=null,choiceRules=[]},done){
    lines=lines.map((line,i)=>characters.enrich(line,i));
    if(!lines.length){done?.();return;}
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let leaving=false;
    const s=mount('novel',dialogueView.markup(title),value=>{if(leaving)onLeave();else done?.(value);});
    if(cinematic)s.el.classList.add('prologue-dialogue');
    const $=q=>s.el.querySelector(q);
    const text=$('#dialogue-text'),pager=$('#dialogue-next'),dock=$('.dialogue-dock');
    const subtitleSize=new ResizeObserver(()=>{
      if(!dock.hidden)s.el.style.setProperty('--subtitle-height',`${dock.offsetHeight}px`);
    });
    subtitleSize.observe(dock);
    s.clean.push(()=>subtitleSize.disconnect());
    const printed=document.createTextNode('');text.append(printed);
    const reading=$('#dialogue-reading'),log=$('.dialogue-log'),choicesBox=$('#dialogue-choices');
    if(choiceRules.length){
      const rules=$('#dialogue-choice-rules');
      rules.hidden=false;
      rules.querySelector('ul').replaceChildren(...choiceRules.map(text=>{
        const row=document.createElement('li');row.textContent=text;return row;
      }));
    }
    const header=$('.novel-header'),settings=$('#dialogue-settings'),speed=$('#dialogue-speed'),auto=$('#dialogue-auto');
    if(onLeave){
      const leave=document.createElement('button');
      leave.type='button';leave.id='dialogue-leave';leave.textContent='离开';leave.title='离开这一幕，保留进度';
      leave.onclick=()=>{leaving=true;s.finish();};
      $('.novel-toolbar').append(leave);
    }
    const show=$('#dialogue-show');
    let index=0,full='',ends=[],count=0,frame=0,autoTimer,choiceTimer;
    let lastChoice,choosing=false,committing=false,autoOn=false,lastPortrait=null,lastMood='neutral',motionTimer,mediaToken=0,activeScene=null,sceneAnimation,dockTransition,lineTransition,speakerTransition;

    function validScene(value){return value&&/^[a-z0-9-]+$/.test(value);}
    function setScene(value){
      if(!validScene(value)||value===activeScene)return;
      const previous=activeScene;sceneAnimation?.cancel();
      const veil=$('.novel-scene-veil');veil.style.background=previous?getComputedStyle(s.el).background:'';
      activeScene=value;s.el.dataset.scene=value;s.el.style.background=`url("assets/${value}.jpg") var(--novel-scene-position,center) / cover`;
      if(['classroom','canteen','track'].includes(value))s.el.dataset.ambientPlace=value;else delete s.el.dataset.ambientPlace;
      window.CampusAmbient?.refresh();
      if(previous&&motionOn&&!reduced.matches){
        sceneAnimation=veil.animate([{opacity:1},{opacity:0}],{duration:550,easing:'ease-out'});
        dockTransition?.cancel();
        dockTransition=dock.animate([{opacity:.2},{opacity:1}],{duration:410,easing:'ease-out'});
      }
    }
    function renderActor(){
      clearTimeout(motionTimer);mediaToken++;
      const token=mediaToken,video=$('.motion-video'),image=$('.character-still');
      video.onplaying=null;video.onended=null;video.onerror=null;video.pause();video.hidden=true;image.style.visibility='';
      const button=$('#dialogue-motion');
      button.querySelector('small').textContent=motionOn?'开启':'关闭';
      button.setAttribute('aria-pressed',String(motionOn));
      if(!lastPortrait){image.hidden=true;return;}
      const actor=characters.get(lastPortrait),mood=lastMood;
      image.hidden=false;image.src=actor.poses[mood]||actor.base;image.alt=(actor.id.startsWith('player')?characters.profile.name:actor.name)+' · '+(characters.emotionLabel(mood)||{cold:'礼貌而疏离',withdrawn:'疏远',tender:'含着笑',neutral:'平静',smile:'微笑',blink:'眨眼',sad:'失落',laugh:'掩嘴笑',thoughtful:'思考',shy:'害羞',wave:'挥手',pause:'停一停'}[mood]||mood);image.dataset.expression=mood;
      const clipName=lines[index].motion===false?null:mood==='smile'?'warm':mood==='neutral'?'idle':null;
      const clip=clipName&&actor.clips[clipName];if(!motionOn||!clip)return;
      const restore=()=>{if(token!==mediaToken)return;video.hidden=true;image.style.visibility='';};
      video.onplaying=()=>{if(token!==mediaToken)return;video.hidden=false;image.style.visibility='hidden';};
      video.onerror=restore;
      video.onended=()=>{restore();if(clipName==='idle')motionTimer=setTimeout(()=>{if(token===mediaToken&&motionOn&&s.el.isConnected&&log.hidden&&!document.hidden){video.currentTime=0;video.play().catch(restore);}},4300);};
      video.src=clip;video.muted=true;video.play().catch(restore);
    }
    function modeOf(line){
      if(narrationChannels.includes(line.channel))return line.channel;
      return !line.who||line.who==='narrator'?'narration':'spoken';
    }
    function speakerOf(line,actor){
      const who=line.who||'narrator';
      if(typeof line.speaker==='string'&&line.speaker)return line.speaker;
      if(actor)return who==='you'?characters.profile.name:actor.name;
      return who==='narrator'?period+' · 手记':names[who]||who;
    }
    function record(line,mode=modeOf(line),speaker=speakerOf(line,characters.get(line.who))){
      historyLog.push({who:speaker,text:line.text,mode,title,period});
      if(historyLog.length>150)historyLog.shift();
    }
    function scheduleAuto(){
      clearTimeout(autoTimer);
      if(!autoOn||count<ends.length||choosing||!log.hidden||!reading.hidden||!show.hidden||document.hidden)return;
      autoTimer=setTimeout(next,Math.max(1400,Math.min(6500,760+ends.length*59)));
    }
    function setAuto(value){
      autoOn=value&&!choosing;
      auto.setAttribute('aria-pressed',String(autoOn));
      auto.querySelector('small').textContent=autoOn?'开启':'关闭';
      scheduleAuto();
    }
    function reveal(){
      cancelAnimationFrame(frame);
      count=ends.length;printed.data=full;
      s.el.classList.remove('is-typing');
      scheduleAuto();
    }
    function typeLine(immediate=false){
      cancelAnimationFrame(frame);
      const pace=dialogueSpeeds[dialogueSpeed];
      if(immediate||!pace||reduced.matches||count>=ends.length){reveal();return;}
      s.el.classList.add('is-typing');
      let start;
      const initial=count;
      function type(now){
        start??=now;
        const target=Math.min(ends.length,initial+Math.floor((now-start)/pace));
        if(target>count){
          count=target;
          printed.data=full.slice(0,ends[count-1]);
        }
        if(count===ends.length){reveal();return;}
        frame=requestAnimationFrame(type);
      }
      frame=requestAnimationFrame(type);
    }
    function paint({immediate=false,inheritedScene}={}){
      clearTimeout(autoTimer);
      const line=lines[index],who=line.who||'narrator',actor=characters.get(who),speaker=speakerOf(line,actor),mode=modeOf(line);
      const name=$('#speaker-name'),previousSpeaker=name.textContent;
      dialogueView.identity(s.el,{mode,speaker,actor:actor?.id,date:line.date||period,index,total:lines.length});
      setScene(validScene(line.scene)?line.scene:inheritedScene);
      s.el.dataset.dialogueMode=mode;
      s.el.classList.toggle('is-narration',who==='narrator');s.el.dataset.line=line.id;
      if(motionOn&&!reduced.matches){
        lineTransition?.cancel();
        lineTransition=text.animate([{opacity:.36},{opacity:1}],{duration:280,easing:'ease-out'});
        if(mode==='spoken'&&speaker!==previousSpeaker){
          speakerTransition?.cancel();
          speakerTransition=name.animate([{opacity:0},{opacity:1}],{duration:310,easing:'ease-out'});
        }
      }
      const alreadyInView=cinematic&&(who==='you'||['year-sports','rain-cg'].includes(activeScene));
      lastPortrait=actor&&!alreadyInView&&line.portrait!==false?who:null;lastMood=line.mood||'neutral';
      renderActor();
      full=String(line.text??'');count=0;
      if(textSegmenter)ends=Array.from(textSegmenter.segment(full),unit=>unit.index+unit.segment.length);
      else {let offset=0;ends=Array.from(full,unit=>offset+=unit.length);}
      $('.dialogue-measure').textContent=full;
      printed.data='';text.setAttribute('aria-label',full||'继续');
      $('#dialogue-announcement').textContent=(mode==='spoken'?speaker+'。':'')+full;
      record(line,mode,speaker);
      const hint=$('#dialogue-hint');
      hint.textContent=detail;hint.hidden=!detail;
      s.el.classList.remove('has-choices');dock.scrollTop=0;
      choicesBox.hidden=true;pager.hidden=false;
      text.tabIndex=0;text.removeAttribute('aria-disabled');
      const action=index<lines.length-1?'继续':choices.length?'显示回应':'结束本段';
      pager.setAttribute('aria-label',action);
      pager.title=action;
      typeLine(immediate);
    }
    function focusedChoice(){return lastChoice&&choicesBox.contains(lastChoice)&&!lastChoice.disabled?lastChoice:$('.novel-choice:enabled');}
    function focusStory(){
      if(choosing)focusedChoice()?.focus({preventScroll:true});
      else pager.focus({preventScroll:true});
    }
    function commitChoice(button,value){
      if(committing)return;
      committing=true;button.classList.add('is-committed');
      if(reduced.matches){s.finish(value);return;}
      choicesBox.classList.add('is-leaving');choicesBox.inert=true;
      choiceTimer=setTimeout(()=>s.finish(value),150);
    }
    function options(){
      if(choosing)return;
      choosing=true;setAuto(false);s.el.classList.add('has-choices');
      text.tabIndex=-1;text.setAttribute('aria-disabled','true');
      choicesBox.hidden=false;pager.hidden=true;
      dialogueView.choices(s.el,choices,commitChoice)?.focus();
    }
    function next(){
      if(!log.hidden||!reading.hidden||!show.hidden||choosing)return;
      if(count<ends.length){reveal();return;}
      if(index<lines.length-1){index++;paint();}
      else if(choices.length)options();
      else s.finish();
    }
    function fast(){
      if(choosing)return;
      if(index===lines.length-1)reveal();
      else{
        let inheritedScene=activeScene;
        while(++index<lines.length-1){
          if(validScene(lines[index].scene))inheritedScene=lines[index].scene;
          record(lines[index]);
        }
        paint({immediate:true,inheritedScene});
      }
      if(choices.length)options();
    }
    function toggleReading(open,restoreFocus=true){
      reading.hidden=!open;settings.setAttribute('aria-expanded',String(open));
      if(open)speed.focus({preventScroll:true});
      else if(restoreFocus)settings.focus({preventScroll:true});
      scheduleAuto();
    }
    function setHidden(value){
      if(value&&!reading.hidden)toggleReading(false,false);
      show.hidden=!value;dock.hidden=value;header.hidden=value;
      s.el.classList.toggle('is-ui-hidden',value);
      if(value)show.focus({preventScroll:true});
      else focusStory();
      scheduleAuto();
    }
    function openLog(){
      if(!reading.hidden)toggleReading(false,false);
      reveal();log.hidden=false;dock.inert=true;header.inert=true;
      dialogueView.log(s.el,historyLog);
      $('#log-close').focus({preventScroll:true});scheduleAuto();
    }
    function closeLog(){
      log.hidden=true;dock.inert=false;header.inert=false;focusStory();scheduleAuto();
    }
    function choiceKey(e){
      const buttons=Array.from(choicesBox.querySelectorAll('button'));
      if(/^[1-9]$/.test(e.key)&&buttons[Number(e.key)-1]){
        e.preventDefault();if(!e.repeat)buttons[Number(e.key)-1].click();return;
      }
      if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
      e.preventDefault();
      const available=buttons.filter(button=>!button.disabled),position=available.indexOf(document.activeElement);
      const target=e.key==='Home'?0:e.key==='End'?available.length-1:e.key==='ArrowUp'?Math.max(0,position-1):Math.min(available.length-1,position+1);
      available[target]?.focus();
    }
    function logKey(e){
      if(e.key==='Escape'){e.preventDefault();closeLog();return;}
      if(!['PageUp','PageDown','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
      e.preventDefault();
      const scroll=$('.log-lines');
      if(e.key==='Home'||e.key==='End')scroll.scrollTop=e.key==='Home'?0:scroll.scrollHeight;
      else scroll.scrollTop+=({PageUp:-scroll.clientHeight,PageDown:scroll.clientHeight,ArrowUp:-40,ArrowDown:40}[e.key]);
    }

    pager.onclick=next;text.onclick=next;
    choicesBox.addEventListener('focusin',event=>{if(event.target.matches('.novel-choice'))lastChoice=event.target;});
    $('#dialogue-motion').onclick=()=>setMotion(!motionOn);s.refreshMotion=renderActor;
    $('#dialogue-fast').onclick=()=>{if(!reading.hidden)toggleReading(false,false);fast();};
    $('#dialogue-log').onclick=openLog;
    $('#log-close').onclick=closeLog;
    settings.onclick=()=>toggleReading(reading.hidden);
    $('#dialogue-hide').onclick=()=>setHidden(true);show.onclick=()=>setHidden(false);
    auto.onclick=()=>{const enable=!autoOn;toggleReading(false,false);focusStory();setAuto(enable);};
    speed.value=dialogueSpeed;
    speed.onchange=()=>{
      dialogueSpeed=speed.value;
      try{localStorage.setItem(dialogueSpeedKey,dialogueSpeed);}catch{}
      if(count<ends.length)typeLine();
    };
    s.key=e=>{
      if(!log.hidden){logKey(e);return;}
      if(!show.hidden){
        if(!e.repeat&&(e.key==='Escape'||e.key.toLowerCase()==='h')){e.preventDefault();setHidden(false);}
        return;
      }
      if(!reading.hidden){
        if(e.key==='Escape'){e.preventDefault();toggleReading(false);}
        return;
      }
      if(committing||e.ctrlKey||e.altKey||e.metaKey)return;
      if(!e.repeat&&e.key.toLowerCase()==='h'){
        e.preventDefault();setHidden(true);return;
      }
      if(choosing){choiceKey(e);return;}
      if(!e.repeat&&[' ','Enter'].includes(e.key)&&!e.target.closest('.novel-toolbar')){
        e.preventDefault();next();
      }
    };
    const onReduced=()=>{if(reduced.matches&&count<ends.length)reveal();};
    document.addEventListener('visibilitychange',scheduleAuto);
    reduced.addEventListener('change',onReduced);
    s.clean.push(()=>{
      document.removeEventListener('visibilitychange',scheduleAuto);
      reduced.removeEventListener('change',onReduced);
      cancelAnimationFrame(frame);clearTimeout(autoTimer);clearTimeout(choiceTimer);
      clearTimeout(motionTimer);sceneAnimation?.cancel();mediaToken++;
      const video=$('.motion-video');video.pause();video.removeAttribute('src');video.load();
    });
    setScene(scene);paint();
  }
  function objectScene({image,title,copy,items},done){
    const buttons=items.map((item,i)=>`<button type="button" data-object="${escape(item.id)}" ${i===0?'data-start-focus':''}>${escape(item.label)}</button>`).join('');
    const hotspots=items.filter(item=>Number.isFinite(item.x)&&Number.isFinite(item.y)).map(item=>
      `<button type="button" class="campus-prop-marker" tabindex="-1" data-object="${escape(item.id)}"
        style="--prop-x:${item.x}%;--prop-y:${item.y}%" aria-label="${escape(item.label)}"><i aria-hidden="true"></i><span>${escape(item.label)}</span></button>`).join('');
    const s=mount('campus-object-scene',`<div class="campus-prop-frame"><img src="assets/${escape(image)}" alt="">${hotspots}</div>
      <header class="campus-prop-heading"><h2>${escape(title)}</h2><button type="button" data-object="leave">暂时离开</button></header>
      <section class="campus-prop-caption"><p>${escape(copy)}</p><div class="campus-prop-actions">${buttons}</div></section>`,
      id=>done(id));
    s.el.classList.toggle('still',!motionOn);
    s.el.querySelectorAll('button[data-object]').forEach(button=>button.onclick=()=>s.finish(button.dataset.object));
    s.key=event=>{if(event.key==='Escape'&&!event.repeat){event.preventDefault();s.finish('leave');}};
  }
  function cg({scene='classroom',title,text,duration=5,period='九月'},done){
    const s=mount('cg',`<div class="cg-image" style="background-image:url('assets/${escape(scene)}.jpg');--cg-duration:${duration}s"></div><div class="cg-rays"></div><div class="cg-dust">${Array.from({length:12},(_,i)=>`<i style="--n:${i}"></i>`).join('')}</div><div class="cg-letterbox top"></div><div class="cg-letterbox bottom"></div><div class="cg-caption"><small>${escape(period)} · ${escape(title)}</small><p>${escape(text)}</p></div><button id="cg-skip">跳过短片 / 空格</button><div class="cg-progress"><i></i></div>`,done);
    let time=0,last=performance.now(),frame;
    const loop=now=>{if(!document.hidden)time+=Math.min((now-last)/1000,.1);last=now;s.el.querySelector('.cg-progress i').style.width=Math.min(100,time/duration*100)+'%';if(time>=duration)s.finish();else frame=requestAnimationFrame(loop);};
    frame=requestAnimationFrame(loop);s.clean.push(()=>cancelAnimationFrame(frame));s.el.querySelector('#cg-skip').onclick=()=>s.finish();
    s.key=e=>{if([' ','Enter','Escape'].includes(e.key)&&!e.repeat){e.preventDefault();s.finish();}};
  }
  function updateText(node,value){
    if(node.textContent!==value)node.textContent=value;
  }
  function mini(kind,done,{practice=false}={}){
    const running=kind==='running',title=running?'最后一圈，跟上自己的呼吸':'晚自习 · 屏幕别亮太久';
    const s=mount('mini '+kind,`<div class="mini-background"></div><header class="mini-header"><div><small>${running?'操场 · 400 米节奏跑':'教室 · 视野躲避'}</small><h2>${title}</h2></div><button id="mini-pause">暂停 / Esc</button></header><div class="mini-stage">${running?'<div class="run-distance"><strong id="distance">0</strong><span>/ 400 m</span></div><div class="run-lanes"><i></i><i></i><i></i><i></i></div><div class="run-horizon"></div><div class="run-caption">一步，呼气。再一步，吸气。</div>':'<div class="class-map" aria-label="老师视野示意"><div class="mini-blackboard">晚 自 习</div><div class="desk-grid">'+Array.from({length:20},(_,i)=>`<i class="map-desk ${i===17?'your-desk':''}">${i===17?'你':''}</i>`).join('')+'</div><div class="teacher-marker"><div class="vision-cone"></div><span>韩</span></div><div class="teacher-key">扇形区域是老师当前的视野</div></div><div class="phone-readout"><small>赵程 · 班旗草稿</small><p id="phone-message">屏幕已收起</p><div class="mini-meter"><i id="read-meter"></i></div><span id="read-label">0 / 3 条消息</span></div>'}</div><div class="mini-console"><div class="mini-status"><span id="mini-signal">准备好再开始</span><strong id="mini-time">${running?'22':'18'} 秒</strong></div>${running?'<div class="rhythm-track"><div class="rhythm-target">落脚区</div><i id="rhythm-dot"></i></div>':'<div class="exposure-line"><span>被注意</span><div class="mini-meter"><i id="exposure-meter"></i></div><strong id="exposure-label">0%</strong></div>'}<div class="mini-controls"><button id="mini-action" class="primary-button" disabled>${running?'落脚 · 空格':'拿出手机 · 空格'}</button><span id="mini-feedback">${running?'光点到中央浅色区时按一下；乱按会打乱呼吸。':'按一下拿出，再按一下收起。老师转身前会提醒。'}</span></div></div><div class="mini-curtain"><div class="mini-instructions"><small>一段课余时间</small><h2>${title}</h2><p>${running?'22 秒内跑完 400 米。光点到中央落脚区时，按空格或点“落脚”。保持节奏会加速，连续乱按会减速。':'18 秒内读完 3 条消息。按空格或点按钮切换拿出 / 收起。老师背对你时看，准备转身时收起；进入视野后仍亮屏会积累注意。'}</p><p class="modal-note">${running?'离开小游戏不会扣时间或精力。完成后消耗 14 精力。':'离开小游戏不会扣时间或精力。完成或被发现消耗 8 精力，不会直接结束游戏。'}</p><button class="primary-button" id="mini-start">准备好了，开始</button><button class="secondary-button" id="mini-abandon">先回去，不消耗时间</button></div></div>`,done);
    const $=q=>s.el.querySelector(q);
    const timer=$('#mini-time'),signal=$('#mini-signal'),distanceLabel=$('#distance'),rhythmDot=$('#rhythm-dot');
    const teacherMarker=$('.teacher-marker'),phoneMessage=$('#phone-message'),readLabel=$('#read-label');
    const readMeter=$('#read-meter'),exposureLabel=$('#exposure-label'),exposureMeter=$('#exposure-meter');
    const messages=['草稿我画好了，你看左边这个？','最后那一块，想留给全班签名字。','下周颜料我带。你人来就行。'];
    let started=false,paused=true,elapsed=0,frame,last=0,distance=0,hits=0,misses=0,lastTap=-10,read=0,exposure=0,phoneOut=false;
    s.el.classList.add('paused');
    if(practice){$('.mini-instructions small').textContent='独立练习';$('.mini-instructions .modal-note').textContent='这是主界面的练习。完成、失败或返回都不会消耗剧情时间和精力，也不会改变存档。';}
    const duration=running?22:18;
    const setPhone=v=>{phoneOut=v;$('#mini-action').textContent=v?'收起手机 · 空格':'拿出手机 · 空格';s.el.classList.toggle('phone-out',v);};
    function finish(won){s.finish({won,hits,misses,distance:Math.round(distance),read:Math.floor((read+1e-6)/1.6),caught:exposure>=100});}
    function pause(){if(!started||paused)return;paused=true;cancelAnimationFrame(frame);if(!running)setPhone(false);$('.mini-curtain').hidden=false;$('#mini-start').textContent='继续这一段';$('#mini-start').focus();s.el.classList.add('paused');}
    function action(){if(!started||paused)return;
      if(!running){setPhone(!phoneOut);return;}
      if(elapsed-lastTap<.18)return;
      lastTap=elapsed;const phase=(elapsed% .8)/.8,good=Math.abs(phase-.5)<=.18;
      if(good){hits++;distance=Math.min(400,distance+17);$('#mini-feedback').textContent='跟上了。呼吸没有乱。';s.el.classList.add('good-step');setTimeout(()=>s.el.classList.remove('good-step'),130);}
      else{misses++;distance=Math.max(0,distance-4);$('#mini-feedback').textContent='慢半拍，等光点到落脚区。';}
    }
    $('#mini-start').onclick=()=>{if(!paused)return;started=true;paused=false;last=performance.now();$('.mini-curtain').hidden=true;s.el.classList.remove('paused');$('#mini-action').disabled=false;$('#mini-action').focus();frame=requestAnimationFrame(loop);};
    $('#mini-abandon').onclick=()=>s.finish(null);$('#mini-pause').onclick=pause;$('#mini-action').onclick=action;s.pause=pause;
    s.key=e=>{if(e.repeat)return;if(e.key==='Escape'){e.preventDefault();pause();}else if(e.code==='Space'){e.preventDefault();if(!paused)action();}else if(e.key==='Enter'&&e.target===$('#mini-action')){e.preventDefault();action();}};
    function loop(now){
      if(document.hidden){pause();return;}
      const dt=Math.max(0,Math.min((now-last)/1000,.05));last=now;
      elapsed+=dt;updateText(timer,Math.max(0,Math.ceil(duration-elapsed))+' 秒');
      if(running){
        distance=Math.min(400,distance+5*dt);
        updateText(distanceLabel,String(Math.floor(distance)));
        rhythmDot.style.left=((elapsed%.8)/.8*100)+'%';
        updateText(signal,`稳稳落脚 ${hits} 次 · 呼吸乱了 ${misses} 次`);
        s.el.style.setProperty('--run-progress',distance/400);
        if(distance>=400){finish(true);return;}
      }else{
        const phase=elapsed%6,watching=phase>=3.4&&phase<5.6,warning=phase>=2.5&&phase<3.4;
        const teacher=watching?'watching':warning?'warning':'away';
        if(s.el.dataset.teacher!==teacher)s.el.dataset.teacher=teacher;
        updateText(signal,watching?'老师正在看这一排 · 收起手机':warning?'老师准备转身 · 现在收起':'老师背对你 · 可以短暂看消息');
        teacherMarker.style.left=(48+Math.sin(elapsed*.7)*6)+'%';
        if(phoneOut){if(watching)exposure=Math.min(100,exposure+90*dt);else read=Math.min(4.8,read+dt);}else exposure=Math.max(0,exposure-23*dt);
        updateText(phoneMessage,phoneOut?messages[Math.min(2,Math.floor(read/1.6))]:'屏幕已收起');
        readMeter.style.width=read/4.8*100+'%';
        updateText(readLabel,Math.min(3,Math.floor((read+1e-6)/1.6))+' / 3 条消息');
        exposureMeter.style.width=exposure+'%';
        updateText(exposureLabel,Math.round(exposure)+'%');
        if(exposure>=100){finish(false);return;}if(read>=4.8){finish(true);return;}
      }
      if(elapsed>=duration){finish(false);return;}
      frame=requestAnimationFrame(loop);
    }
    s.clean.push(()=>cancelAnimationFrame(frame));
  }
  function basketball({assist=false,holiday=false,scene=null}={},done){
    const s=mount('mini basketball',`<div class="mini-background"></div><header class="mini-header"><div><small>周末 · 半场球</small><h2>投歪了，也有人给你捡回来</h2></div><button id="ball-pause">暂停 / Esc</button></header><div class="ball-court"><div class="ball-board"><i></i></div><div class="ball-shadow"></div><div class="ball-picture" aria-hidden="true">●</div><p id="ball-score">准备好后，试投三次</p></div><div class="ball-console"><p id="ball-feedback" role="status">光点进到中间的浅色区，再按投篮。</p><div class="ball-meter"><div class="ball-target"></div><i id="ball-dot"></i></div><div class="ball-actions"><button id="ball-shoot" class="primary-button" disabled>投篮 · 空格</button>${assist?'<button id="ball-signal" class="secondary-button" disabled>看赵程的接球暗号</button>':''}</div><small>三次投篮，输赢都能好好结束这一场。中途返回不消耗时间和精力。</small></div><div class="mini-curtain"><div class="mini-instructions"><small>周六 · 和赵程</small><h2>先打半场，不急着比分数</h2><p>光点经过中央浅色区时，点“投篮”或按空格。一共三球，没有倒计时；投不进也能和同学相处。</p><button id="ball-start" class="primary-button">系好鞋带，开始</button><button id="ball-abandon" class="secondary-button">先回去，不消耗时间</button></div></div>`,done);
    if(holiday){s.el.querySelector('.mini-header small').textContent='假期 · 小区球场';s.el.querySelector('.mini-instructions small').textContent='今天 · 和朋友们';}
    if(scene&&/^[a-z0-9-]+$/.test(scene))s.el.querySelector('.mini-background').style.backgroundImage=`linear-gradient(#e7efed8c,#edf1e8e8),url("assets/${scene}.jpg")`;
    const $=q=>s.el.querySelector(q),score=$('#ball-score'),dot=$('#ball-dot');
    let playing=false,paused=true,shots=0,hits=0,time=0,last=0,frame,boost=false,used=false,locked=false,cooldown=0;
    const paintScore=()=>updateText(score,`投了 ${shots} / 3 球 · 命中 ${hits} 球`);
    function pause(){if(!playing||paused)return;paused=true;cancelAnimationFrame(frame);$('.mini-curtain').hidden=false;$('#ball-start').textContent='继续这场球';$('#ball-start').focus();}
    function shot(){
      if(!playing||paused||locked||shots>=3)return;locked=true;
      const good=Math.abs((time%1.4)/1.4-.5)<=(boost?.25:.16);shots++;if(good)hits++;
      boost=false;s.el.classList.remove('ball-assist');
      $('#ball-feedback').textContent=good?'进了！赵程已经把球传回来了。':'差一点。赵程捡起球：再来，我接着。';
      s.el.classList.remove('ball-hit','ball-miss');s.el.classList.add(good?'ball-hit':'ball-miss');paintScore();window.CampusSfx?.play(good?'confirm':'tap');
      $('#ball-shoot').disabled=true;
      cooldown=.7;
    }
    $('#ball-start').onclick=()=>{if(!paused)return;playing=true;paused=false;last=performance.now();$('.mini-curtain').hidden=true;$('#ball-shoot').disabled=locked;$('#ball-shoot').focus();if(assist)$('#ball-signal').disabled=used;paintScore();frame=requestAnimationFrame(loop);};
    $('#ball-pause').onclick=pause;$('#ball-abandon').onclick=()=>s.finish(null);$('#ball-shoot').onclick=shot;
    if(assist)$('#ball-signal').onclick=()=>{if(paused||used)return;used=true;boost=true;$('#ball-signal').disabled=true;s.el.classList.add('ball-assist');$('#ball-feedback').textContent='赵程已经站稳。这一次落点放宽，照你们的暗号投。';};
    s.pause=pause;s.key=e=>{if(e.repeat)return;if(e.key==='Escape'){e.preventDefault();pause();}else if(e.code==='Space'){e.preventDefault();shot();}};
    function loop(now){
      if(document.hidden){pause();return;}
      const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
      if(locked){
        cooldown-=dt;
        if(cooldown<=0){
          locked=false;s.el.classList.remove('ball-hit','ball-miss');
          if(shots===3){s.finish({hits,shots});return;}
          const shoot=$('#ball-shoot'),start=$('#ball-start');
          shoot.disabled=false;
          if(document.activeElement===start||document.activeElement===document.body)shoot.focus();
        }
      }else{
        time+=dt;dot.style.left=((time%1.4)/1.4*100)+'%';
      }
      frame=requestAnimationFrame(loop);
    }
    s.clean.push(()=>cancelAnimationFrame(frame));
  }
  return {get busy(){return !!current;},get motionEnabled(){return motionOn;},setPeriod(value){period=value;},setMotion,dialogue,objectScene,cg,basketball,running:(done,options)=>mini('running',done,options),phone:(done,options)=>mini('phone-game',done,options)};
})();
