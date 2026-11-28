/* High-school year one. Optional scenes use the existing year history and time budget. */
window.CampusFirstYearLife=(()=>{
  'use strict';
  const N=text=>['narrator',text], U=text=>['you',text], C=(text,mood='neutral')=>['chenyu',text,mood];
  const Z=text=>['zhaocheng',text], Y=text=>['linyao',text], A=text=>['azhe',text];
  const female=S=>S.profile.gender==='female';
  const chen=S=>S.year.flags.chenMet||['friends','welcome'].includes(S.year.pursuit);
  const closer=S=>S.year.flags.chenInterest===true;
  const option=(key,text,after,entry,flags={})=>({key,text,after,entry,flags});
  const scene=(id,label,title,place,lines,choices,cost=8)=>({id,label,title,scene:place,lines,choices,cost,category:'friend',effects:{friend:1}});
  const chenWeeks={
    1:['classroom','空白的点歌单'],
    3:['canteen','靠过道的椅子'],
    6:['track','话筒试音'],
    9:['classroom','广播站的备用耳机'],
    12:['classroom','差半拍的片尾'],
    14:['track','场边的白线'],
    17:['canteen','盐汽水'],
    20:['classroom','暑假歌单']
  };
  function chenScene(S,place,label){
    const id='chenyu-life', w=S.week, met=chen(S), near=closer(S);
    const rows={
      1:[
        [N('开学点歌单塞错了门，掉在六班门口。隔壁班的陈聿回来找，校服袖口卷了一道，逆光里看过来，眼睛先弯了一下。'),C('六班还没交歌吧？我刚才差点把空表当作业交了。','smile')],
        'ask','替六班写一首，再问他周几值班',
        [C('周五。你来听，放到一半有人要我关，我就说是六班强烈要求。','smile')],
        '你在点歌单上写了一首歌，顺便问到了陈聿值班的日子。'
      ],
      3:[
        [C(met?'这把没坏，刚试过。你坐，我去拿筷子。':'这把椅子能坐，另一把我刚才差点连人带汤摔下去。'),N('他回来时拿着三双筷子。对面就你们两个。')],
        'sit','把包拿下来，给他也压个座',
        [U('第三双是给椅子的？'),C('给我赌输的。下回留座我请你喝汽水，赌不赌？','smile')],
        '你跟陈聿在食堂凑了一桌，用多出的一双筷子打了个赌。'
      ],
      6:[
        [N('扩音器响了两声。跑道对面有人喊“听得见”，话筒却还没开。'),C('那是阿哲的嗓门。你过来，帮我试试真正的。')],
        'mic','对着话筒喊他名字，看看能传多远',
        [N('你的声音从两个喇叭回来。陈聿愣了一下，笑着去拨音量。'),C('够了，陈聿全校只有一个。','smile')],
        '试运动会话筒时，你把陈聿的名字喊得半个操场都听见了。'
      ],
      9:[
        [C(met?'来得正好。左边这只响，右边这只要用手掰着。':'你好，我是隔壁班的陈聿。你帮我听听这头响不响？'),N('他把还响的那只摘下来给你。歌进副歌前有一小截空白。')],
        'song','问歌名，再把自己想听的一首写给他',
        [C(near?'行，周五放。那天你下楼慢一点，前半首我留到做完操再放。':'写这儿。真能排上我在门口告诉你。','smile')],
        '你把歌名写在陈聿的选曲本上，他把纸夹进了周五那一页。'
      ],
      12:[
        [N('赵程把班级片尾拷来，陈聿正试着把最后一下鼓点对齐。'),C('阿哲挥手挥了七遍。错半拍的话，他就还得挥第八遍。')],
        'cut','坐他边上重听，把鼓点敲给他',
        [C(near?'再敲一遍。上一遍我光顾着看你的手，没数。':'成了。阿哲的右手终于可以毕业了。','smile'),A('谁又在叫我？')],
        '你给陈聿敲了几遍片尾的鼓点，阿哲终于不用重拍挥手了。'
      ],
      14:[
        [N('体育课下完，陈聿在看台底下补写解说稿。刚落笔，一小段白线就在他鞋尖旁边断了。'),C('我画的，老师以为是隔壁班的功劳。要来看最后半圈吗？')],
        'walk','把稿本还给他，主动约他绕一圈',
        [C(near?'好。我去那边把包拿上。你在这儿等我一下？':'走吧。画线的人应该先验收一遍。','smile')],
        '你先开了口，跟陈聿绕着操场走完了他刚画好线的那一圈。'
      ],
      17:[
        [C(S.year.flags.chenFizz?'你还记得那第三双筷子吗？我今天路过小卖部。':'你喝盐汽水吗？小卖部刚冰好的，两瓶黏一块儿冻住了。'),N('瓶身上全是水，他用袖子擦了擦，才把其中一瓶递过来。')],
        'fizz','接过汽水，问他下回能不能换你请',
        [C(near?'能。先挑日子，我想跟你一起去买。':'行，先说好，冰柜最里面那排。','smile')],
        '陈聿分给你一瓶盐汽水。你们把下一次留给了暑假前。'
      ],
      20:[
        [C(near?'学校一放假就没人点歌了。你有想听的，发给我，我还排。':'学校一放假就没人点歌了。我们打算做张歌单发给几个班，六班有要补的吗？')],
        'summer','在他的暑假歌单上写下第一首',
        [C(near?'那我也写一首。回家再看，行不行？':'行，暑假第一首就这支。','smile'),N(near?'他用手挡住下一行。笔尖一动，你只看见写上了日期。':'纸往前传了两桌，又多出好几个歌名。')],
        '你和陈聿留了一张暑假还可以继续写的歌单。'
      ]
    };
    const [lines,key,text,after,entry]=rows[w];
    const flags={chenMet:true};
    if([1,9,14,17].includes(w))flags.chenInterest=true;
    if(w===3)flags.chenFizz=true;
    if(w===9)flags.chenSong=true;
    if(w===20)flags.chenSummer=true;
    const introduction=met||w===1||w===3||w===9?[]:[N('广播站的同学来帮忙。稿本封面写着陈聿，隔壁班。')];
    return scene(id,label,'陈聿 · '+label,place,[...introduction,...lines],[
      option(key,text,after,entry,flags),
      option('friends','聊完手头这件事，回去找同学',[C(w===20?'行，歌单过几天发班群。':'好。我把东西带回广播站。'),N('有人在外头叫你，陈聿把挡住门的书包拎了起来。')],'你跟陈聿聊过，后来各自去忙。',{chenMet:true})
    ]);
  }
  function busScene(){
    return scene('last-bus','17:40 的校车','周五 · 末班校车','track',[
      N('有人把练习册遗在看台底下。你把它塞进失物箱，出来时，校车刚拐过门口。'),
      Z('你平时不是走大门回家吗？今天想省两站？车刚走。走吧，小门应该还开着。'),
      A('你上次也说“应该”。你俩先走，我爸的车在大门那边。')
    ],[
      option('walk','跟赵程走两站路，去看看小门',[N('小门锁了。你们贴着围栏往回绕，听见阿哲在车里喊了一嗓子。'),U('他是不是在笑我们？'),Z('是。下周我带张地图，他别想笑第二次。')],'17:40 的校车开走后，你和赵程走了两站路，还试了扇上锁的小门。',{busWalk:true}),
      option('gate','走大门，到路口等公交',[Z('也行。我去给那个锁拍张照，下周省得又有人说我记错。'),N('你沿大路走，公交来得比想的早。')],'想搭的 17:40 校车开走了，你从大门出去坐了公交。',{busMainGate:true})
    ]);
  }
  function walkAgain(){
    return scene('last-bus','去校门口走一段','校门口 · 这次赶得上','track',[
      N('你走到校门口，车还停着。赵程站在站牌下面，相机包已经拉好拉链。'),
      Z('今天来得及。我也查过了，小门还是锁的。'),
      U('那你怎么还没上车？'),
      Z('上周那家烤饼摊，我没吃上。你去不去？')
    ],[
      option('walk','把车留给别人，去看看烤饼出炉没有',[Z('走大门，这次我保证。'),N('上次绕过的围栏还在那儿。这次你们连看都没往那边看。')],'能赶上校车的那天，你和赵程还是走了两站，去买刚出炉的烤饼。',{busWalkAgain:true}),
      option('ride','挥挥手，先赶这班车',[Z('行。烤饼要是还没出炉，我也坐下一班公交。'),N('车拐出去的时候，赵程正低头把肩带收短。')],'赵程去买烤饼，你赶上了 17:40 的校车。',{busRideAgain:true})
    ]);
  }
  function lunchScene(S){
    return scene('lunch-table','饭卡压着的空位','食堂 · 那个凳子有人','canteen',[
      N('隔壁班的乔穗端着汤过来。靠过道的凳子上压着她的饭卡，她腾不出手，拿手肘指了指。'),
      ['qiaosui','坐这儿。我跟三个人说过有人了，再来一个我就编不动了。'],
      A('我能坐吗？我人比较好编。'),
      Y(S.year.flags.busWalk?'你俩上次说抄近路，怎么回班群回得比我到家还晚？':'你先让让，阿哲打的那碗汤马上要出去了。')
    ],[
      option('seat','把饭卡还她，挤一挤让阿哲也坐下',[A('我有饼干。'),Z('你别开！午睡那袋班主任都听见了。'),N('阿哲把包装从左手换到右手，响了三回。乔穗把脸埋到校服袖口里。')],'乔穗拿饭卡给你占了凳子。午饭后来又挤进几个人，谁都没拆好阿哲那袋饼干。',{lunchSeat:true}),
      option('wave','打声招呼，把这顿饭留给自己',[['qiaosui','好。那我得把饭卡拿回来，我刚差点拿你占座当剩饭倒了。'],N('你找到一张晒得到太阳的空桌。汤还热。')],'你和乔穗他们打了声招呼，自己找了张窗边桌。')
    ]);
  }
  function event(S,day){
    if(S.week>20||S.ended||!S.profile.gender)return null;
    if(S.week===8&&S.place==='track'&&day==='周五')return busScene();
    if(S.week===12&&S.place==='track'&&day==='周五'&&S.year.flags.busWalk)return walkAgain();
    if(S.week===13&&S.place==='canteen')return lunchScene(S);
    const entry=chenWeeks[S.week];
    if(female(S)&&entry?.[0]===S.place)return chenScene(S,...entry);
    return null;
  }
  function messages(S){
    const f=S.year.flags, lines=[];
    if(S.week===8&&!S.done.includes('last-bus'))lines.push(['zhaocheng','周五放学我去看台收相机。你要是还在，就喊我一声。']);
    if(S.week===8&&f.busWalk)lines.push(['zhaocheng','到家了。阿哲发了小门的照片，他今天也绕了一圈。']);
    if(S.week===12&&f.busWalk)lines.push(['zhaocheng',f.busWalkAgain?'烤饼的纸袋在你这还是我这？我到家一低头，书包上全是芝麻。':f.busRideAgain?'烤饼等了两分钟就出炉了。我给你留了一个，明早带来。':'周五我在站牌那边。小门还锁着，今天可别往那头走。']);
    if(S.week===14&&f.lunchSeat)lines.push(['qiaosui','今天我来得早。上回那把凳子还在，你来就坐这边。']);
    if(female(S)&&chen(S)&&S.week===10)lines.push(['chenyu',f.chenSong?'周五录音录完了。你上回写的歌，我存了一份，寒假有空给你听。':'放假前那张节目单我贴好了。下学期还收歌。']);
    if(female(S)&&f.chenSummer&&S.week===20)lines.push(['chenyu','到家再翻歌单。第二行那个字我今天写得最好。']);
    return lines;
  }
  function recap(S){
    const f=S.year.flags;
    return [
      f.busWalkAgain?'先有一次没赶上车。后来车还停着，你和赵程也走了两站，去买出炉的烤饼。':f.busWalk?'17:40 那天，赵程说小门应该开着。你们走过去才发现门上挂着锁。':f.busMainGate?'没赶上 17:40 那班车。赵程去拍小门，你沿大路坐了公交。':'',
      f.lunchSeat?'乔穗用饭卡压住的那把凳子，后来阿哲也硬挤了进来。':'',
      female(S)&&f.chenSummer?'暑假歌单还夹在本子里。陈聿说，第二行到家再看。':female(S)&&closer(S)?'广播站的陈聿已经认得你了。路过六班门口，他会往里看一眼。':''
    ].filter(Boolean);
  }
  return {female,chen,closer,event,messages,recap};
})();
