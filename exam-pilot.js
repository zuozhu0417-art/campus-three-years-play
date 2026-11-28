/* W04 uses the existing week, report, seat snapshot, relationships, and dialogue runner. */
window.CampusExamPilot=(()=>{
  const E=window.CampusExperience;
  const desk='w04-returned-paper.jpg';
  const position=index=>`第 ${Math.floor(index/6)+1} 排第 ${index%6+1} 列`;
  const line=(who,text)=>({who,text,portrait:false});
  const object=(id,label,x,y)=>({id,label,x,y});

  function note(state,save){
    const prior=state.promiseKept?'你刚把课本放下，赵程就趁韩老师转身把一张折纸压在你的笔下。'
      :'过道上有人踢到了椅子。赵程扶了一下，顺手把一张折纸压在你的笔下。';
    E.objectScene({image:'classroom.jpg',title:'考前一节课',copy:prior,
      items:[object('note','展开折纸',50,76)]},id=>{
      if(id!=='note')return;
      E.dialogue({title:'赵程的折纸',scene:'classroom',lines:[
        line('zhaocheng','最后一题要是做不完，光列式子给不给分？我上次留了半页空。'),
        line('narrator','纸背面抄着一小段题。他把“等于”写得太大，右边没地方了。')
      ],choices:[
        {id:'w04-share',text:'在纸背写两行过程，把纸推回去',note:'铃响前可以说完，不占课余',value:'share'},
        {id:'w04-keep',text:'把纸夹进本子，约他考完再说',note:'不占课余',value:'later'},
      ]},route=>{
        if(!save(draft=>{
          if(draft.year.flags.examNote)return false;
          draft.year.flags.examNote=route;
          if(route==='share')draft.friend+=1;
          draft.memories.push({week:4,tag:'课桌纸条',text:route==='share'
            ?'考前，你把答题步骤写在赵程递来的折纸背面。'
            :'你把赵程的折纸夹进本子，和他说考完再对那题。'});
        }))return;
        E.dialogue({title:'前排有人传卷子',scene:'classroom',lines:[
          line('zhaocheng',route==='share'?'行，我至少把等号右边写完。笔先借我一下？':'行，等考完。别把我字太丑那面朝上。'),
          line('narrator','前排抽走一张卷子，把剩下的一摞递过来。')
        ]});
      });
    });
  }

  function aftermath({getState,save,leave,enter}) {
    const current=getState(),exam=current.october.exam,flags=current.year.flags;
    const from=position(exam.oldSeat),to=position(exam.newSeat),same=exam.oldSeat===exam.newSeat;
    const page=['packing','hall','seat'].includes(flags.examStage)?flags.examStage:'paper';
    const resume=()=>aftermath({getState,save,leave,enter});
    function advance(next,follow=resume){
      if(save(draft=>{draft.year.flags.examStage=next;}))follow();
      else leave();
    }
    function result(){
      const report=getState().growth.reports.find(item=>item.week===4);
      const own=report?.rows.find(row=>row.id==='player');
      return own?`成绩条上写着总分 ${own.total} / 900，班里第 ${exam.rank} 名。卷子折起来，正好露出这一行。`
        :`你在成绩条上找到自己的名字。班里第 ${exam.rank} 名。`;
    }
    function show(spec,action){
      E.objectScene(spec,id=>{if(id==='leave')leave();else action(id);});
    }

    if(page==='paper'){
      show({image:desk,title:'卷子发下来了',copy:'韩老师把成绩条夹在卷子中间。后排有人已经在挪书。',
        items:[object('paper','翻开试卷',46,68)]},()=>{
        advance('packing',()=>E.dialogue({title:'你自己的成绩条',scene:'w04-returned-paper',lines:[
          line('narrator',result()),
          line('teacher','座位表贴在门边。卷子都拿好，别让下一排替你捡。')
        ]},resume));
      });
      return;
    }
    if(page==='packing'){
      const items=[object('bag','把书装进书包',79,67)];
      if(!flags.examDeskNote)items.unshift(object('fold','看看折纸',26,65));
      show({image:desk,title:'最后看一眼旧课桌',
        copy:same?'别人已经在搬桌子。你摸到抽屉里还有两本书。':'你朝抽屉最里面摸了摸。两本练习册卡在了桌腿边。',
        items},id=>{
        if(id==='fold'){
          if(!save(draft=>{draft.year.flags.examDeskNote=true;})){leave();return;}
          E.dialogue({title:'折痕底下',scene:'w04-returned-paper',lines:[line('narrator',flags.examNote==='share'
            ?'两行过程还在。赵程在旁边添了一个歪歪扭扭的等号。'
            :flags.examNote==='later'?'你把夹在本子里的纸抽出来。卷子发下来了，那半页空白现在有答案了。'
              :'这次是赵程画的走道。他没标前后，倒把哪张桌子会晃画得很清楚。')]},resume);
          return;
        }
        advance('hall',()=>E.dialogue({title:'借过一下',scene:'prologue-class',lines:[
          line('narrator','你把书塞进包里。赵程抬手替你挡住了旁边合过来的椅背。'),
          line('zhaocheng',flags.examNote==='share'?'纸背那两行我用上了。等我把书搬完，最后那题再对一遍。'
            :flags.examNote==='later'?'你说考完再对。别急着走，我把卷子翻出来。'
              :current.promiseKept?'蓝布那回你帮我扶住了，这回换我。你先过。':'书脊勾到凳子了。你别硬拽，我挪一下。')
        ]},resume));
      });
      return;
    }
    if(page==='hall'){
      show({image:'prologue-hall.jpg',title:'门边的座位表',copy:'前面的人还没看完。你把书包换到另一边肩上，侧身让过道出来。',
        items:[object('chart','找自己的名字',88,46)]},()=>{
        advance('seat',()=>E.dialogue({title:'座位图上',scene:'prologue-hall',lines:[
          line('narrator',same?`${from} 的格子还是你的名字。这回不用换位置。`:`原来在 ${from}，现在是 ${to}。你沿着过道数了一遍。`)
        ]},resume));
      });
      return;
    }
    show({image:'prologue-class.jpg',title:same?'走回原来的课桌':'走到新座位',
      copy:same?`${to}。后排有人挪开书包，让你从原路回去。`:`${to}。你绕过伸出过道的一截凳子腿，终于把书包放了下来。`,
      items:[object('seat','坐下来，翻到十月',51,68)]},enter);
  }

  function arrivalEcho(state){
    const route=state.year.flags.examNote;
    return route?line('zhaocheng',route==='share'?'新课表给你。我把上回丢的那一步抄在背面，你下课帮我看一眼。'
      :'卷子我带了，夹在新课表底下。下课再算那道，今天先别迟到。'):null;
  }

  return {note,aftermath,arrivalEcho};
})();
