/* Optional school-day records. The existing week, action budget and promise are authoritative. */
window.CampusDaybook = (() => {
  const calendar=window.CampusWeekdays;
  const replies = [
    {id:'sample',text:'给我留块小样，放颜料盒下面。'},
    {id:'in-person',text:'到时候我直接过去。'},
  ];

  function normalize(value) {
    const reply = replies.find(row => row.id===value?.flagReply)?.id ?? null;
    return {flagReply:reply, sawFlagSample:reply==='sample' && value?.sawFlagSample===true};
  }

  function flagDue(state){
    return state.week===2&&state.promise==='yes'&&!state.promiseKept&&!state.ended&&state.remaining>0;
  }

  function canReply(state) {
    const firstWeek=state.week===1&&state.promise==='yes'&&!state.promiseKept&&!state.ended&&state.remaining>0;
    return (firstWeek||flagDue(state))&&!normalize(state.daybook).flagReply;
  }

  function saveReply(state,id) {
    if (!canReply(state) || !replies.some(x=>x.id===id)) return false;
    state.daybook = {...normalize(state.daybook),flagReply:id};
    return true;
  }

  function sampleVisible(state,total) {
    const record=normalize(state.daybook);
    return state.place==='classroom' && state.week===2 && !state.ended && state.remaining>0 &&
      !state.promiseKept && calendar.position(state,total).used>=1 && record.flagReply==='sample' && !record.sawFlagSample;
  }

  function inspectSample(state,total) {
    if (!sampleVisible(state,total)) return false;
    state.daybook={...normalize(state.daybook),sawFlagSample:true};
    return true;
  }

  function thread(state,total) {
    const record=normalize(state.daybook);
    if (state.week<1 || state.week>4 || (state.promise!=='yes' && !record.flagReply)) return null;
    const rows=[{name:'赵程',text:'布在我这儿。两种蓝干了都差不多，要先看小样吗？'}];
    if (record.flagReply) rows.push({name:'你',text:replies.find(x=>x.id===record.flagReply).text,outgoing:true});
    if (state.week>=2 && record.flagReply==='sample') {
      rows.push({name:'赵程',text:state.week===2 && calendar.position(state,total).used<1
        ?'蓝的那角还湿着。晚点我把小样压到盒底。'
        :'小样在颜料盒底下。有一块沾上纸了，别硬撕。'});
    }
    if (state.week>=3) {
      rows.push({name:'赵程',text:state.promiseKept
        ? record.sawFlagSample?'班旗挂上去了。你掀过的那块小样还压在我桌上。':'班旗挂上去了。背后那一笔蹭到墙，只有阿哲看见。'
        : record.sawFlagSample?'阿哲来扶的布。那块小样我没扔，还在盒底。':'后来阿哲来扶了一下。剩半罐蓝，你画画用的话拿走。'});
    }
    return {rows,choices:canReply(state)?replies:[]};
  }

  function schedule(state,total) {
    const slots=calendar.slots(state,total);
    const flag=state.week===1&&state.promise==='yes'?'赵程约了下周课后在教室画班旗。'
      : state.week===2?(state.promiseKept?'赵程把画完的班旗晾在教室后排。'
          :flagDue(state)?'这周放学后，去赵程的颜料盒旁碰头，一起画班旗。'
            :state.promise==='yes'?'赵程已经把颜料收起来了。':'这周想帮忙画班旗，可以在教室找赵程。')
      : '';
    return {slots,flag};
  }

  const memories={
    timing:state=>{
      const route=state.weekday?.timing;
      if(route)return {status:route==='missed'?'missed':'complete',route};
      const window=calendar.timing(state);
      return window?{status:window.status}:{status:state.week>2?'missed':'upcoming'};
    },
    flag:state=>{
      if(state.promiseKept)return {status:'complete',route:normalize(state.daybook).sawFlagSample?'sample':'paint'};
      if(state.promise==='yes')return {status:state.week>2?'missed':'open'};
      return {status:state.week>2?'passed':'optional'};
    },
    paper:state=>{
      const flags=state.year?.flags;
      if(flags?.paperTrip)return {status:'complete',route:'paper'};
      if(flags?.trialTalk)return {status:'missed',route:'trial'};
      if(state.week>15)return {status:'missed'};
      if(state.week<15)return {status:'upcoming'};
      return {status:window.CampusYearOne.paperAccess(state)?'locked':'open'};
    }
  };
  function memory(state,id){return memories[id]?.(state)??null;}

  function messages(state){
    if(state.week===2){
      const text=calendar.timingMessage(state);
      return text?[['zhaocheng',text]]:[];
    }
    if(state.week===15&&window.CampusFirstYearLife.female(state)){
      const paper=memory(state,'paper');
      return [['linyao',paper.status==='open'?'我把店名抄在纸样背面了。周日去的话得留一整天，想清楚再回我。':'展示板的两张纸样我带到教室了。得试一下才知道哪张会洇。']];
    }
    if(state.week===16){
      const {route}=memory(state,'paper');
      return [['linyao',route==='paper'?'衬纸到了。你挑的那叠我压在展示板底下，等老师把钥匙送来。':'我和画室的人已经买回来了。展示板今天贴，不用专程去补上周的事。']];
    }
    if(state.week===21){
      const {offset}=calendar.position(state,window.CampusGrowth.total(state));
      return [
        ['zhaocheng',offset>=4?'我放学去操场还器材，阿哲在篮架底下等。周日早上我们也在那儿。':'新班这两天要登记器材。我在隔壁班，下课来找我就行。'],
        ['linyao','周日早上画室开门，我去拿画板。你们到球场先打，不用等我。']
      ];
    }
    if(state.week===22){
      const play=state.year.flags.oldFriends21;
      return [
        ['zhaocheng',play?'阿哲上回把喝过的那瓶水带回去了。今天去拍东西的话记得再问他一次，器材还在他手里。':'上周那场球已经打过了。今天放学我和阿哲拍一段空操场，想看就过来。'],
        ['linyao','画室周日临时加了半堂课。拿完纸我还会经过路口，真要见面就走到那儿。']
      ];
    }
    return [];
  }

  function classFlagEcho(state){
    const flag=memory(state,'flag');
    if(flag.status==='complete')return flag.route==='sample'
      ?'整理旧柜子时我找到了那块蓝布样。纸还粘在背面。你有空帮我看看，这下干透了能不能揭。'
      :'旧班旗还在我这儿。那一笔蓝一直没洗掉，我妈还问布背面怎么也有颜色。';
    if(flag.status==='missed')return '阿哲问我旧班旗放哪了。那天是他扶的布，我得先问他要不要留一张照片。';
    return '';
  }

  function group(state) {
    const rows=[{name:'韩老师',text:'值日的把椅子推回去。后门那两把别叠。'}];
    if (state.week===2) rows.push({name:'赵程',text:'谁有没用的报纸？画班旗垫一下桌子。'});
    if(state.week===3&&['partial','missed'].includes(memory(state,'timing').route)){
      rows.push({name:'阿哲',text:'那一趟我跟体育老师补上了。今天不用等我，先开打。'});
    }
    if (state.week===4) rows.push({name:'韩老师',text:'月考安排贴在黑板右边。桌上留笔和橡皮。'});
    if (state.week===6) rows.push({name:'赵程',text:'运动会要换存储卡的，先把旧照片拷走。'});
    return rows;
  }

  return {normalize,reply:saveReply,flagDue,sampleVisible,inspectSample,thread,schedule,group,memory,messages,classFlagEcho};
})();
