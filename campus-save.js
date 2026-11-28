/* A save is decoded without writing to storage. The store protects the bytes it replaces. */
window.CampusSave=(()=>{
  const KEY='campus-three-years-portraits-v3';
  const LEGACY=['campus-three-years-dynamic-v2','campus-three-years-chapter1-v1'];
  const RECOVERY=KEY+'-recovery';
  const MAX_BYTES=2*1024*1024;
  const content=window.CAMPUS_CONTENT;
  const G=window.CampusGrowth;
  const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
  const integer=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
  const strings=value=>Array.isArray(value)&&value.every(x=>typeof x==='string');
  const number=Number.isFinite;
  const invalid=message=>{throw new Error(message);};

  function checkTree(data){
    const queue=[[data,0]];
    let count=0;
    while(queue.length){
      const [value,depth]=queue.pop();
      if(++count>85000||depth>18)invalid('进度文件的结构超出允许的范围。');
      if(typeof value==='string'&&value.length>12000)invalid('进度文件有过长的文字字段。');
      if(typeof value==='number'&&!number(value))invalid('进度文件包含无效数值。');
      if(value&&typeof value==='object')for(const [key,child] of Object.entries(value)){
        if(['__proto__','prototype','constructor'].includes(key))invalid('进度文件包含不支持的字段。');
        queue.push([child,depth+1]);
      }
    }
  }
  function requireArray(value,label,check,repairs){
    if(value==null){repairs.push(label);return [];}
    if(!Array.isArray(value)||!value.every(check))invalid(label+'的数据格式不正确。');
    return value;
  }
  function checkGrowth(state,version,repairs){
    const g=state.growth;
    if(g==null){
      if(version===8)repairs.push('成长档案');
      G.ensure(state);return;
    }
    if(!object(g)||!integer(g.seed,0,4294967295)||!integer(g.week,0,content.weeks.length)||!integer(g.slots,3,6)||!integer(g.focus,0,5)||
      !['aptitude','body','social','stress','reliable','duty'].every(k=>number(g[k])&&g[k]>=0&&g[k]<=100)||
      typeof g.role!=='string'||!Array.isArray(g.mastery)||g.mastery.length!==6||!g.mastery.every(n=>number(n)&&n>=0&&n<=100)){
      invalid('成长档案的数据格式不正确。');
    }
    g.schoolDone=requireArray(g.schoolDone,'课堂完成清单',x=>typeof x==='string',repairs);
    g.records=requireArray(g.records,'课堂记录',x=>object(x)&&integer(x.week,1,content.weeks.length)&&typeof x.id==='string',repairs);
    g.contactWeeks=requireArray(g.contactWeeks,'相处周数',x=>integer(x,1,content.weeks.length),repairs);
    if(g.studyRoutine!=null&&(!Array.isArray(g.studyRoutine)||g.studyRoutine.length!==2||
      !g.studyRoutine.every(x=>integer(x,0,3))||g.studyRoutine[0]===g.studyRoutine[1]))invalid('晚自习顺序的数据格式不正确。');
    g.reports=requireArray(g.reports,'成绩单',x=>object(x)&&integer(x.week,1,content.weeks.length)&&integer(x.rank,1,44)&&
      typeof x.title==='string'&&Array.isArray(x.rows)&&x.rows.length===44&&x.rows.every(row=>object(row)&&
        typeof row.id==='string'&&typeof row.name==='string'&&integer(row.rank,1,44)&&integer(row.total,0,900)&&
        Array.isArray(row.scores)&&row.scores.length===6&&row.scores.every(score=>integer(score,0,150))),repairs);
    // Old versions can have one of these lists omitted while the other still records the action.
    const ids=g.records.filter(r=>r.week===g.week&&r.id!=='settled').map(r=>r.id);
    const knownSchool=['lesson','study','duty','sport','incident','examPrep'];
    g.schoolDone=[...new Set([...g.schoolDone,...ids.filter(id=>knownSchool.includes(id))])];
  }
  function checkWeekend(value,week){
    if(value==null)return;
    if(value.wallet!=null&&!integer(value.wallet,0,9999))invalid('周末的零用钱格式不正确。');
    const record=x=>object(x)&&integer(x.week,1,content.weeks.length)&&typeof x.text==='string';
    if(value.ledger!=null&&(!Array.isArray(value.ledger)||!value.ledger.every(x=>record(x)&&number(x.amount))))invalid('零钱小账格式不正确。');
    if(value.letters!=null&&(!Array.isArray(value.letters)||!value.letters.every(record)))invalid('周末信件格式不正确。');
    if(value.counts!=null&&(!object(value.counts)||!Object.values(value.counts).every(x=>integer(x,0,60))))invalid('周末活动次数格式不正确。');
    const slot=value.current;
    if(slot==null)return;
    if(!object(slot)||!integer(slot.week,1,content.weeks.length)||!integer(slot.day,0,1)||!integer(slot.remaining,0,2)||
      typeof slot.started!=='boolean'||typeof slot.finished!=='boolean'||!Array.isArray(slot.days)||
      slot.days.length!==2||!slot.days.every(day=>strings(day)&&day.length<=2)||
      slot.finished&&(!slot.started||slot.day!==1)||slot.pending&&(slot.week!==week||!slot.started||slot.finished)){
      invalid('周末时段记录的格式不正确。');
    }
  }
  function decode(raw){
    if(typeof raw!=='string'||raw.length>MAX_BYTES)invalid('请选择不超过 2 MB 的 JSON 进度文件。');
    let data;
    try{data=JSON.parse(raw);}catch{invalid('文件不是有效的 JSON。');}
    checkTree(data);
    if(!object(data)||!integer(data.version,1,8))invalid('这份进度的存档版本无法读取。');
    const d=data,version=d.version,repairs=[];
    if(!integer(d.week,1,content.weeks.length)||!Object.hasOwn(content.places,d.place)||!integer(d.remaining,0,6)||
      !['study','friend','warm','family','energy'].every(k=>number(d[k])&&d[k]>=0)||typeof d.ended!=='boolean'){
      invalid('周数、地点或基础进度的数据格式不正确。');
    }
    d.done=requireArray(d.done,'已完成行动',x=>typeof x==='string',repairs);
    const entry=x=>object(x)&&integer(x.week,1,content.weeks.length)&&typeof x.text==='string';
    d.memories=requireArray(d.memories,'回忆',entry,repairs);
    d.diaries=requireArray(d.diaries,'日记',entry,repairs);
    d.seat??=null;d.plan??=null;
    if(d.seat!==null&&!integer(d.seat,0,43))invalid('教室座位的数据格式不正确。');
    if(d.plan!==null&&(!strings(d.plan)||!integer(d.plan.length,3,6)||!d.plan.every(x=>['study','friend','rest'].includes(x))))invalid('周计划的数据格式不正确。');
    if(d.profile!=null&&(!object(d.profile)||(d.profile.gender!=null&&!['male','female'].includes(d.profile.gender))||
      (d.profile.name!=null&&typeof d.profile.name!=='string')))invalid('主角资料的数据格式不正确。');
    d.profile={gender:d.profile?.gender??null,name:d.profile?.name?.trim().slice(0,10)||'你'};
    for(const key of ['october','year','rhythm','weekend','holiday','reader','daybook','weekday','prologue','firstDay']){
      if(d[key]!=null&&!object(d[key]))invalid('进度中的章节记录格式不正确。');
    }
    const oldOctober=d.october??{};
    d.october={...window.CampusOctober.initial(),...oldOctober};
    if(!['undecided','closer','friends'].includes(d.october.mode))d.october.mode='undecided';
    for(const key of ['introPending','seatBreak','poster','milk','sportsPhoto','metAzhe','tasteShared'])d.october[key]=d.october[key]===true;
    if(!oldOctober.tasteShared)d.october.tasteShared=d.memories.some(x=>x.text.includes('和他们坐在一起'));
    const B=window.CampusBalance;
    checkGrowth(d,version,repairs);
    if(d.week===4&&d.ended&&!d.october.exam&&integer(d.seat,0,43)){
      const report=d.growth.reports.find(row=>row.week===4);
      const fallback=version<6?G.clamp(Math.round(29-d.study*1.15+(d.energy<35?4:d.energy<50?2:0)),1,44):B.rank(d.study,d.energy);
      d.october.exam={rank:report?.rank??fallback,oldSeat:d.seat,energy:d.energy};
      if(version>=6)repairs.push('月考座位记录');
    }
    const exam=d.october.exam;
    if(exam!=null&&(!object(exam)||!integer(exam.rank,1,44)||!integer(exam.oldSeat,0,43)||
      (exam.newSeat!=null&&exam.newSeat!==exam.rank-1)||(exam.energy!=null&&!number(exam.energy))))invalid('月考记录的数据格式不正确。');
    if((d.week>4||d.week===4&&d.ended)&&!exam)invalid('这份进度缺少进入十月所需的月考记录。');
    if(exam)exam.newSeat=exam.rank-1;
    d.energy=G.clamp(d.energy);
    B.migrate(d,version);
    d.year=window.CampusYearOne.normalize(d.year,d);
    checkWeekend(d.weekend,d.week);
    const pending=d.weekend?.current?.pending;
    const speakers=['narrator','you','teacher','linyao','zhaocheng','azhe','mother','father','chenyu','qiaosui','zhouyan'];
    if(pending!=null&&(!object(pending)||typeof pending.title!=='string'||!Array.isArray(pending.lines)||
      !pending.lines.every(line=>object(line)&&typeof line.text==='string'&&speakers.includes(line.who??'narrator'))||
      (pending.cg!=null&&typeof pending.cg!=='string')))invalid('周末待播放的记录格式不正确。');
    d.weekend=window.CampusWeekend.normalize(d.weekend,d.week);
    if(d.weekend.current.pending){
      const {title,detail,scene,cg,newUnlocks,lines,cinematic}=pending;
      d.weekend.current.pending={title,detail:typeof detail==='string'?detail:'',scene:typeof scene==='string'?scene:null,cg,cinematic:cinematic===true,newUnlocks:strings(newUnlocks)?newUnlocks:[],
        lines:lines.map(({id,who,text,mood,channel})=>({id,who,text,mood,channel}))};
    }
    if(d.holiday?.active&&!window.CampusHoliday.valid(d))invalid('假期记录的位置或行动数据不正确。');
    for(const key of ['fitness','caught'])d[key]=number(d[key])&&d[key]>=0?d[key]:0;
    d.cgSeen=requireArray(d.cgSeen,'已解锁回忆',x=>typeof x==='string',[]);
    if(Object.hasOwn(d,'daybook'))d.daybook=window.CampusDaybook.normalize(d.daybook);
    if(Object.hasOwn(d,'weekday'))d.weekday=window.CampusWeekdays.normalize(d.weekday);
    d.version=8;
    return {state:d,version,repairs};
  }

  function open(){
    let primary=null,protectedKey=null,broken=null;
    function load(){
      try{
        const storage=window.localStorage;
        primary=storage.getItem(KEY);
        for(const key of [KEY,RECOVERY,KEY+'-before-import-v1',KEY+'-before-new-v12',...LEGACY,KEY+'-before-growth-v16']){
          const raw=key===KEY?primary:storage.getItem(key);
          if(raw===null)continue;
          try{
            const decoded=decode(raw);
            const migrated=decoded.version<8;
            protectedKey=broken?KEY+'-recovery-original':migrated?KEY+'-before-growth-v16':
              decoded.repairs.length?KEY+'-recovery-original':null;
            const notice=broken?'已找到可继续的备份。原始进度会另存保留。':decoded.repairs.length?
              '已修复可恢复的字段：'+decoded.repairs.join('、')+'。':null;
            return {...decoded,notice};
          }catch(error){broken??=error.message;}
        }
        return {state:null,notice:broken?'本机进度无法读取：'+broken+' 可以在设置里导入备份。':null};
      }catch{return {state:null,notice:'浏览器暂时无法读取本机进度。可以在设置里导入备份。'};}
    }
    function write(state,{backup=null}={}){
      try{
        const storage=window.localStorage;
        if(storage.getItem(KEY)!==primary)return {ok:false,reason:'conflict',notice:'另一个窗口更新了进度。请先导出本局，再刷新选择要继续的记录。'};
        const raw=JSON.stringify(state);
        const backedUp=backup!==null&&primary!==null;
        if(primary!==null){
          const key=backup||protectedKey||(broken?KEY+'-recovery-original':null);
          if(key){
            const existing=storage.getItem(key);
            // Keep the first migration snapshot, and preserve newer imported/replaced versions separately.
            if(existing===null||backup||broken)storage.setItem(key,primary);
            else if(existing!==primary)storage.setItem(RECOVERY,primary);
          }
        }
        if(primary!==raw)storage.setItem(KEY,raw);
        primary=raw;protectedKey=null;broken=null;
        return {ok:true,backedUp};
      }catch{return {ok:false,notice:'暂时无法写入进度，原存档已保留。可以在菜单导出本局。'};}
    }
    return {load,write};
  }
  return {KEY,MAX_BYTES,decode,open};
})();
