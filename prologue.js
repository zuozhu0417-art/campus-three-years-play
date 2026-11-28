/* Checkpoints are separate from the campaign save until the final handoff. */
window.CampusPrologue=(()=>{
  const storage=window.CampusMorningCheckpoint,{key}=storage;
  const {scenes,objects,packing,greetings,lesson,seats}=window.CampusPrologueStory;
  const classScenes=['greet','arrival','classroom','lesson','chapter'];
  const E=window.CampusExperience;
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const gender=value=>['female','male'].includes(value)?value:null;
  const name=value=>String(value??'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,10);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let active=false;

  function read(base=storage.snapshot()){
    try{
      const d=JSON.parse(base.raw);
      if(d?.version!==1||typeof d.token!=='string'||d.token===base.completed||!Object.hasOwn(scenes,d.scene)||
        !Number.isInteger(d.seed)||d.seed<0||d.seed>4294967295)return null;
      const profile={gender:gender(d.profile?.gender),name:name(d.profile?.name)};
      if(!['wake','desk','mirror'].includes(d.scene)&&!profile.gender)return null;
      const needsSeat=classScenes.includes(d.scene)&&!seats.valid(d.seat);
      return {version:1,revision:Number.isSafeInteger(d.revision)&&d.revision>=0?d.revision:0,
        token:d.token,seed:d.seed,scene:needsSeat?'seating':d.scene,profile,
        seat:seats.valid(d.seat)?d.seat:null,
        afterSeat:needsSeat?d.scene:classScenes.includes(d.afterSeat)?d.afterSeat:null,
        seen:[...new Set(Array.isArray(d.seen)?d.seen.filter(id=>Object.hasOwn(objects,id)):[])],
        greeting:Object.hasOwn(greetings,d.greeting)?d.greeting:null,
        arrival:['help','joke'].includes(d.arrival)?d.arrival:null};
    }catch{return null;}
  }
  const fresh=seed=>({version:1,revision:0,token:crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16)).join('-'),
    seed,scene:'wake',profile:{gender:null,name:''},seat:null,afterSeat:null,seen:[],greeting:null,arrival:null});
  function archive(draft){
    try{localStorage.setItem(key+'-replay',JSON.stringify({seed:draft.seed,profile:draft.profile,seat:draft.seat}));}catch{}
  }
  function recollection(){
    try{
      const record=JSON.parse(localStorage.getItem(key+'-replay'));
      if(!Number.isInteger(record?.seed)||record.seed<0||record.seed>4294967295||!gender(record.profile?.gender))return null;
      return {seed:record.seed,seat:seats.valid(record.seat)?record.seat:null,profile:{gender:record.profile.gender,name:name(record.profile.name)||'你'}};
    }catch{return null;}
  }
  const image=id=>'assets/prologue-'+id+'.jpg';
  const reflection=id=>'assets/prologue-mirror-'+id+'.webp';

  function sound(){
    let ctx,bed,noise,alarm,output;
    const enabled=()=>window.CampusSfx.enabled&&!document.hidden;
    function start(){
      if(!enabled())return false;
      try{
        if(!ctx){
          ctx=new (window.AudioContext||window.webkitAudioContext)();
          noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
          const stream=noise.getChannelData(0);
          let last=0;
          for(let i=0;i<stream.length;i++){last=(last+Math.random()*.032-.016)/1.02;stream[i]=last*3;}
          output=ctx.createGain();output.gain.value=.65;output.connect(ctx.destination);
        }
        if(ctx.state==='suspended')ctx.resume().catch(()=>{});
        return true;
      }catch{return false;}
    }
    function birdOrTone(at,freq,duration,volume,type='sine',end=freq){
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type=type;osc.frequency.setValueAtTime(freq,at);osc.frequency.exponentialRampToValueAtTime(end,at+duration);
      gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(volume,at+.015);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
      osc.connect(gain);gain.connect(output);osc.start(at);osc.stop(at+duration);
    }
    function rustle(at,duration,volume,frequency,loop=false){
      const buffer=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
      filter.type='lowpass';filter.frequency.value=frequency;buffer.buffer=noise;buffer.loop=loop;
      buffer.connect(filter);filter.connect(gain);gain.connect(output);
      gain.gain.setValueAtTime(loop?volume:.0001,at);
      if(!loop){gain.gain.exponentialRampToValueAtTime(volume,at+.014);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);}
      buffer.start(at,Math.random());if(!loop)buffer.stop(at+duration);
      return buffer;
    }
    function stopAlarm(){clearInterval(alarm);alarm=null;}
    function stop(){
      stopAlarm();
      if(bed){bed.stop();bed=null;}
      if(ctx&&output)output.gain.value=0;
    }
    function scene(id,ring=false,cue=null){
      stop();
      if(!start())return;
      output.gain.value=.65;
      const outside=['street','gate','hall'].includes(id);
      bed=rustle(ctx.currentTime,.2,outside?.13:.075,outside?960:390,true);
      const now=ctx.currentTime;
      if(outside){birdOrTone(now+.5,1500,.12,.009,'sine',2530);birdOrTone(now+.74,2280,.09,.006,'sine',1870);}
      if(cue==='steps')for(let i=0;i<4;i++)rustle(now+.1+i*.41,.2,.18,270);
      if(cue==='bell')for(let i=0;i<3;i++)birdOrTone(now+i*.23,880+i*100,.55,.054,'triangle');
      if(ring){
        const chime=()=>{if(!enabled())return;const t=ctx.currentTime;for(let i=0;i<3;i++)birdOrTone(t+.17*i,1020,.115,.043,'triangle');};
        chime();alarm=setInterval(chime,1400);
      }
    }
    return {scene,stopAlarm,stop,close(){stop();ctx?.close().catch(()=>{});},pack(){if(start())rustle(ctx.currentTime,.24,.16,1750);}};
  }

  function start(draft,{replay=false,base,growth,arrival,onFinish,onHandoff,onExit,onReload}){
    if(active||E.busy)return;
    active=true;
    const audio=sound(), historyLog=[];
    const session=replay?null:storage.open(draft,base);
    let seatSelection=draft.seat??seats.default;
    const game=document.querySelector('#game'),title=document.querySelector('#title-screen'),play=document.querySelector('#play-screen');
    const previous=document.activeElement,previousInert=[title.inert,play.inert];
    title.inert=true;play.inert=true;game.classList.add('morning-active');
    document.dispatchEvent(new Event('campus-morning-change'));
    const el=document.createElement('section');
    el.className='experience morning';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','开学那天');
    el.innerHTML=`
      <div class="morning-backplate" aria-hidden="true"></div><div class="morning-view"><img alt=""><span class="morning-chalk" aria-hidden="true">欢迎新同学</span><div class="morning-hotspots"></div></div>
      <div class="morning-light" aria-hidden="true"></div><div class="morning-lids" aria-hidden="true"></div>
      <header class="morning-edge"><div class="morning-clock"><time></time><span></span></div><div class="morning-tools"></div></header>
      <div class="morning-dock"><div class="morning-copy" aria-live="polite"></div><div class="morning-actions"></div><p class="morning-hint" role="status" hidden></p></div>
      <div class="morning-layer" hidden></div>`;
    const root=document.querySelector('#overlay-root');
    const underneath=[...root.children].map(node=>[node,node.inert]);
    underneath.forEach(([node])=>node.inert=true);
    root.append(el);
    const $=selector=>el.querySelector(selector);
    const view=$('.morning-view'),photo=$('.morning-view img'),dock=$('.morning-dock'),tools=$('.morning-tools'),layer=$('.morning-layer');
    const menus={
      bag:()=>['书包',`<ul>${packing.filter(id=>draft.seen.includes(id)).map(id=>'<li>'+objects[id].label+'</li>').join('')}</ul>`],
      stats:()=>['写在扉页上',statMarkup(false)],
      window:()=>['窗外',`<img src="${image('window')}" alt="天光越过居民楼"><p>${objects.window.copy}</p>`],
      map:()=>['校门旁的导览图',`<div class="morning-map" aria-label="校门朝北通往教学楼，西侧操场，东侧食堂"><strong>教学楼<small>二层 · 高一（六）班</small></strong><span>操场</span><span>食堂</span><small>校门</small></div>${draft.scene==='gate'?'<button type="button" data-act="map-walk">去教学楼二层</button>':''}`],
      roster:()=>['高一（六）班',`<ul><li>${esc(draft.profile.name)}</li><li>赵程</li><li>林遥</li></ul><p>名单底下写着：领书后请签名。</p>`],
      tasks:()=>['刚记下的事','<ul><li>午饭前 · 在领书表上签名</li><li>放学前 · 看值日表，找韩老师领抹布</li><li>翻开本子 · 写下这周的打算</li></ul>'],
      audio:()=>['声音与动态',`<button type="button" data-act="sound">环境音 ${window.CampusSfx.enabled?'开启':'关闭'}</button><button type="button" data-act="motion">动态画面 ${E.motionEnabled?'开启':'关闭'}</button>`]
    };
    let hintTimer,sceneTimer,focusBack,openPanel=null;
    let busy=false,blocked=false,pendingName;
    const animated=()=>E.motionEnabled&&!reduced.matches;

    function showFailure(result,retry){
      blocked=true;
      audio.stop();
      const changed=result.reason==='conflict';
      layer.innerHTML=`<section class="morning-sheet morning-recovery" role="alert" aria-labelledby="morning-recovery-title">
        <h2 id="morning-recovery-title">${changed?'另一标签页更新了进度':'这个检查点暂时没能保存'}</h2>
        <p>${changed?'已保留较新的记录。重新载入后，可从最新进度继续。':'之前保存的进度还在。可以重试这一步，也可以先回主界面。'}</p>
        <button type="button" data-act="${changed?'reload':'retry'}">${changed?'重新载入最新进度':'重试保存'}</button>
        <button type="button" data-act="exit">回主界面</button></section>`;
      layer.hidden=false;dock.inert=true;tools.inert=true;view.inert=true;
      layer.querySelector('[data-act=retry]')?.addEventListener('click',()=>{
        blocked=false;closeMenu();retry();
      },{once:true});
      layer.querySelector('button').focus({preventScroll:true});
    }

    async function execute(write,after){
      if(busy||blocked||!el.isConnected)return false;
      busy=true;
      const result=await write();
      busy=false;
      if(!el.isConnected)return false;
      if(!result.ok){showFailure(result,()=>execute(write,after));return false;}
      after?.();
      flushName();
      return true;
    }

    function checkpoint(edit,after){
      const next=structuredClone(draft);edit(next);
      return execute(()=>session?.put(next)??{ok:true},()=>{
        Object.assign(draft,next);
        after?.();
      });
    }

    function flushName(){
      if(busy||blocked||pendingName===undefined||draft.scene!=='mirror')return;
      const value=pendingName;
      pendingName=undefined;
      if(value!==draft.profile.name)checkpoint(next=>{next.profile.name=value;});
    }
    function statMarkup(animate){
      const stats=[['理解力','aptitude'],['体能','body'],['人缘','social']];
      const strength=[...stats].sort((a,b)=>growth[b[1]]-growth[a[1]])[0][1];
      const self={aptitude:'你习惯把没听懂的地方圈起来，回头从那一行接着看。',body:'你爬到六楼也很少停下来。走快了，常常得在前面等人。',social:'遇见没说过话的人，你总能先找一句日常的话开口。'};
      return `<dl class="morning-stats">${stats.map(([label,id])=>`<div><dt>${label}</dt><dd data-start-value="${animate?Math.round(growth[id]):''}">${Math.round(growth[id])}</dd></div>`).join('')}</dl><p>${self[strength]}</p>`;
    }
    function updateMotion(){el.classList.toggle('still',!animated());}
    function sceneSound(cue){audio.scene(draft.scene,draft.scene==='wake'&&!draft.seen.includes('alarm'),cue);}
    function visibility(){if(document.hidden)audio.stop();else sceneSound();}
    function release(callback){
      clearTimeout(hintTimer);clearTimeout(sceneTimer);audio.close();
      document.removeEventListener('visibilitychange',visibility);document.removeEventListener('campus-motion-change',updateMotion);reduced.removeEventListener('change',updateMotion);
      game.classList.remove('morning-active');title.inert=previousInert[0];play.inert=previousInert[1];el.remove();active=false;
      document.dispatchEvent(new Event('campus-morning-change'));
      underneath.forEach(([node,inert])=>node.inert=inert);
      if(previous?.isConnected)previous.focus({preventScroll:true});
      callback?.(draft);
    }
    function resetHint(){
      clearTimeout(hintTimer);
      const hint=$('.morning-hint');
      hint.textContent='';hint.hidden=true;
      const message=scenes[draft.scene].hint;
      if(message)hintTimer=setTimeout(()=>{hint.textContent=message;hint.hidden=false;},10500);
    }
    function openMenu(id,focus=true){
      if(focus)focusBack=document.activeElement;
      openPanel=id;
      const [title,body]=menus[id]();
      layer.innerHTML=`<section class="morning-sheet" aria-label="${title}"><h2>${title}</h2>${body}<button type="button" data-act="close">合上</button></section>`;
      layer.hidden=false;dock.inert=true;tools.inert=true;view.inert=true;
      if(focus)layer.querySelector('button').focus();
    }
    function closeMenu(){
      openPanel=null;layer.hidden=true;dock.inert=false;tools.inert=false;view.inert=false;
      focusBack?.focus({preventScroll:true});resetHint();
    }
    const button=(act,label,attrs='')=>`<button type="button" data-act="${act}" ${attrs}>${label}</button>`;
    function paintTools(){
      const access=[['bag','书包',packing.some(id=>draft.seen.includes(id))],['stats','扉页',draft.profile.gender&&draft.scene!=='mirror'],['map','导览',draft.seen.includes('map')],['tasks','本子',draft.scene==='chapter']];
      tools.innerHTML=access.filter(([, ,ok])=>ok).map(([id,label])=>button(id,label)).join('')+button('audio','设置')+button('exit',replay?'结束回看':'回主界面');
    }
    function change(id,edit=()=>{}){
      if(!Object.hasOwn(scenes,id))return;
      return checkpoint(next=>{next.scene=id;edit(next);},()=>{paint();sceneSound(scenes[id].sound);});
    }
    function confirmIdentity(form){
      if(!['female','male'].includes(draft.profile.gender))return;
      const selectedName=name(form.elements.player.value)||'你';
      change('street',next=>{
        next.profile.name=selectedName;
      })?.then(ok=>{if(ok)window.CampusCharacters.setProfile(draft.profile);});
    }
    function finish(){
      if(replay){release(onExit);return;}
      execute(()=>session.finish(()=>onFinish(draft)),()=>{
        release();
        onHandoff(draft);
      });
    }
    function paintCopy(copy){
      const scene=scenes[draft.scene];
      const seated=draft.scene==='greet'&&seats.valid(draft.seat)?seats.info(draft.seat):null;
      const nextCopy=seated?(seated.neighbor?`${seated.neighbor}把凳子往${seated.neighborSide==='左边'?'左':'右'}挪了挪。你把书包夹在两条椅腿之间。`:'你把书包放到脚边。邻座还空着，有人从过道走过来。'):scene.thought;
      $('.morning-copy').innerHTML=(scene.speaker&&!copy?`<small>${scene.speaker}</small>`:'')+`<p>${esc(copy||nextCopy||'')}</p>`;
    }
    function paintItems(){
      const {items=[],action,next}=scenes[draft.scene];
      const target=items.map(id=>{
        const o=objects[id],seen=draft.seen.includes(id);
        return {id,o,seen,shown:!(id==='alarm'&&seen)};
      }).filter(entry=>entry.shown);
      $('.morning-hotspots').innerHTML=target.map(({id,o,seen})=>button('item',`<span>${o.label}</span>`,`data-item="${id}" style="--x:${o.x}%;--y:${o.y}%" aria-label="${o.label}" tabindex="-1" ${seen?'data-seen':''}`)).join('');
      const incomplete=packing.some(id=>!draft.seen.includes(id));
      const alternate=draft.scene==='wake'&&!draft.seen.includes('alarm')?'按掉闹钟，坐起来':draft.scene==='desk'&&incomplete?'把剩下的东西收好':action;
      $('.morning-actions').innerHTML=`<div class="morning-item-list">${target.filter(({id})=>id!=='alarm').map(({id,o,seen})=>button('item',o.label,`data-item="${id}" ${seen?'data-seen':''}`)).join('')}</div>`+
        (action&&Object.hasOwn(scenes,next)?button('next',alternate,'class="morning-next" data-start-focus'):'');
    }
    function actItem(id){
      const object=objects[id];
      if(!scenes[draft.scene].items?.includes(id))return;
      if(draft.seen.includes(id)){showItem(id,object);return;}
      checkpoint(next=>next.seen.push(id),()=>showItem(id,object));
    }
    function showItem(id,object){
      if(id==='alarm')audio.stopAlarm();
      if(packing.includes(id))audio.pack();
      paintCopy(object.copy);
      const fromList=document.activeElement.closest('.morning-item-list');
      paintItems();paintTools();resetHint();
      const selector=id==='alarm'?'[data-act=next]':`.${fromList?'morning-item-list':'morning-hotspots'} [data-item=${id}]`;
      const control=$(selector);
      control?.focus({preventScroll:true});
      if(animated()&&packing.includes(id))control?.animate([{opacity:.4,translate:'0 -4px'},{opacity:1,translate:'none'}],{duration:350,easing:'ease-out'});
      if(['window','map','roster'].includes(id))openMenu(id);
    }
    function playScene(kind){
      const leave=()=>release(onExit);
      const config={title:'开学那天',scene:'prologue-'+scenes[draft.scene].image,historyLog,cinematic:true,onLeave:leave};
      const next=scenes[draft.scene].next;
      if(kind==='greeting'){
        if(draft.greeting){
          E.dialogue({...config,lines:[{who:'zhaocheng',text:greetings[draft.greeting].reply}]},()=>change(next));
          return;
        }
        E.dialogue({...config,lines:[{who:'zhaocheng',mood:'smile',text:'你好，你也是这个班的吗？'}],
          choices:Object.entries(greetings).map(([id,value])=>({id:'morning-greet-'+id,text:value.text,value:id}))},id=>{
          checkpoint(next=>{next.greeting=id;},()=>{
            E.dialogue({...config,lines:[{who:'zhaocheng',text:greetings[id].reply}]},()=>change(next));
          });
        });
      }
      if(kind==='arrival')arrival(draft,historyLog,checkpoint,()=>change(next),leave);
      if(kind==='lesson')E.dialogue({...config,lines:lesson},()=>change(next));
    }
    function selectSeat(id){
      if(!seats.valid(id))return;
      seatSelection=id;
      for(const button of el.querySelectorAll('[data-seat]'))button.setAttribute('aria-pressed',String(Number(button.dataset.seat)===id));
      const seat=seats.info(id);
      $('#morning-seat-number').textContent=`第 ${seat.row} 排第 ${seat.column} 列 · ${seat.side}`;
      $('#morning-seat-neighbor').textContent=seat.neighbor?`${seat.neighbor}坐在你${seat.neighborSide}。`:'旁边有空位，待会儿会有人坐过来。';
    }

    function paintSeats(){
      $('.morning-actions').innerHTML=`<section class="morning-seat-chart" aria-label="高一六班座位表">
        <div class="morning-seat-map"><p>讲台 <span>·</span> 左边靠窗 <small>· 上下滑看后排</small></p>
          <div class="morning-seat-grid" role="group" aria-label="可选座位">${Array.from({length:44},(_,id)=>{
            const label=seats.occupied[id]||String(id%6+1),pos=seats.info(id);
            return button('seat-select',label,`data-seat="${id}" aria-pressed="false" aria-label="第${pos.row}排第${pos.column}列${seats.occupied[id]||''}" ${seats.valid(id)?'':'disabled'}`);
          }).join('')}</div></div>
        <div class="morning-seat-summary" aria-live="polite"><strong id="morning-seat-number"></strong><p id="morning-seat-neighbor"></p>
          <button type="button" class="morning-next" id="morning-seat-confirm" data-act="seat-confirm" data-start-focus>在这里放下书包</button>
        </div></section>`;
      selectSeat(seatSelection);
      const grid=$('.morning-seat-grid'),current=grid.querySelector('[data-seat="'+seatSelection+'"]');
      if(current)grid.scrollTop=Math.max(0,current.getBoundingClientRect().bottom-grid.getBoundingClientRect().bottom);
    }

    function paintBackdrop(){
      const scene=scenes[draft.scene];
      const chosen=scene.kind==='identity'&&gender(draft.profile.gender);
      const src=chosen?reflection(chosen):image(scene.image);
      photo.src=src;
      $('.morning-backplate').style.backgroundImage=`url("${src}")`;
    }
    function paint(){
      const s=scenes[draft.scene];
      const firstImage=!photo.hasAttribute('src');
      el.dataset.morningScene=draft.scene;
      el.dataset.waking=String(firstImage&&draft.scene==='wake'&&!draft.seen.includes('alarm'));
      el.dataset.chapter=String(s.kind==='chapter');
      paintBackdrop();
      $('time').textContent=s.time||'';$('.morning-clock span').textContent=s.place;
      paintTools();paintCopy();paintItems();resetHint();
      if(s.kind==='identity'){
        $('.morning-actions').innerHTML=`<form class="morning-identity"><div class="morning-name"><div class="morning-genders" role="group" aria-label="主角身份">${['female','male'].map(id=>button('gender',id==='female'?'女生':'男生',`data-gender="${id}" aria-pressed="${draft.profile.gender===id}"`)).join('')}</div><label>姓名 <input name="player" maxlength="10" autocomplete="off" placeholder="你" value="${esc(draft.profile.name)}"></label></div><div class="morning-origin">${statMarkup(true)}</div><button type="submit" class="morning-next" ${draft.profile.gender?'':'disabled'}>把本子放进书包</button></form>`;
        if(animated())$('.morning-identity').querySelectorAll('[data-start-value]').forEach(node=>{
          const value=Number(node.dataset.startValue),t0=performance.now();
          function tick(t){if(!node.isConnected)return;const p=Math.min(1,(t-t0)/580);node.textContent=Math.round(value*(1-(1-p)**3));if(p<1&&animated())requestAnimationFrame(tick);else node.textContent=value;}
          requestAnimationFrame(tick);
        });
      }
      if(s.kind==='seating')paintSeats();
      if(s.kind==='chapter'){
        $('.morning-copy').innerHTML='<p>下课铃响了。有人拿起饭卡，有人还在给课本写名字。</p><h1>第一章 · 九月的第一课</h1>';
        $('.morning-actions').innerHTML=button('finish',replay?'合上回忆':'听见下课铃','class="morning-next" data-start-focus');
      }
      const dialogue=['greeting','arrival','lesson'].includes(s.kind);
      if(dialogue){
        clearTimeout(sceneTimer);
        sceneTimer=setTimeout(()=>{if(el.isConnected)playScene(s.kind);},animated()?330:0);
      }else queueMicrotask(()=>($('[data-start-focus]')||$('form button'))?.focus({preventScroll:true}));
      const next=scenes[s.next];
      if(next&&next.image!==s.image)new Image().src=image(next.image);
      if(s.kind==='identity'||next?.kind==='identity'){
        for(const id of ['female','male'])new Image().src=reflection(id);
      }
    }
    function next(){
      const scene=scenes[draft.scene];
      if(!scene.action||!Object.hasOwn(scenes,scene.next))return;
      if(draft.scene==='wake'&&!draft.seen.includes('alarm')){
        change(scene.next,next=>next.seen.push('alarm'));return;
      }
      if(draft.scene==='desk'){
        const remaining=packing.filter(id=>!draft.seen.includes(id));
        if(remaining.length){
          checkpoint(next=>next.seen.push(...remaining),()=>{
            audio.pack();paintItems();paintTools();
            paintCopy('你把桌上剩下的东西拢进书包。拉链合上了。');
            $('[data-act=next]').focus({preventScroll:true});resetHint();
          });return;
        }
      }
      change(scenes[draft.scene].next);
    }
    el.addEventListener('submit',event=>{event.preventDefault();confirmIdentity(event.target);});
    el.addEventListener('input',event=>{
      if(event.target.name!=='player')return;
      pendingName=name(event.target.value);flushName();
    });
    el.addEventListener('click',event=>{
      const target=event.target.closest('button[data-act]');
      if(!target)return;
      const act=target.dataset.act;
      if(busy||E.busy)return;
      if(act==='exit'){release(onExit);return;}
      if(act==='reload'){release(onReload);return;}
      if(blocked)return;
      if(act==='seat-select'){selectSeat(Number(target.dataset.seat));return;}
      if(act==='seat-confirm'){
        if(draft.scene==='seating'&&seats.valid(seatSelection)){
          change(draft.afterSeat||scenes.seating.next,next=>{next.seat=seatSelection;next.afterSeat=null;});
        }
        return;
      }
      if(act==='next'){next();return;}
      if(act==='finish'){finish();return;}
      if(act==='item'){actItem(target.dataset.item);return;}
      if(act==='gender'){
        if(draft.profile.gender===target.dataset.gender)return;
        checkpoint(next=>{next.profile.gender=gender(target.dataset.gender);},()=>{
          paintBackdrop();el.querySelectorAll('[data-gender]').forEach(b=>b.setAttribute('aria-pressed',String(b===target)));
          $('button[type=submit]').disabled=false;
        });
        return;
      }
      if(act==='close'){closeMenu();return;}
      if(act==='map-walk'){closeMenu();change('hall');return;}
      if(act==='sound'||act==='motion'){
        if(act==='sound'){window.CampusSfx.set(!window.CampusSfx.enabled);sceneSound();}
        else E.setMotion(!E.motionEnabled);
        openMenu('audio',false);$('[data-act='+act+']').focus();return;
      }
      if(Object.hasOwn(menus,act))openMenu(act);
    });
    el.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&openPanel){event.preventDefault();closeMenu();}
      if(event.key!=='Tab')return;
      const focusable=[...el.querySelectorAll('button:not(:disabled),input')].filter(x=>x.getClientRects().length&&!x.closest('[inert],[hidden]'));
      const edge=event.shiftKey?focusable.at(0):focusable.at(-1);
      if(document.activeElement===edge){event.preventDefault();(event.shiftKey?focusable.at(-1):focusable.at(0))?.focus();}
    });
    updateMotion();
    document.addEventListener('visibilitychange',visibility);document.addEventListener('campus-motion-change',updateMotion);reduced.addEventListener('change',updateMotion);
    execute(()=>session?.start(draft)??{ok:true},()=>{paint();sceneSound(scenes[draft.scene].sound);});
  }
  return {read,fresh,start,greetings,archive,recollection};
})();
