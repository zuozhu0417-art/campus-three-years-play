/* The school calendar reads the existing action budget. Only choices and skipped slots are stored. */
window.CampusWeekdays=(()=>{
  const B=window.CampusBalance,G=window.CampusGrowth;
  const days=['周一','周二','周三','周四','周五'];
  const eventWeek=2,eventId='timing-sheet';
  const routes={
    self:{
      label:'自己把实测和估算结果分开核算',
      reason:'理解力影响独自核对所需的时间和精力',
      category:'study',study:2,math:4,
      entry:'你把试跑表里用平均值补上的一格圈出来，附了一行换算说明。',
      scene:'你把原始时间和补算结果分成两栏。赵程看了一会儿，拿尺子在中间划了条线。\n「以后他们再抄，至少不会抄错栏。」',
      weekend:'赵程把你的算式抄在表背面。体育老师拿去复印时，那一格还空着。',
      basketball:'表背面我给你留了地方。你看，他们这回真把两栏分开抄了。',
      secondYear:'周砚翻到新班的体测记录表。原始值和补测值分成两栏。栏头的字是你的，他问这种表是不是一直这样写。'
    },
    pair:{
      label:'找赵程对照他的秒表底稿',
      reason:'人缘影响开口和对表的精力消耗',
      category:'friend',study:1,math:3,
      entry:'你和赵程对着秒表底稿，把抄错行的两组成绩找了回来。',
      scene:'赵程从秒表袋里倒出一张皱巴巴的纸。你们一人念原稿，一人沿着表往下指。\n「停。这行是阿哲的，抄到我这儿来了。」',
      weekend:'赵程把改过的表留给了阿哲，自己把那张底稿夹回秒表袋。上面还有你用铅笔做的记号。',
      basketball:'我底稿没扔。上回要是你没在旁边念，我还以为阿哲跑得跟我一样慢。',
      secondYear:'赵程从隔壁班借来秒表，在袋里摸到你们那张带铅笔记号的底稿。他拿来问你，这一回还按老办法一人念一人记吗。'
    },
    track:{
      label:'和阿哲去把缺的那一趟补测出来',
      reason:'体能影响补测消耗，跑道安排会改变所需时间',
      category:'study',study:1,math:2,body:1,
      entry:'你和阿哲补测了漏记的一趟，把实测值和补测日期写在同一格。',
      scene:'阿哲跑过粉笔线，你才按停。你念了遍数字，他扶着膝盖朝你摆手。\n「先写今天几号。上回我就是忘了写。」',
      weekend:'阿哲把有补测日期的那张纸贴在器材室门上，免得下周有人重跑同一趟。',
      basketball:'阿哲说器材室那张表别揭，他下周还得靠那个找谁没测。',
      secondYear:'新班补测那天，阿哲从队尾探出头，把秒表递给你。表上夹着一张纸，写日期的位置留了两格。'
    },
    partial:{
      label:'把已核实的成绩交上去，缺的写明待测',
      reason:'表能按时交，阿哲那一趟下次还要跑',
      category:'study',study:1,math:1,
      entry:'你赶在收表前交了核实过的几行，把缺的成绩注明待测。',
      scene:'你在空格边写了“待测”。体育老师扫了一眼，把表夹进文件夹。\n「行。你明天让阿哲来找我，不用全组再跑。」',
      weekend:'体育老师把待测的名字单独抄到一张纸上。其他几组不用重跑。',
      basketball:'阿哲说明天自己去补跑，叫我们别在准备活动那会儿等他。',
      secondYear:'新班记体测成绩时，阿哲伸手压住了要填的那格。“这趟没测，先写待测。我知道找谁补。”'
    },
    missed:{
      entry:'你没接那张试跑表。阿哲交了他能核实的几行，把其余的格子空着。',
      weekend:'阿哲交了他能核实的几行。赵程把秒表还回器材室，把没把握的成绩留空。',
      basketball:'那张表交了。阿哲只填了他记得准的，空着的下回体育课再补。',
      secondYear:'新班量跑步成绩时，阿哲让后面的人先别抄他的那栏。他说上回有一格没把握，结果隔了一周才补上。'
    }
  };

  function normalize(value){
    if(!value||typeof value!=='object')return {};
    const state={};
    if(Number.isSafeInteger(value.week)&&value.week>=1&&Array.isArray(value.skipped)){
      state.week=value.week;
      state.skipped=[...new Set(value.skipped.filter(i=>Number.isInteger(i)&&i>=0&&i<6))].sort((a,b)=>a-b);
    }
    if(typeof value.timing==='string'&&Object.hasOwn(routes,value.timing))state.timing=value.timing;
    if(Array.isArray(value.planTemplate)&&value.planTemplate.length>=3&&value.planTemplate.length<=6&&
      value.planTemplate.every(category=>['study','friend','rest'].includes(category)))state.planTemplate=[...value.planTemplate];
    return state;
  }

  function position(state,total){
    const slots=B.weekdayOffsets(total);
    const used=Math.max(0,Math.min(slots.length,slots.length-state.remaining));
    const offset=slots[used]??4;
    const session=used>=slots.length?'课余结束':slots[used-1]===offset?'晚自习前':'课后';
    return {used,offset,day:days[offset],session};
  }

  function slots(state,total){
    const offsets=B.weekdayOffsets(total),{used}=position(state,total);
    const skipped=state.weekday?.week===state.week?state.weekday.skipped:[];
    return offsets.map((offset,i)=>({
      label:days[offset]+(offsets[i-1]===offset?'晚自习前':'课后'),
      plan:state.plan?.[i],
      status:skipped?.includes(i)?'留白':i<used?'已过去':i===used?'现在':'还没到',
    }));
  }

  function timing(state,total=G.total(state)){
    if(state.week!==eventWeek||state.ended)return null;
    const offsets=B.weekdayOffsets(total),first=offsets.indexOf(2);
    const end=Math.max(first+2,offsets.indexOf(4));
    const used=position(state,total).used;
    const result=state.weekday?.timing;
    const status=result==='missed'?'missed':result?'done':used>=end?'expired':used<first?'upcoming':'open';
    return {first,end,used,status,helperPresent:used===first,deadline:end===offsets.length?'周五课后结束前':'周五课后前',
      trackBusy:G.hash(G.ensure(state).seed,'w2-timing-track')<.5};
  }

  function hint(state){
    const event=timing(state);
    if(!event)return '';
    if(event.status==='upcoming')return '赵程在黑板上约了周三课后核对试跑表。';
    if(event.status==='open')return '赵程把试跑表放在讲台。'+event.deadline+'得交。'+(event.trackBusy?'操场直道在划线，补测要多留一段。':'操场直道空着，补测可以直接过去。');
    if(event.status==='done')return '试跑表已经交给赵程。他把秒表袋收进了书包。';
    return '讲台上的秒表已经还回器材室。阿哲先交了能核实的几行。';
  }

  function timingMessage(state){
    const event=timing(state);
    if(!event)return '';
    if(event.status==='upcoming')return '周三课后我得对一张试跑表。秒表放讲台，你路过帮我看一眼？';
    if(event.status==='open')return event.helperPresent
      ?'我在讲台这儿，底稿还塞在秒表袋里。阿哲先下去看跑道了。'
      :'体育老师叫我去还器材。底稿留在讲台，赶不及就把没测的标出来，别等我。';
    return feedback(state,'basketball');
  }

  function methods(state){
    const event=timing(state);
    if(event?.status!=='open')return [];
    const g=G.ensure(state);
    const terms=[
      ['self',g.aptitude>=64?1:2,g.aptitude>=64?11:16],
      ['pair',1,g.social>=58?8:12],
      ['track',event.trackBusy?2:1,g.body>=61?10:15],
    ];
    if(!event.helperPresent)terms.push(['partial',1,6]);
    return terms.map(([id,blocks,energy])=>({
      id,blocks,energy,...routes[id],
      reasonUnavailable:id==='pair'&&!event.helperPresent?'赵程去还器材了，底稿还在讲台上':
        event.used+blocks>event.end||state.remaining<blocks?'截止前不够 '+blocks+' 段时间':state.energy<energy?'需要 '+energy+' 点精力':''
    }));
  }

  function completeTiming(state,method){
    if(state.weekday?.timing)return false;
    state.weekday={...state.weekday,timing:method.id};
    const g=G.ensure(state);
    g.mastery[1]=G.clamp(g.mastery[1]+method.math);
    if(method.body)g.body=G.clamp(g.body+method.body);
  }

  function settleDeadline(state){
    const event=timing(state);
    if(event?.status!=='expired')return '';
    state.weekday={...state.weekday,timing:'missed'};
    return routes.missed.entry;
  }

  function feedback(state,kind){
    const week=kind==='secondYear'?21:eventWeek;
    if(state.week!==week)return '';
    const route=routes[state.weekday?.timing];
    return route?.[kind==='diary'?'entry':kind]||'';
  }

  function studyContext(state){
    const g=G.ensure(state);
    if(state.energy<35||g.stress>=65)return {mood:'tired',text:'你盯着同一行已经看了两遍。右边还有一页，但今晚真能做完多少？',after:'把还没懂的标出来，留到明天头脑清楚的时候再问。',pressure:2};
    if(G.examWeek(state.week))return {mood:'exam',text:'考前的最后一节自习。错题旁边有红圈，比从第一页重做更容易找出漏掉的地方。',after:'把最没把握的两道题折在外面。明天直接从这里翻。',pressure:0};
    if(state.caught>0||G.hash(g.seed,'study-duty-'+state.week)<.22)return {mood:'quiet',text:'韩老师沿过道走了一圈。你把会响的东西收进桌肚，教室只剩翻页声。',after:'最后一排先收了椅子。你把仍然没想通的那一步圈了出来。',pressure:0};
    if(state.friend>=3&&G.hash(g.seed,'study-neighbor-'+state.week)<.65)return {mood:'company',text:`${state.week>=21?'周砚':'赵程'}把手上的那页推过来，指着一道写了两遍的题。你们约好先各做各的，铃响再对。`,after:'他把本子收回来，只在自己试不出来的那行写了个问号。',pressure:-1};
    return {mood:'ordinary',text:'教室只开了靠窗一排灯。你可以做一组题，也可以先想清楚自己卡在哪儿。',after:'把没解决的题标出来，明天再问。',pressure:0};
  }
  const classroomMoments=[
    {who:'narrator',text:'广播响了一声，通知今天的课间操推迟。老师等喇叭彻底安静，才接着讲。'},
    {who:'narrator',text:'靠窗一排把水杯往里挪了挪。雨点打上来的时候，黑板上的字还没抄完。'},
    {who:'narrator',text:'后排有人借橡皮，一直传到你面前才停。归还时薄了一角，旁边多了一句谢谢。'}
  ];
  function lessonMoment(state){
    const g=G.ensure(state),roll=G.hash(g.seed,'lesson-moment-'+state.week);
    return roll<.38?classroomMoments[Math.floor(roll/.38*classroomMoments.length)]:null;
  }

  function skipTargets(state){
    const total=G.total(state),offsets=B.weekdayOffsets(total);
    const {used,offset}=position(state,total),event=timing(state,total);
    const next=offsets.findIndex((day,i)=>i>used&&day!==offset);
    const today=(next<0?total:next)-used;
    const across=count=>Boolean(event&&['open','upcoming'].includes(event.status)&&used+count>=event.end);
    const targets=[];
    if(event?.status==='upcoming')targets.push({id:'event',label:'跳到周三核对试跑表',count:event.first-used,expires:false});
    if(today>0&&today!==targets[0]?.count)targets.push({id:'today',label:offset===4?'略过余下课余':'略过今天课后',count:today,expires:across(today)});
    return targets;
  }

  function recordSkip(state,start,count){
    const previous=state.weekday?.week===state.week?state.weekday.skipped||[]:[];
    state.weekday={...state.weekday,week:state.week,skipped:[...previous,...Array.from({length:count},(_,i)=>start+i)]};
  }

  return {eventId,normalize,position,slots,timing,hint,timingMessage,methods,completeTiming,settleDeadline,feedback,studyContext,lessonMoment,skipTargets,recordSkip};
})();
