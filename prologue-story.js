/* Scene and interaction data for the opening morning. Coordinates are relative to the illustration. */
window.CampusPrologueStory=(()=>{
  const item=(label,x,y,copy)=>({label,x,y,copy});
  const objects={
    alarm:item('按掉闹钟',71,58,'屋里一下静了。窗帘底下已经漏进了一条光。'),
    window:item('望一眼窗外',20,43,'楼下的早点摊刚揭开蒸笼。有人推着自行车，从白雾里穿过去。'),
    notice:item('录取通知书',27,46,'录取通知书上的校名，你已经看过很多遍。折痕正好压在“九月一日”上。'),
    notebook:item('笔记本',22,72,'初三最后一道错题还在旧本子上。翻过来，后面还有半本空白。'),
    pens:item('文具',50,69,'你把削好的铅笔收进笔袋，又塞了一支没试过的蓝笔。'),
    bag:item('书包',80,53,'拉链有点涩。你把它拉到底，拍掉侧袋上的一点灰。'),
    photo:item('初中毕业照',44,30,'你在最边上，半个人被前排举起来的校服挡住。背面有一句没署名的“开学见”。'),
    map:item('校园导览图',93,54,'六班在教学楼二层。贴图的人把“食堂”的箭头用红笔描过一遍。'),
    roster:item('班级名单',91,46,'你在六班名单上找到自己的名字。下面两行是赵程和林遥。'),
    seat:item('看看课桌',50,69,'桌沿磨得发白。靠近抽屉的地方，有人用铅笔写了一个很小的“早”。'),
    board:item('看看黑板',59,36,'黑板上写着“欢迎新同学”。最后那个“学”字挤在值日表旁边。')
  };
  const packing=['notice','notebook','pens'];
  const greetings={
    polite:{text:'「嗯，你好，以后请多关照。」',reply:'你也太客气了。我叫赵程。',friend:1},
    curious:{text:'「是啊，你也是刚到吗？」',reply:'刚到。差点跟着七班的人进去了，我叫赵程。',friend:1},
    quiet:{text:'「嗯。」你点了一下头。',reply:'我叫赵程。你先放东西，我往里让让。',friend:0}
  };
  const occupied={1:'班长',6:'林遥',13:'赵程',22:'阿哲',26:'小胖'};
  const emptySeat=id=>Number.isInteger(id)&&id>=0&&id<44&&!Object.hasOwn(occupied,id);
  function seatInfo(id){
    const row=Math.floor(id/6)+1,column=id%6+1;
    const neighboring=[column>1?id-1:null,column<6?id+1:null];
    const neighbor=neighboring.find(seat=>Object.hasOwn(occupied,seat));
    return {row,column,neighbor:occupied[neighbor],
      side:column<=2?'靠窗':column>=5?'靠走廊':'中间',
      neighborSide:neighbor<id?'左边':'右边'};
  }
  const seats={occupied,valid:emptySeat,info:seatInfo,default:14};
  const scenes={
    wake:{image:'bed',time:'06:30',place:'家里',thought:'……已经六点半了？',items:['alarm','window'],next:'desk',action:'坐起来',hint:'床头还在响。'},
    desk:{image:'desk',time:'06:38',place:'书桌前',speaker:'妈妈',thought:'通知书、笔、本子。都带上啊。粥在桌上，趁热喝两口。',items:['notice','notebook','pens','photo','bag'],next:'mirror',action:'背上书包',hint:'通知书、本子和文具还在桌上。'},
    mirror:{image:'mirror',time:'06:46',place:'穿衣镜前',thought:'领口翻进去了。你又理了一遍，把名字写在本子的第一页。',next:'street',kind:'identity'},
    street:{image:'street',time:'07:02',place:'去学校的路上',thought:'早点摊已经收了两笼包子。你跟着前面那件白校服过了马路。',next:'gate',action:'往校门走',sound:'steps'},
    gate:{image:'gate',time:'07:14',place:'校门口',speaker:'妈妈',thought:'饭卡在书包外袋。我就送到这儿。找不到六班，先看看门口那块图。',items:['map'],next:'hall',action:'去教学楼',hint:'校门边贴着导览图。'},
    hall:{image:'hall',time:'07:19',place:'教学楼二层',thought:'二楼走廊的窗都开着。六班门口有人抱着书，正侧身让路。',items:['roster'],next:'seating',action:'走进六班',sound:'steps'},
    seating:{image:'class',time:'07:21',place:'高一（六）班',kind:'seating',next:'greet',thought:'讲台上放着一张临时座位表。空着的格子都可以坐。'},
    greet:{image:'class',time:'07:22',place:'高一（六）班',kind:'greeting',next:'arrival'},
    arrival:{image:'hall',time:'07:23',place:'高一（六）班',kind:'arrival',next:'classroom'},
    classroom:{image:'class',time:'07:29',place:'你的课桌',thought:'书包挨着椅子腿。领来的课本还没写名字，你先抽出了最上面那一本。',items:['seat','board'],next:'lesson',action:'翻开空本子'},
    lesson:{image:'class-teacher',time:'07:30',place:'高一（六）班',kind:'lesson',next:'chapter',sound:'bell'},
    chapter:{image:'class-teacher',place:'开学那天',kind:'chapter'}
  };
  const lesson=[
    {who:'teacher',portrait:false,text:'我是韩老师。先看一眼课表。中午前，在领书表上签个名。'},
    {who:'teacher',portrait:false,text:'六班的值日表贴在黑板边。今天轮到哪一排，放学前来找我领抹布。'},
    {who:'teacher',portrait:false,text:'这周有你们自己能安排的时间。想订正功课也好，想找人说说话也好，先在本子上留个位置。'},
    {who:'narrator',text:'你把领书和值日记在同一页。窗边有人把笔帽按了两次，第三次才合上。'}
  ];
  return {objects,packing,greetings,scenes,lesson,seats};
})();
