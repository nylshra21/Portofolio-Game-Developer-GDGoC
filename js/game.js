
(() => {
  'use strict';
  const canvas = document.getElementById('adventureCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W=960,H=540,MW=1600,MH=1000, SAVE_KEY='naylaSunflowerRPG_v2';
  const $=id=>document.getElementById(id);
  const ui={
    zone:$('zoneName'),level:$('playerLevel'),xp:$('gameXP'),flowers:$('sunflowerCount'),
    time:$('timeLabel'),weather:$('weatherLabel'),dialog:$('gameDialog'),dialogText:$('dialogText'),
    hint:$('interactHint'),inventory:$('inventoryGrid'),quests:$('questList'),
    questProgress:$('questProgress'),achievement:$('achievementBanner'),
    objectiveTitle:$('objectiveTitle'),objectiveText:$('objectiveText'),objectiveProgress:$('objectiveProgress')
  };

  const zones={
    garden:{name:'SUNFLOWER GARDEN',title:'Sunflower Garden',sky:'#d8eddf',ground:'#83ad65'},
    home:{name:"NAYLA'S HOUSE",title:"Nayla's House",sky:'#f8e8c8',ground:'#c99b68'},
    art:{name:'ART CORNER',title:'Art Corner',sky:'#f5e0dc',ground:'#c9a5a0'},
    forest:{name:'MEMORY FOREST',title:'Memory Forest',sky:'#d8e8c8',ground:'#658d59'},
    lake:{name:'COZY LAKE',title:'Cozy Lake',sky:'#d7edf0',ground:'#7db8b5'}
  };

  const defaults={
    xp:0,inventory:{},collected:[],visited:['garden'],night:false,weather:'clear',day:1,
    achievement:false,zone:'garden',activities:{tea:false,painting:false,fishing:0,forestTalk:false,watered:false}
  };
  let previous={};
  try{previous=JSON.parse(localStorage.getItem(SAVE_KEY)||'{}')||{};}catch(_){}
  // Import progress saved by the first playable edition.
  let old={};
  try{old=JSON.parse(localStorage.getItem('naylaSunflowerRPG_v1')||'{}')||{};}catch(_){}
  const state={...defaults,...old,...previous};
  state.inventory={...(old.inventory||{}),...(previous.inventory||{})};
  state.collected=[...new Set([...(old.collected||[]),...(previous.collected||[])])];
  state.visited=[...new Set([...(old.visited||['garden']),...(previous.visited||[])])];
  state.activities={...defaults.activities,...(old.activities||{}),...(previous.activities||{})};
  if(!zones[state.zone])state.zone='garden';

  const player={x:650,y:650,speed:220,dir:'down',moving:false,frame:0};
  const companion={x:610,y:680,dir:1,frame:0};
  const camera={x:0,y:0};
  const keys=new Set();
  let last=performance.now(),audioOn=false,audioCtx=null,dialogTimer=null,fishTimer=null,fishReadyAt=0,fishing=false;
  let rainClock=0,ambientClock=0,nearby=null,toastMessage='';
  const itemInfo={
    sunflower:{icon:'🌻',name:'Bunga matahari',desc:'Bunga cerah dari kebun.'},
    seed:{icon:'🌱',name:'Benih bunga',desc:'Benih untuk kebun kecilmu.'},
    tea:{icon:'🍵',name:'Teh hangat',desc:'Teh buatan dari dapur Nayla.'},
    book:{icon:'📖',name:'Buku cerita',desc:'Cerita kecil dari rak buku.'},
    paint:{icon:'🖼️',name:'Lukisan',desc:'Karya baru dari Art Corner.'},
    brush:{icon:'🖌️',name:'Kuas seni',desc:'Kuas untuk melukis.'},
    mushroom:{icon:'🍄',name:'Jamur hutan',desc:'Jamur cantik yang ditemukan di hutan.'},
    star:{icon:'⭐',name:'Bintang kenangan',desc:'Kilau kecil dari Memory Forest.'},
    fish:{icon:'🐟',name:'Ikan danau',desc:'Ikan kecil yang berhasil dipancing.'},
    pearl:{icon:'🫧',name:'Mutiara',desc:'Harta mungil dari dasar danau.'}
  };
  const objects={
    garden:[
      ...[[260,250],[380,310],[1110,220],[1280,370],[270,700],[1120,720],[1400,590],[780,180]].map((p,i)=>({id:'bloom'+i,type:'flower',x:p[0],y:p[1]})),
      {id:'seed-bed',type:'seed',x:460,y:620},{id:'watering',type:'watering',x:470,y:740},
      {id:'garden-door',type:'portal',target:'home',x:820,y:360,label:"Masuk ke Nayla's House"},
      {id:'art-door',type:'portal',target:'art',x:1370,y:730,label:'Masuk ke Art Corner'},
      {id:'forest-door',type:'portal',target:'forest',x:1450,y:180,label:'Jelajahi Memory Forest'},
      {id:'lake-door',type:'portal',target:'lake',x:180,y:830,label:'Pergi ke Cozy Lake'}
    ],
    home:[
      {id:'home-exit',type:'portal',target:'garden',x:800,y:685,label:'Keluar ke taman'},
      {id:'stove',type:'stove',x:460,y:350},{id:'bookcase',type:'bookcase',x:1160,y:330},
      {id:'bed',type:'bed',x:1150,y:690},{id:'table',type:'table',x:760,y:590},
      {id:'plant',type:'plant',x:360,y:720}
    ],
    art:[
      {id:'art-exit',type:'portal',target:'garden',x:800,y:685,label:'Keluar ke taman'},
      {id:'easel',type:'easel',x:800,y:390},{id:'brush',type:'brush',x:420,y:620},
      {id:'palette',type:'palette',x:1150,y:640},{id:'shelf',type:'artshelf',x:1240,y:300}
    ],
    forest:[
      {id:'forest-exit',type:'portal',target:'garden',x:800,y:685,label:'Kembali ke taman'},
      {id:'mushroom-a',type:'mushroom',x:300,y:650},{id:'mushroom-b',type:'mushroom',x:1220,y:730},
      {id:'memory-star',type:'star',x:1080,y:260},{id:'squirrel',type:'squirrel',x:760,y:460},
      {id:'old-stump',type:'stump',x:420,y:330},{id:'hidden-chest',type:'chest',x:1360,y:430}
    ],
    lake:[
      {id:'lake-exit',type:'portal',target:'garden',x:150,y:220,label:'Kembali ke taman'},
      {id:'fishing-dock',type:'fishing',x:850,y:430},{id:'lake-chest',type:'chest',x:300,y:690},
      {id:'lily-a',type:'lily',x:1180,y:300},{id:'lily-b',type:'lily',x:1300,y:520},
      {id:'shell',type:'shell',x:490,y:510},{id:'reeds',type:'reeds',x:1160,y:750}
    ]
  };
  const questDefs=[
    {id:'flowers',text:'Petik 5 bunga matahari',goal:5,progress:()=>Math.min(5,state.inventory.sunflower||0)},
    {id:'house',text:'Buat teh hangat di rumah',goal:1,progress:()=>state.activities.tea?1:0},
    {id:'art',text:'Selesaikan satu lukisan',goal:1,progress:()=>state.activities.painting?1:0},
    {id:'forest',text:'Temukan kenangan di hutan',goal:1,progress:()=>state.collected.includes('memory-star')?1:0},
    {id:'lake',text:'Tangkap 3 ikan di Cozy Lake',goal:3,progress:()=>state.activities.fishing||0}
  ];
  const interactNames={
    flower:'Petik bunga',seed:'Ambil benih',watering:'Siram kebun',portal:'Masuk / keluar',
    stove:'Buat teh',bookcase:'Baca buku',bed:'Beristirahat',table:'Periksa meja',plant:'Lihat tanaman',
    easel:'Melukis',brush:'Ambil kuas',palette:'Periksa palet',artshelf:'Lihat karya',
    mushroom:'Ambil jamur',star:'Ambil bintang',squirrel:'Sapa tupai',stump:'Periksa tunggul',
    chest:'Buka peti',fishing:'Mulai memancing',shell:'Ambil kerang',lily:'Lihat bunga teratai',reeds:'Periksa rerumputan'
  };

  function save(){
    try{localStorage.setItem(SAVE_KEY,JSON.stringify({
      xp:state.xp,inventory:state.inventory,collected:state.collected,visited:state.visited,
      night:state.night,weather:state.weather,day:state.day,achievement:state.achievement,
      zone:state.zone,activities:state.activities
    }));}catch(_){}
  }
  function sound(freq=620,duration=.09){
    if(!audioOn)return;
    try{
      audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();
      const o=audioCtx.createOscillator(),g=audioCtx.createGain();
      o.type='triangle';o.frequency.value=freq;g.gain.setValueAtTime(.035,audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);
      o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration);
    }catch(_){}
  }
  function say(message,ms=3600){
    ui.dialogText.textContent=message;ui.dialog.classList.add('visible');
    clearTimeout(dialogTimer);dialogTimer=setTimeout(()=>ui.dialog.classList.remove('visible'),ms);
  }
  $('closeDialog').addEventListener('click',()=>ui.dialog.classList.remove('visible'));

  function addItem(type,id,xp=15){
    if(state.collected.includes(id))return false;
    state.collected.push(id);state.inventory[type]=(state.inventory[type]||0)+1;state.xp+=xp;
    updateUI();save();sound(740);say(`${itemInfo[type].icon} ${itemInfo[type].name} didapatkan! +${xp} XP`);
    return true;
  }
  function completeActivity(key,message,xp=30){
    if(state.activities[key]){say('Kamu sudah menyelesaikan aktivitas ini. Coba jelajahi sudut lain!');return;}
    state.activities[key]=true;state.xp+=xp;updateUI();save();sound(840);
    say(`${message} +${xp} XP`);
  }
  function updateUI(){
    ui.zone.textContent=zones[state.zone].name;
    ui.level.textContent=String(Math.floor(state.xp/100)+1).padStart(2,'0');
    ui.xp.textContent=state.xp;ui.flowers.textContent=state.inventory.sunflower||0;
    ui.time.textContent=`${state.night?'🌙':'☀️'} DAY ${String(state.day).padStart(2,'0')} · ${state.night?'20:00':'09:00'}`;
    ui.weather.textContent=state.weather==='rain'?'🌧 HUJAN':'☀️ CERAH';
    const items=Object.entries(state.inventory).filter(([,n])=>n>0);
    ui.inventory.innerHTML=items.length?items.map(([type,n])=>{
      const it=itemInfo[type];return `<div class="inventory-item" title="${it.desc}"><span class="item-icon">${it.icon}</span><b>${it.name}</b><small>× ${n}</small></div>`;
    }).join(''):'<div class="inventory-empty">Tas masih kosong. Temukan item di setiap area!</div>';
    const done=questDefs.filter(q=>q.progress()>=q.goal).length;
    ui.questProgress.textContent=`${done} / ${questDefs.length} selesai`;
    ui.quests.innerHTML=questDefs.map(q=>{
      const n=q.progress(),ok=n>=q.goal;
      return `<div class="quest-row ${ok?'done':''}"><span class="quest-check">${ok?'✓':''}</span><span>${q.text}</span><small>${n}/${q.goal}</small></div>`;
    }).join('');
    const active=questDefs.find(q=>q.progress()<q.goal);
    ui.objectiveTitle.textContent=active?'MISI BERIKUTNYA':'SEMUA MISI SELESAI';
    ui.objectiveText.textContent=active?active.text:'Kamu adalah Sunflower Explorer! Cari rahasia lainnya.';
    ui.objectiveProgress.textContent=active?`${active.progress()}/${active.goal}`:'🏆';
    if(done===questDefs.length&&!state.achievement){
      state.achievement=true;state.xp+=100;ui.achievement.textContent='🏆 ACHIEVEMENT UNLOCKED: SUNFLOWER EXPLORER · +100 XP';
      say('🏆 Semua misi selesai! Kamu resmi menjadi Sunflower Explorer!',5200);sound(920,.22);save();
    }else ui.achievement.textContent=state.achievement?'🏆 ACHIEVEMENT: SUNFLOWER EXPLORER':'🏅 Gelar: Sunflower Explorer menantimu!';
  }

  function changeZone(zone,fromDoor=false){
    if(!zones[zone])return;
    state.zone=zone;if(!state.visited.includes(zone))state.visited.push(zone);
    const starts={
      garden:[800,570],home:[800,780],art:[800,780],forest:[800,700],lake:[800,700]
    };
    [player.x,player.y]=starts[zone];companion.x=player.x-45;companion.y=player.y+28;
    fishing=false;clearTimeout(fishTimer);updateUI();save();sound(520);
    const lines={
      garden:'🌻 Sunflower Garden — petik bunga, siram kebun, dan temukan jalan ke tempat lain.',
      home:'🏡 Rumah Nayla — hangat dan nyaman! Coba buat teh, baca buku, atau beristirahat.',
      art:'🎨 Art Corner — studio seni Nayla. Ambil kuas dan buat lukisanmu sendiri!',
      forest:'🌳 Memory Forest — cari bintang kenangan, jamur, dan teman kecil di balik pepohonan.',
      lake:'💧 Cozy Lake — duduk di dermaga dan memancing. Siapa tahu ada harta di tepi air!'
    };
    say(lines[zone],4500);
  }
  document.querySelectorAll('[data-area]').forEach(b=>b.addEventListener('click',()=>changeZone(b.dataset.area)));

  $('timeToggle').addEventListener('click',()=>{
    state.night=!state.night;if(!state.night)state.day++;
    updateUI();save();say(state.night?'🌙 Malam turun. Lampu-lampu rumah mulai menyala.':'☀️ Pagi datang! Bunga-bunga kembali menghadap matahari.');sound(440);
  });
  $('weatherToggle').addEventListener('click',()=>{
    state.weather=state.weather==='clear'?'rain':'clear';updateUI();save();
    say(state.weather==='rain'?'🌧 Hujan lembut turun. Tanaman jadi segar!':'☀️ Awan menyingkir, langit kembali cerah.');
  });
  $('soundToggle').addEventListener('click',()=>{
    audioOn=!audioOn;$('soundToggle').textContent=audioOn?'🔊 Suara: ON':'🔇 Suara: OFF';sound(660);
  });

  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function rr(x,y,w,h,r,color,stroke=null,lw=1){
    // Avoid relying on CanvasRenderingContext2D.roundRect: older browsers/webviews
    // do not implement it, which would otherwise stop the whole world from drawing.
    r=Math.max(0,Math.min(r,w/2,h/2));
    ctx.beginPath();
    if(typeof ctx.roundRect==='function'){
      ctx.roundRect(x,y,w,h,r);
    }else{
      ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
      ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
      ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
      ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
    }
    ctx.fillStyle=color;ctx.fill();
    if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke();}
  }
  function shadow(x,y,w,h,color='rgba(48,59,39,.18)'){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
  }
  function flower(x,y,s=1,petal='#ffd34e',center='#71452c'){
    shadow(x,y+12*s,10*s,4*s,'rgba(44,62,33,.16)');
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.fillStyle=petal;ctx.beginPath();ctx.ellipse(Math.cos(a)*8,Math.sin(a)*8,4.5,7, a,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle=center;ctx.beginPath();ctx.arc(0,0,5.5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#a87a3d';ctx.fillRect(-2,-2,2,2);ctx.fillRect(2,1,2,2);
    ctx.restore();
  }
  function plant(x,y,s=1){
    ctx.fillStyle='#4f8b4a';ctx.fillRect(x-2*s,y-3*s,4*s,19*s);
    ctx.fillStyle='#69a75a';ctx.beginPath();ctx.ellipse(x-7*s,y+6*s,8*s,4*s,-.5,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(x+7*s,y+11*s,8*s,4*s,.5,0,Math.PI*2);ctx.fill();
  }
  function tree(x,y,s=1,kind='round'){
    shadow(x,y+23*s,22*s,7*s);
    ctx.fillStyle='#875638';ctx.fillRect(x-6*s,y-2*s,12*s,29*s);
    ctx.fillStyle=kind==='pine'?'#3f7448':'#4d874b';
    if(kind==='pine'){
      ctx.beginPath();ctx.moveTo(x,y-54*s);ctx.lineTo(x-28*s,y+8*s);ctx.lineTo(x+28*s,y+8*s);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.moveTo(x,y-34*s);ctx.lineTo(x-34*s,y+21*s);ctx.lineTo(x+34*s,y+21*s);ctx.closePath();ctx.fill();
    }else{
      ctx.beginPath();ctx.arc(x,y-18*s,25*s,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.arc(x-17*s,y-7*s,17*s,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.arc(x+17*s,y-5*s,17*s,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#75aa59';ctx.beginPath();ctx.arc(x-8*s,y-28*s,13*s,0,Math.PI*2);ctx.fill();
    }
  }
  function bush(x,y,s=1){
    ctx.fillStyle='#4b8448';ctx.beginPath();ctx.arc(x-12*s,y,12*s,0,Math.PI*2);ctx.arc(x,y-6*s,15*s,0,Math.PI*2);ctx.arc(x+13*s,y,12*s,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#75a95b';ctx.fillRect(x-5*s,y-12*s,7*s,4*s);
  }
  function fence(x,y,w,horiz=true){
    ctx.fillStyle='#f0d5a0';
    if(horiz){ctx.fillRect(x,y,w,7);ctx.fillRect(x,y+18,w,7);for(let a=x;a<=x+w;a+=35)ctx.fillRect(a,y-5,7,34);}
    else{ctx.fillRect(x,y,7,w);ctx.fillRect(x+18,y,7,w);for(let a=y;a<=y+w;a+=35)ctx.fillRect(x-5,a,34,7);}
    ctx.fillStyle='#b98352';
    if(horiz){ctx.fillRect(x,y+5,w,3);ctx.fillRect(x,y+23,w,3);}
    else{ctx.fillRect(x+5,y,3,w);ctx.fillRect(x+23,y,3,w);}
  }
  function path(x,y,w,h,color='#d9bf8e'){
    rr(x,y,w,h,18,color,'rgba(255,245,213,.45)',2);
  }
  function sign(x,y,label){
    rr(x-48,y-23,96,34,5,'#98643b','#6d472d',3);
    ctx.fillStyle='#f8e7b8';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(label,x,y-2);
    ctx.fillStyle='#80532f';ctx.fillRect(x-4,y+10,8,22);
  }
  function drawDoor(x,y,label='MASUK'){
    // A clearly readable door with a frame, arch, handle, step and animated glow.
    shadow(x,y+20,34,9);
    rr(x-34,y-76,68,88,10,'#8d5735','#6e422a',4);
    rr(x-26,y-68,52,76,7,'#e7bd82','#f4dfb5',3);
    rr(x-20,y-60,40,68,5,'#9c633c','#74472c',2);
    rr(x-15,y-53,30,59,3,'#bd8652');
    ctx.fillStyle='#f6d77a';ctx.beginPath();ctx.arc(x+10,y-22,3,0,Math.PI*2);ctx.fill();
    rr(x-42,y+9,84,13,4,'#d6b27b','#a87a4b',2);
    ctx.fillStyle='#fff4c7';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText(label,x,y+39);
  }
  function drawWindow(x,y){
    rr(x-23,y-22,46,44,5,'#8d5735','#6b432d',3);
    rr(x-17,y-16,34,32,2,'#a8d5d0','#f3dfb3',2);
    ctx.fillStyle='#fff0c8';ctx.fillRect(x-2,y-16,4,32);ctx.fillRect(x-17,y-2,34,4);
  }
  function drawHouseExterior(x,y){
    shadow(x,y+95,160,18);
    // front garden and house facade
    rr(x-145,y-94,290,185,12,'#e9c99b','#9b6740',5);
    rr(x-162,y-126,324,65,10,'#a85f45','#75422f',4);
    ctx.fillStyle='#c87b56';ctx.beginPath();ctx.moveTo(x-177,y-120);ctx.lineTo(x,y-224);ctx.lineTo(x+177,y-120);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#814a34';ctx.lineWidth=8;ctx.stroke();
    rr(x-35,y-4,70,99,8,'#98603b','#75472d',4);
    rr(x-26,y+5,52,84,5,'#b77b4a');
    ctx.fillStyle='#f6d98b';ctx.beginPath();ctx.arc(x+17,y+46,4,0,Math.PI*2);ctx.fill();
    drawWindow(x-88,y-17);drawWindow(x+88,y-17);
    rr(x-170,y+91,340,16,6,'#a66c45');
    for(let i=0;i<7;i++){flower(x-135+i*45,y+75,.58);}
    sign(x,y-250,'NAYLA HOUSE');
  }
  function drawInterior(zone){
    // Wall and floor, avoiding the previous empty single-colour rooms.
    ctx.fillStyle=zone==='home'?'#e9c99a':'#f4d9cb';ctx.fillRect(110,85,1380,830);
    ctx.fillStyle=zone==='home'?'#f4dfb7':'#f8e8d8';ctx.fillRect(145,120,1310,745);
    // floorboards
    ctx.fillStyle=zone==='home'?'#c99561':'#c99d91';
    ctx.fillRect(145,660,1310,205);
    for(let y=680;y<865;y+=42){ctx.fillStyle='rgba(100,60,38,.13)';ctx.fillRect(145,y,1310,3);}
    for(let x=180;x<1450;x+=120){ctx.fillStyle='rgba(100,60,38,.10)';ctx.fillRect(x,660,2,205);}
    // skirting and wall trim
    ctx.fillStyle=zone==='home'?'#b47b4e':'#b98179';ctx.fillRect(145,645,1310,18);ctx.fillRect(145,120,1310,12);
    // rug and central room warmth
    rr(570,400,470,210,16,zone==='home'?'#d98d75':'#e6b2a1','#fff0d5',5);
    rr(592,420,426,170,12,zone==='home'?'#e9b39a':'#f2cabb','rgba(255,255,255,.5)',2);
    // big clear entrance doorway on south wall
    ctx.fillStyle=zone==='home'?'#9b633d':'#9d6556';ctx.fillRect(720,640,160,30);
    drawDoor(800,685,'KELUAR');
  }
  function drawGarden(){
    const g=ctx.createLinearGradient(0,0,0,MH);g.addColorStop(0,'#a8cb7b');g.addColorStop(1,'#80ae69');ctx.fillStyle=g;ctx.fillRect(0,0,MW,MH);
    // subtle grass speckles rather than harsh checkerboard tiles
    for(let i=0;i<145;i++){
      const x=(i*137)%MW,y=(i*83+31)%MH;
      ctx.fillStyle=i%3===0?'rgba(236,242,175,.42)':'rgba(59,113,63,.16)';
      ctx.fillRect(x,y,2+(i%3),2);
    }
    // winding stone paths
    path(660,0,170,1000,'#d8c69c');path(0,505,1600,112,'#d8c69c');
    path(220,505,110,250,'#d8c69c');path(1280,505,110,250,'#d8c69c');
    // garden beds with tidy flower rows
    for(const [x,y,w,h] of [[80,120,350,185],[1060,110,430,210],[80,760,380,150],[1120,770,360,145]]){
      rr(x,y,w,h,20,'#8e6443','#f0d5a0',5);rr(x+12,y+12,w-24,h-24,14,'#6f9c55','#b17b4b',3);
      for(let xx=x+40;xx<x+w-25;xx+=47)for(let yy=y+38;yy<y+h-15;yy+=48){plant(xx,yy+8,.8);flower(xx,yy,.82);}
    }
    // greenhouse and gazebo
    rr(480,120,245,160,10,'#c8e1d5','#8a6847',6);rr(495,135,215,130,5,'rgba(202,236,224,.72)','#fff1ce',3);
    for(let x=520;x<700;x+=60){ctx.fillStyle='#fff5d8';ctx.fillRect(x,137,5,126);}
    rr(1040,430,180,110,12,'#e6c48f','#9a6b43',4);ctx.fillStyle='#a66b43';ctx.fillRect(1055,435,150,12);
    for(let i=0;i<5;i++)flower(1070+i*34,460,.65);
    // small pond
    ctx.fillStyle='#6bb3b0';ctx.beginPath();ctx.ellipse(300,600,125,65,-.12,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#e6d49f';ctx.lineWidth=10;ctx.stroke();
    for(let i=0;i<5;i++){ctx.fillStyle='#438c75';ctx.beginPath();ctx.ellipse(250+i*35,590+(i%2)*24,13,8,0,0,Math.PI*2);ctx.fill();flower(250+i*35,590+(i%2)*24,.3,'#f4b9c2','#8b4d55');}
    // trees and shrubs placed around edges
    [[80,430],[1500,390],[90,900],[1510,900],[470,420],[1280,650],[920,130]].forEach((p,i)=>tree(p[0],p[1],i%2?1.1:.9));
    [[520,350],[930,330],[960,840],[500,850],[1420,570]].forEach(p=>bush(...p,.9));
    // readable house and studio fronts
    drawHouseExterior(800,355);
    rr(1235,660,245,170,12,'#f1d8b9','#9b6740',5);
    ctx.fillStyle='#a9684e';ctx.beginPath();ctx.moveTo(1215,675);ctx.lineTo(1355,585);ctx.lineTo(1500,675);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#784c37';ctx.lineWidth=7;ctx.stroke();
    drawDoor(1355,770,'ART CORNER');
    drawWindow(1288,700);drawWindow(1420,700);
    sign(1355,560,'ART STUDIO');
    // exits/signposts and flower clusters
    sign(180,420,'COZY LAKE');sign(1440,150,'MEMORY FOREST');
    for(let i=0;i<30;i++){
      const x=40+(i*97)%1500,y=30+(i*151)%940;
      if((x>600&&x<1000&&y>160&&y<560)||(x>1210&&y>560))continue;
      if(i%2===0)flower(x,y,.38,'#ffe07a');else plant(x,y,.5);
    }
  }
  function drawHome(){
    drawInterior('home');
    // kitchen wall
    rr(210,175,350,255,12,'#d9b58c','#a4774c',5);
    rr(235,195,300,95,7,'#f3dfbd','#ad8055',3);
    for(let x=260;x<520;x+=85){rr(x,215,58,55,5,'#b9d4c5','#f6edce',2);}
    // counter, stove, sink
    rr(235,445,320,88,8,'#9c6947','#6f472f',4);
    rr(275,410,78,38,7,'#6b6b64','#e9d4b4',3);
    for(let x=290;x<345;x+=28){ctx.fillStyle='#f6c96d';ctx.beginPath();ctx.arc(x,428,8,0,Math.PI*2);ctx.fill();}
    rr(430,410,80,35,6,'#b5d9d4','#8a6544',3);
    // fridge
    rr(1180,170,175,300,14,'#f2eee0','#9b805f',5);ctx.fillStyle='#c7d8d1';ctx.fillRect(1190,185,155,130);
    ctx.fillStyle='#8d7457';ctx.fillRect(1322,205,6,48);ctx.fillRect(1322,335,6,48);
    // bookshelf, sofa, rug, table
    rr(1120,500,250,105,12,'#9a6044','#70452f',4);rr(1140,520,95,70,8,'#d58b78');rr(1250,520,95,70,8,'#d58b78');
    rr(630,430,300,140,14,'#b67d4d','#81512f',4);rr(650,450,260,95,10,'#f0cda0');
    rr(650,725,320,105,14,'#a96f49','#70482f',4);rr(675,745,270,65,8,'#e5c18c');
    flower(800,720,.7);
    // bookshelf with colourful spines
    rr(1320,190,115,260,7,'#8b5a39','#70452f',4);
    for(let y=220;y<420;y+=55){ctx.fillStyle='#e6c98e';ctx.fillRect(1332,y,90,5);for(let i=0;i<5;i++){ctx.fillStyle=['#c97968','#6c9a79','#e3b95f','#8c79a8'][i%4];ctx.fillRect(1335+i*17,y-32,13,32);}}
    drawDoor(800,685,'KELUAR');
    sign(800,105,'NAYLA’S COZY HOME');
    // warm hanging lights
    for(const x of [380,800,1220]){ctx.strokeStyle='#9a744e';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,120);ctx.lineTo(x,165);ctx.stroke();flower(x,175,.45,'#ffe18b','#a66d3d');}
  }
  function drawArt(){
    drawInterior('art');
    // art studio long worktable
    rr(240,520,420,115,12,'#a66b4a','#75492f',5);rr(260,535,380,70,8,'#d6a16d');
    for(let i=0;i<5;i++){ctx.fillStyle=['#e98b77','#f0c85d','#77a8a0','#8e83b5','#a7bd75'][i];ctx.beginPath();ctx.arc(300+i*65,568,13,0,Math.PI*2);ctx.fill();}
    // easel and canvas
    ctx.strokeStyle='#875536';ctx.lineWidth=12;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(800,570);ctx.lineTo(750,350);ctx.moveTo(800,570);ctx.lineTo(850,350);ctx.moveTo(800,570);ctx.lineTo(800,330);ctx.stroke();
    rr(730,265,140,120,5,'#fff4db','#8c5a37',7);
    // painting
    ctx.fillStyle='#9ec2a0';ctx.fillRect(745,280,110,90);
    ctx.fillStyle='#f5d16c';ctx.beginPath();ctx.arc(800,318,23,0,Math.PI*2);ctx.fill();
    for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.fillStyle='#f8e08d';ctx.beginPath();ctx.arc(800+Math.cos(a)*28,318+Math.sin(a)*28,8,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#5b8c58';ctx.fillRect(796,339,8,25);
    // wall gallery with framed pictures
    for(let i=0;i<4;i++){
      const x=260+i*235;rr(x,170,125,105,5,'#a66b4a','#7b4b31',5);
      rr(x+8,178,109,89,2,['#c6d9c5','#e8c5ad','#c5c4e0','#f1d77d'][i]);
      flower(x+63,220,.75,['#f3c75c','#e99d9d','#e6c5f1','#f3c75c'][i]);
    }
    // shelves and stationery
    rr(1120,200,250,75,7,'#986343','#6d472e',4);
    for(let i=0;i<8;i++){ctx.fillStyle=['#dc8b75','#e9c45e','#83a98d','#a28ac1'][i%4];ctx.fillRect(1140+i*26,210,20,55);}
    rr(1120,530,250,90,8,'#b47a52','#7a4d32',4);
    for(let i=0;i<4;i++){ctx.fillStyle=['#f4ce63','#d98978','#83b1a3','#aa91c5'][i];ctx.fillRect(1140+i*52,545,38,48);}
    sign(800,105,'NAYLA ART STUDIO');
  }
  function drawForest(){
    const grad=ctx.createLinearGradient(0,0,0,MH);grad.addColorStop(0,'#6d9a62');grad.addColorStop(1,'#8db274');ctx.fillStyle=grad;ctx.fillRect(0,0,MW,MH);
    // soft winding trail
    path(680,0,240,1000,'#c8b48a');path(0,430,1600,150,'#c8b48a');
    // fern clusters, mushrooms and varied trees
    for(let i=0;i<22;i++){
      const x=45+(i*173)%1500,y=45+(i*127)%900;
      if(x>650&&x<950&&y>300&&y<800)continue;
      tree(x,y,.7+(i%3)*.16,i%4===0?'pine':'round');
    }
    for(let i=0;i<22;i++){
      const x=60+(i*211)%1480,y=100+(i*157)%820;
      bush(x,y,.6+(i%3)*.12);
    }
    // clearing and old stump
    rr(620,340,360,300,100,'rgba(224,224,164,.18)','rgba(244,234,190,.35)',3);
    rr(370,290,105,72,18,'#9b6945','#70472f',4);rr(383,300,80,50,12,'#c18b5c');
    flower(420,290,.65,'#d9b5e8','#775038');
    // mushrooms
    for(const [x,y] of [[300,650],[1220,730],[540,780],[1320,310],[250,430]]){
      ctx.fillStyle='#f6e7d1';ctx.fillRect(x-5,y-2,10,18);
      ctx.fillStyle='#d97969';ctx.beginPath();ctx.ellipse(x,y-4,15,10,0,Math.PI,Math.PI*2);ctx.fill();
      ctx.fillStyle='#fff1d5';ctx.fillRect(x-7,y-8,4,3);ctx.fillRect(x+4,y-11,4,3);
    }
    // stump and log
    rr(700,690,180,45,15,'#895a3b','#67452f',3);rr(715,677,150,28,12,'#c08a5b');
    // hidden chest glimmer
    rr(1350,420,82,58,8,'#a96d3e','#75482f',4);rr(1358,429,66,18,4,'#e6bd61');rr(1384,447,16,20,3,'#8a5833');
    flower(1390,408,.42,'#f8dc7b');
    sign(800,105,'MEMORY FOREST');
  }
  function drawLake(){
    const grad=ctx.createLinearGradient(0,0,0,MH);grad.addColorStop(0,'#8fc7c1');grad.addColorStop(1,'#559da6');ctx.fillStyle=grad;ctx.fillRect(0,0,MW,MH);
    // grass banks and a large calm lake
    ctx.fillStyle='#91b876';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(1600,0);ctx.lineTo(1600,170);ctx.quadraticCurveTo(1280,230,1100,190);ctx.quadraticCurveTo(750,120,450,210);ctx.quadraticCurveTo(200,270,0,190);ctx.closePath();ctx.fill();
    ctx.fillStyle='#d8c59a';ctx.beginPath();ctx.moveTo(0,190);ctx.quadraticCurveTo(350,280,650,200);ctx.quadraticCurveTo(1050,125,1600,195);ctx.lineTo(1600,270);ctx.quadraticCurveTo(1100,205,700,280);ctx.quadraticCurveTo(300,350,0,270);ctx.closePath();ctx.fill();
    // water ripples: soft horizontal glints, no checker tiles
    for(let i=0;i<55;i++){
      const x=(i*139+Math.sin(ambientClock+i)*18)%1600,y=280+(i*67)%570;
      ctx.strokeStyle=i%3===0?'rgba(229,255,244,.42)':'rgba(40,119,132,.22)';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+18,y-4,x+42,y);ctx.stroke();
    }
    // distant islands
    for(const [x,y] of [[220,430],[1280,380],[1400,740]]){
      ctx.fillStyle='#a2c47c';ctx.beginPath();ctx.ellipse(x,y,95,28,0,0,Math.PI*2);ctx.fill();
      tree(x,y-10,.7);
    }
    // dock with planks and posts
    shadow(850,570,150,20);
    rr(700,430,300,135,8,'#9d704a','#68482f',5);
    for(let y=440;y<560;y+=24){ctx.fillStyle='#c69662';ctx.fillRect(710,y,280,18);ctx.fillStyle='rgba(88,55,35,.3)';ctx.fillRect(710,y+18,280,3);}
    for(const x of [720,980])for(const y of [445,545]){rr(x-9,y-12,18,28,4,'#805438','#5c3d2b',2);}
    sign(850,400,'FISHING DOCK');
    // reeds and lilies
    for(const x of [1100,1160,1230,1330,1420]){
      ctx.strokeStyle='#477d50';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x,780);ctx.lineTo(x-4,710);ctx.stroke();
      ctx.fillStyle='#7b9b4e';ctx.fillRect(x-10,700,12,10);
    }
    for(const [x,y] of [[1120,360],[1260,520],[450,730],[300,590]]){
      ctx.fillStyle='#478e7b';ctx.beginPath();ctx.ellipse(x,y,25,13,-.2,0,Math.PI*2);ctx.fill();
      flower(x,y-2,.35,'#f2b7c4','#8d5360');
    }
    // shell and treasure chest on shore
    rr(460,520,40,22,10,'#e9c6a5','#ae856c',2);ctx.beginPath();ctx.arc(480,521,12,Math.PI,0);ctx.strokeStyle='#fff0dc';ctx.stroke();
    rr(300,690,80,55,8,'#9f693c','#70462d',4);rr(308,700,64,17,4,'#e7bd61');rr(330,716,18,25,3,'#80522f');
    sign(850,105,'COZY LAKE');
    // distant shoreline flowers
    for(let i=0;i<15;i++)flower(50+i*105,210+(i%3)*18,.38,'#ffe07b');
  }

  function drawCat(x,y,scale=1){
    // One persistent companion follows the player in every map.
    shadow(x,y+17*scale,15*scale,5*scale);
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.fillStyle='#f3e5cb';ctx.fillRect(-13,-8,25,20);
    ctx.fillRect(6,-18,18,18);
    ctx.fillStyle='#d3a47a';ctx.fillRect(8,-23,7,9);ctx.fillRect(20,-22,7,8);
    ctx.fillStyle='#604533';ctx.fillRect(11,-12,3,3);ctx.fillRect(21,-12,3,3);
    ctx.fillStyle='#d98b82';ctx.fillRect(16,-6,5,3);
    ctx.fillStyle='#f3e5cb';ctx.fillRect(-20,-2,8,5);
    ctx.strokeStyle='#d3a47a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-12,1);ctx.quadraticCurveTo(-27,-7,-23,-17);ctx.stroke();
    ctx.fillStyle='#e7bd47';ctx.fillRect(8,-25,7,3);
    ctx.restore();
  }
  function drawPlayer(x,y){
    const bob=player.moving?Math.sin(player.frame*13)*2:Math.sin(player.frame*2)*.6;
    shadow(x,y+19,16,6);
    ctx.save();ctx.translate(Math.round(x),Math.round(y+bob));
    // hair behind head
    rr(-12,-32,25,24,5,'#68412f');rr(-15,-24,6,22,3,'#68412f');
    rr(-10,-30,20,20,4,'#f2c99e');
    // eyes
    ctx.fillStyle='#4c3329';ctx.fillRect(-6,-20,3,3);ctx.fillRect(5,-20,3,3);
    // sunflower hair clip
    flower(12,-27,.32);
    // body / outfit
    rr(-11,-10,22,22,5,'#e6a07e','#9c654e',1);
    rr(-10,8,9,13,3,'#704a38');rr(2,8,9,13,3,'#704a38');
    ctx.fillStyle='#f3cba2';ctx.fillRect(-15,-7,5,12);ctx.fillRect(10,-7,5,12);
    ctx.restore();
  }
  function drawProp(o){
    const x=o.x,y=o.y;
    if(o.type==='flower'){
      if(!state.collected.includes(o.id))flower(x,y,.95);
    }else if(o.type==='seed'){
      if(!state.collected.includes(o.id)){rr(x-12,y-8,24,17,5,'#93633c');plant(x,y-5,.5);}
    }else if(o.type==='watering'){
      rr(x-18,y-12,32,22,5,'#8dbbc0','#5b888b',2);rr(x+9,y-18,13,8,4,'#8dbbc0','#5b888b',2);ctx.fillStyle='#d8edf0';ctx.fillRect(x-10,y-8,15,4);
    }else if(o.type==='portal'){
      drawDoor(x,y,o.target==='garden'?'KELUAR':'MASUK');
    }else if(o.type==='stove'){
      rr(x-48,y-25,96,55,8,'#77746d','#514c46',3);for(let i=0;i<3;i++){ctx.fillStyle='#343432';ctx.beginPath();ctx.arc(x-27+i*27,y-5,9,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#c6a16d';ctx.lineWidth=3;ctx.stroke();}
      rr(x-45,y+31,90,10,3,'#b67d50');
    }else if(o.type==='bookcase'){
      rr(x-44,y-60,88,120,5,'#895637','#5f3b28',4);
      for(let row=0;row<3;row++){ctx.fillStyle='#e2c18b';ctx.fillRect(x-36,y-30+row*38,72,5);for(let i=0;i<4;i++){ctx.fillStyle=['#d67f6e','#729b80','#d8b55c','#8b83b3'][(i+row)%4];ctx.fillRect(x-33+i*18,y-55+row*38,14,25);}}
    }else if(o.type==='bed'){
      rr(x-65,y-30,130,70,10,'#8b5638','#65402c',4);rr(x-56,y-22,112,54,8,'#d68d8b');rr(x-52,y-25,43,20,6,'#fff0d4');rr(x+8,y-25,43,20,6,'#fff0d4');
    }else if(o.type==='table'){
      rr(x-65,y-35,130,62,9,'#a96e45','#74482f',4);rr(x-54,y-26,108,44,5,'#d6a16d');flower(x,y-9,.42);
    }else if(o.type==='plant'){
      rr(x-15,y+2,30,28,4,'#b66f53','#80503b',2);plant(x,y-15,1.1);flower(x,y-25,.4);
    }else if(o.type==='easel'){
      ctx.strokeStyle='#865333';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(x,y+45);ctx.lineTo(x-35,y-42);ctx.moveTo(x,y+45);ctx.lineTo(x+35,y-42);ctx.moveTo(x,y+45);ctx.lineTo(x,y-55);ctx.stroke();
      rr(x-49,y-72,98,82,5,'#fff1d3','#8c5938',5);ctx.fillStyle='#9ec5a4';ctx.fillRect(x-40,y-62,80,62);flower(x,y-34,.75);
    }else if(o.type==='brush'){
      ctx.save();ctx.translate(x,y);ctx.rotate(-.55);rr(-6,-24,12,52,4,'#b97c46');rr(-9,-33,18,13,5,'#e8a38d');ctx.restore();
    }else if(o.type==='palette'){
      ctx.fillStyle='#c58d54';ctx.beginPath();ctx.ellipse(x,y,34,24,-.2,0,Math.PI*2);ctx.fill();
      for(let i=0;i<5;i++){ctx.fillStyle=['#e77970','#eec85e','#7eaa8c','#8d82b5','#e5a0b4'][i];ctx.beginPath();ctx.arc(x-17+i*9,y-4+(i%2)*12,5,0,Math.PI*2);ctx.fill();}
    }else if(o.type==='artshelf'){
      rr(x-50,y-50,100,100,5,'#98633e','#6b452f',4);for(let i=0;i<4;i++){ctx.fillStyle=['#e58e7c','#e6c65c','#85aa91','#9d8fc0'][i];ctx.fillRect(x-38+i*20,y-32,15,65);}
    }else if(o.type==='mushroom'){
      ctx.fillStyle='#fff1d9';ctx.fillRect(x-5,y-3,10,20);ctx.fillStyle='#dc8270';ctx.beginPath();ctx.ellipse(x,y-4,17,12,0,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#fff1d9';ctx.fillRect(x-8,y-9,4,3);ctx.fillRect(x+5,y-12,4,3);
    }else if(o.type==='star'){
      flower(x,y,.7,'#ffe178','#a77a3b');ctx.fillStyle='#fff3b5';ctx.fillRect(x-2,y-20,4,40);ctx.fillRect(x-20,y-2,40,4);
    }else if(o.type==='squirrel'){
      shadow(x,y+14,16,5);rr(x-10,y-7,20,22,7,'#bd8052');rr(x+3,y-20,17,17,6,'#d89b68');ctx.fillStyle='#bd8052';ctx.fillRect(x+4,y-27,6,10);ctx.fillRect(x+15,y-26,6,9);ctx.fillStyle='#4b3527';ctx.fillRect(x+8,y-14,3,3);ctx.fillRect(x+17,y-14,3,3);ctx.strokeStyle='#bd8052';ctx.lineWidth=6;ctx.beginPath();ctx.arc(x-13,y-11,13,0,Math.PI*1.6);ctx.stroke();
    }else if(o.type==='stump'){
      rr(x-38,y-20,76,40,9,'#98623e','#68442e',4);rr(x-28,y-26,56,20,8,'#c18a5c');
    }else if(o.type==='chest'){
      if(!state.collected.includes(o.id)){rr(x-32,y-20,64,45,7,'#98613b','#67432d',4);rr(x-28,y-15,56,15,4,'#e5bd5e');rr(x-6,y-4,12,18,3,'#6b452f');}
      else{rr(x-32,y-20,64,45,7,'#98613b','#67432d',4);rr(x-28,y-25,56,14,5,'#e5bd5e');}
    }else if(o.type==='fishing'){
      // The dock itself is part of the scenery. This is the marked spot to fish.
      rr(x-32,y-12,64,24,8,'rgba(255,255,255,.18)','#fff1c5',2);
      ctx.fillStyle='#fff4d4';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText('🎣',x,y+5);
    }else if(o.type==='shell'){
      ctx.fillStyle='#f5d9c4';ctx.beginPath();ctx.arc(x,y,16,Math.PI,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff1df';ctx.lineWidth=3;ctx.stroke();
    }else if(o.type==='lily'){
      ctx.fillStyle='#438c79';ctx.beginPath();ctx.ellipse(x,y,25,12,0,0,Math.PI*2);ctx.fill();flower(x,y-2,.35,'#f4b5c3','#8a5961');
    }else if(o.type==='reeds'){
      for(let i=0;i<4;i++){ctx.strokeStyle='#477e50';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x+i*12,y+22);ctx.lineTo(x+i*12-4,y-30-i%2*10);ctx.stroke();ctx.fillStyle='#9b7c49';ctx.fillRect(x+i*12-8,y-36-i%2*10,8,10);}
    }
  }

  function nearestObject(){
    let best=null,dmin=Infinity;
    for(const o of objects[state.zone]||[]){
      const oneShot=['flower','seed','book','brush','mushroom','star','chest','shell'];
      if(oneShot.includes(o.type)&&state.collected.includes(o.id))continue;
      const d=Math.hypot(o.x-player.x,o.y-player.y);
      if(d<dmin){best=o;dmin=d;}
    }
    return dmin<105?best:null;
  }
  function interact(){
    const o=nearestObject();
    if(!o){say('🌼 Dekati pintu, benda, atau karakter sampai muncul petunjuk interaksi.');return;}
    switch(o.type){
      case 'flower':addItem('sunflower',o.id,20);break;
      case 'seed':addItem('seed',o.id,12);break;
      case 'portal':changeZone(o.target,true);break;
      case 'watering':
        if(!state.activities.watered){completeActivity('watered','💧 Kebun tersiram! Bunga-bunga jadi segar.',20);state.inventory.seed=(state.inventory.seed||0)+1;updateUI();save();}
        else say('🌱 Tanaman sudah disiram. Terima kasih sudah merawat kebun!');
        break;
      case 'stove':
        if(!state.activities.tea){completeActivity('tea','🍵 Teh hangat berhasil dibuat di dapur!',30);state.inventory.tea=(state.inventory.tea||0)+1;save();}
        else say('🍵 Ketel masih hangat. Kamu sudah membuat teh hari ini.');
        break;
      case 'bookcase':
        if(addItem('book','home-book',18))say('📖 Kamu membaca kisah tentang seorang gadis yang membangun taman penuh bunga.');
        else say('📖 Buku ini sudah kamu baca. Ceritanya tetap indah!');
        break;
      case 'bed':say('🛏️ Kamu beristirahat sejenak. Rasanya nyaman sekali.');break;
      case 'table':say('🫖 Ada cangkir teh dan catatan kecil: “Jangan lupa menikmati prosesnya.”');break;
      case 'plant':say('🪴 Tanaman kecil ini tumbuh subur karena dirawat setiap hari.');break;
      case 'easel':
        if(!state.activities.painting){completeActivity('painting','🖼️ Lukisan bunga mataharimu selesai!',35);state.inventory.paint=(state.inventory.paint||0)+1;save();}
        else say('🎨 Lukisanmu sudah selesai. Coba lihat koleksi di dinding!');
        break;
      case 'brush':addItem('brush',o.id,10);break;
      case 'palette':say('🎨 Pilih warna favoritmu: kuning matahari, hijau daun, dan peach lembut.');break;
      case 'artshelf':say('🖼️ Galeri mini: karya-karya Nayla dipajang di sini. Setiap gambar punya cerita.');break;
      case 'mushroom':addItem('mushroom',o.id,15);break;
      case 'star':addItem('star',o.id,30);break;
      case 'squirrel':
        if(!state.activities.forestTalk){completeActivity('forestTalk','🐿️ Tupai bercerita tentang bintang yang tersembunyi di hutan.',15);}
        else say('🐿️ Tupai: “Coba cari kilau kecil di dekat pepohonan!”');
        break;
      case 'stump':say('🌳 Tunggul tua ini menjadi tempat duduk para penghuni hutan. Ada ukiran bunga kecil di sisinya.');break;
      case 'chest':
        if(addItem('pearl',o.id,35))say('💎 Peti terbuka! Kamu menemukan mutiara berkilau.');
        else say('📦 Peti ini sudah kamu buka. Tidak ada yang tersisa di dalamnya.');
        break;
      case 'fishing':startFishing();break;
      case 'shell':
        if(addItem('pearl',o.id,12))say('🐚 Kamu menemukan kerang cantik di tepi air!');
        else say('🐚 Kamu sudah mengambil kerang ini.');
        break;
      case 'lily':say('🪷 Bunga teratai mengapung pelan di atas air yang tenang.');break;
      case 'reeds':say('🌾 Rerumputan bergoyang tertiup angin. Ada capung kecil di antaranya.');break;
    }
    updateUI();
  }

  function startFishing(){
    if(fishing){catchFish();return;}
    fishing=true;fishReadyAt=performance.now()+1800+Math.random()*2300;
    say('🎣 Kail sudah dilempar! Tunggu sampai pelampung bergerak, lalu tekan E secepatnya.',6000);
    clearTimeout(fishTimer);
    fishTimer=setTimeout(()=>{
      if(fishing){say('🐟 Ada ikan yang menggigit! CEPAT tekan E untuk menariknya!',2500);sound(900,.13);}
    },Math.max(500,fishReadyAt-performance.now()));
  }
  function catchFish(){
    const now=performance.now();
    if(!fishing){say('🎣 Dekati dermaga dan tekan E untuk mulai memancing.');return;}
    if(now<fishReadyAt){say('🌊 Belum ada gigitan... tunggu sebentar!');return;}
    fishing=false;clearTimeout(fishTimer);
    state.activities.fishing=(state.activities.fishing||0)+1;
    state.inventory.fish=(state.inventory.fish||0)+1;state.xp+=25;
    updateUI();save();sound(780,.15);say(`🐟 Berhasil! Kamu menangkap ikan ke-${state.activities.fishing}. +25 XP`,3600);
  }

  function draw(){
    const z=state.zone;
    if(z==='garden')drawGarden();
    else if(z==='home')drawHome();
    else if(z==='art')drawArt();
    else if(z==='forest')drawForest();
    else drawLake();
  }
  function update(dt){
    let dx=0,dy=0;
    if(keys.has('ArrowLeft')||keys.has('a'))dx--;
    if(keys.has('ArrowRight')||keys.has('d'))dx++;
    if(keys.has('ArrowUp')||keys.has('w'))dy--;
    if(keys.has('ArrowDown')||keys.has('s'))dy++;
    const len=Math.hypot(dx,dy)||1;
    player.moving=!!(dx||dy);
    if(player.moving){
      dx/=len;dy/=len;player.x=clamp(player.x+dx*player.speed*dt,45,MW-45);player.y=clamp(player.y+dy*player.speed*dt,45,MH-45);
      if(Math.abs(dx)>.1)player.dir=dx<0?'left':'right';else if(Math.abs(dy)>.1)player.dir=dy<0?'up':'down';
      player.frame+=dt;
    }else player.frame+=dt*.3;
    // Smooth, persistent companion following the player's trail in all areas.
    const tx=player.x-(player.dir==='left'?-42:player.dir==='right'?42:0);
    const ty=player.y+(player.dir==='up'?44:player.dir==='down'?-38:10);
    const vx=tx-companion.x,vy=ty-companion.y,dist=Math.hypot(vx,vy);
    if(dist>250){companion.x=player.x-40;companion.y=player.y+28;}
    else if(dist>8){const follow=Math.min(1,dt*(dist>80?5.5:3.5));companion.x+=vx*follow;companion.y+=vy*follow;}
    companion.frame+=dt*7;
    ambientClock+=dt;rainClock+=dt;
  }
  function render(){
    ctx.clearRect(0,0,W,H);
    // camera follow, with smooth easing
    const targetX=clamp(player.x-W/2,0,MW-W),targetY=clamp(player.y-H/2,0,MH-H);
    camera.x+=(targetX-camera.x)*.12;camera.y+=(targetY-camera.y)*.12;
    ctx.save();ctx.translate(-Math.round(camera.x),-Math.round(camera.y));
    draw();
    // soft animated ambient details
    if(state.zone==='garden'){
      for(let i=0;i<8;i++){
        const x=250+i*165+Math.sin(ambientClock*1.4+i)*14,y=170+(i%3)*210+Math.cos(ambientClock+i)*8;
        ctx.fillStyle='#fff4cf';ctx.beginPath();ctx.arc(x,y,2.5,0,Math.PI*2);ctx.fill();
      }
    }
    // objects are drawn before characters so they can be approached from any side
    for(const o of objects[state.zone]||[])drawProp(o);
    // single companion, drawn in the active area and never duplicated
    drawCat(companion.x,companion.y,.9);
    drawPlayer(player.x,player.y);
    ctx.restore();

    // time-of-day tint and weather are overlays, not noisy ground textures.
    if(state.night){
      ctx.fillStyle='rgba(34,48,75,.28)';ctx.fillRect(0,0,W,H);
      for(let i=0;i<35;i++){const x=(i*89+13)%W,y=(i*47+20)%H;ctx.fillStyle='rgba(255,245,190,.8)';ctx.fillRect(x,y,2,2);}
    }
    if(state.weather==='rain'){
      ctx.strokeStyle='rgba(225,245,244,.58)';ctx.lineWidth=1.5;
      for(let i=0;i<50;i++){const x=(i*83+rainClock*210)%W,y=(i*61+rainClock*360)%H;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-5,y+11);ctx.stroke();}
    }
    // prompt with object-specific action, easier to understand than generic text
    nearby=nearestObject();
    if(nearby){
      ui.hint.style.display='block';
      ui.hint.innerHTML=`<kbd>E</kbd> ${interactNames[nearby.type]||'Interaksi'}`;
    }else{
      ui.hint.style.display='none';
      if(fishing)ui.hint.style.display='block',ui.hint.textContent='🎣 Tunggu ikan menggigit...';
    }
  }
  let renderFailed=false;
  function loop(now){
    const dt=Math.min((now-last)/1000,.04);last=now;
    try{
      update(dt);render();
    }catch(err){
      if(!renderFailed){
        renderFailed=true;
        console.error('[Nayla Sunflower World] Render error:',err);
        ctx.clearRect(0,0,W,H);
        ctx.fillStyle='#f8edcf';ctx.fillRect(0,0,W,H);
        ctx.fillStyle='#704b2d';ctx.textAlign='center';
        ctx.font='bold 22px system-ui';ctx.fillText('Oops! Dunia Nayla belum bisa dimuat.',W/2,H/2-18);
        ctx.font='14px system-ui';ctx.fillText('Coba refresh halaman dan pastikan semua folder project ikut diekstrak.',W/2,H/2+18);
      }
    }
    requestAnimationFrame(loop);
  }

  window.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();
    if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();
    if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(k))keys.add(k);
    if(k==='e'||k===' '){if(fishing)catchFish();else interact();}
  });
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur',()=>keys.clear());
  document.querySelectorAll('[data-move]').forEach(btn=>{
    const map={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'},key=map[btn.dataset.move];
    const start=e=>{e.preventDefault();keys.add(key);};
    const stop=e=>{e.preventDefault();keys.delete(key);};
    btn.addEventListener('pointerdown',start);['pointerup','pointerleave','pointercancel'].forEach(ev=>btn.addEventListener(ev,stop));
  });
  $('touchInteract').addEventListener('click',()=>{if(fishing)catchFish();else interact();});
  canvas.addEventListener('click',()=>{if(nearby){if(fishing)catchFish();else interact();}});

  updateUI();
  say('🌻 Selamat datang di Sunflower World! Jelajahi kebun, masuk ke rumah atau studio lewat pintu, dan ajak si kucing berjalan bersamamu.',6500);
  requestAnimationFrame(loop);
})();
