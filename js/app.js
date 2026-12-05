
const navButtons=document.querySelectorAll('.nav button');
const pages=document.querySelectorAll('.page');
function showPage(id){
  pages.forEach(p=>p.classList.toggle('active',p.id===id));
  navButtons.forEach(b=>b.classList.toggle('active',b.dataset.page===id));
  window.scrollTo({top:0,behavior:'smooth'});
}
navButtons.forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
document.querySelectorAll('[data-goto]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.goto)));

const photo=document.getElementById('portrait'),canvas=document.getElementById('pixelCanvas'),ctx=canvas.getContext('2d'),wrap=document.getElementById('portraitWrap');
let transformed=false;
function makePixelPortrait(){
  const w=42,h=52;canvas.width=w;canvas.height=h;
  ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,w,h);ctx.drawImage(photo,0,0,w,h);
}
photo.addEventListener('load',makePixelPortrait);if(photo.complete)makePixelPortrait();
document.getElementById('transform').addEventListener('click',()=>{
  transformed=!transformed;if(transformed)makePixelPortrait();
  wrap.classList.toggle('pixel',transformed);
  flowerBurst(document.getElementById('transform').getBoundingClientRect());
  toast(transformed?'✨ Pixel transformation unlocked!':'🌼 Back to the real world!');
});
function flowerBurst(rect){
  ['✿','✨','🌸','✿','🌼','✨','🌸','✿'].forEach((s,i)=>{
    const el=document.createElement('span');el.className='petal';el.textContent=s;
    el.style.left=(rect.left+rect.width/2+(Math.random()*70-35))+'px';
    el.style.top=(rect.top+rect.height/2)+'px';el.style.setProperty('--dx',(Math.random()*190-95)+'px');
    document.body.appendChild(el);setTimeout(()=>el.remove(),950);
  });
}
let toastTimer;
function toast(message){const t=document.getElementById('toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),1900);}

const cat=document.getElementById('cat');
const catSprite=document.getElementById('catSprite');
const catBubble=document.getElementById('catBubble');
const catCage=document.getElementById('catCage');
const worldElement=document.getElementById('world');
let catX=window.innerWidth*0.08, catY=window.innerHeight-62;
let catVX=1.8, catVY=0, fleeing=false, lastThreat=0, lastPointer={x:-9999,y:-9999};
let catState='day', cageTimeout=null;
const catSize=62, safeDistance=145;

function placeCat(){
  cat.style.left=catX+'px';
  cat.style.top=catY+'px';
  cat.style.bottom='auto';
  cat.style.transform=catVX<0?'scaleX(-1)':'scaleX(1)';
}
function setCatForWorld(isNight){
  clearTimeout(cageTimeout);
  fleeing=false;catVY=0;catCage.classList.remove('show');
  cat.classList.remove('sleeping','run');
  if(isNight){
    catState='sleeping';
    cat.classList.add('sleeping');
    catSprite.textContent='🐈';
    catBubble.textContent='JANGAN GANGGU! Aku sedang tidur 💤';
    cat.style.left='11%';cat.style.top='auto';cat.style.bottom='25px';
    cat.style.transform='none';
    cat.setAttribute('aria-label','Kucing sedang tidur di atas kasur. Klik atau dekati untuk mengganggunya.');
  }else{
    catState='day';
    catSprite.textContent='🐈';
    catBubble.textContent='meow! catch me if you can';
    cat.style.display='flex';
    cat.setAttribute('aria-label','Kucing sedang berjalan. Coba dekati!');
    catX=Math.min(catX,window.innerWidth-catSize-4);
    catY=window.innerHeight-62;catVX=1.8;placeCat();
  }
}
function disturbSleepingCat(){
  if(catState!=='sleeping')return;
  catState='caged';
  cat.classList.remove('sleeping');
  cat.style.display='none';
  catCage.classList.add('show');
  toast('😾 Meong! Aku pindah ke kandang karena diganggu!');
}
function runFromPointer(x,y){
  if(catState==='sleeping'){
    const rect=cat.getBoundingClientRect();
    const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    if(Math.hypot(cx-x,cy-y)<safeDistance)disturbSleepingCat();
    return;
  }
  if(catState!=='day')return;
  const cx=catX+catSize/2,cy=catY+catSize/2;
  let dx=cx-x,dy=cy-y,dist=Math.hypot(dx,dy)||1;
  if(dist<safeDistance){
    fleeing=true;lastThreat=performance.now();
    dx/=dist;dy/=dist;catVX+=dx*2.8;catVY+=dy*2.8;
    const speed=Math.hypot(catVX,catVY);
    if(speed>8){catVX=catVX/speed*8;catVY=catVY/speed*8;}
    cat.classList.add('run');
  }
}
document.addEventListener('mousemove',e=>{
  lastPointer={x:e.clientX,y:e.clientY};
  runFromPointer(e.clientX,e.clientY);
});
cat.addEventListener('mouseenter',()=>runFromPointer(lastPointer.x,lastPointer.y));
cat.addEventListener('click',()=>{
  if(catState==='sleeping'){disturbSleepingCat();return;}
  if(catState==='caged'){toast('🤫 Kucingnya sedang ngambek di kandang. Tunggu pagi ya!');return;}
  toast('Hampir saja tertangkap! Meong! 🐾');
});
cat.addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();cat.click();}
});
let lastFrame=performance.now(),idleDirection=1;
function animateCat(now){
  const dt=Math.min((now-lastFrame)/16.67,2);lastFrame=now;
  if(catState==='day'){
    const maxX=window.innerWidth-catSize-4,maxY=window.innerHeight-catSize-5;
    if(fleeing&&now-lastThreat>1150){
      fleeing=false;cat.classList.remove('run');
      catY=window.innerHeight-62;catVY=0;catVX=idleDirection*1.8;
    }
    if(fleeing){
      catX+=catVX*dt;catY+=catVY*dt;
      catVX*=Math.pow(.985,dt);catVY*=Math.pow(.985,dt);
      if(catX<2||catX>maxX){catX=Math.max(2,Math.min(maxX,catX));catVX*=-.8;}
      if(catY<2||catY>maxY){catY=Math.max(2,Math.min(maxY,catY));catVY*=-.8;}
    }else{
      catY=window.innerHeight-62;catX+=catVX*dt;
      if(catX>maxX){catX=maxX;idleDirection=-1;catVX=-1.8;}
      if(catX<2){catX=2;idleDirection=1;catVX=1.8;}
    }
    placeCat();
  }
  requestAnimationFrame(animateCat);
}
placeCat();requestAnimationFrame(animateCat);
window.addEventListener('resize',()=>{
  catX=Math.min(catX,window.innerWidth-catSize-4);
  if(catState==='day'&&!fleeing)catY=window.innerHeight-62;
});
const catWorldObserver=new MutationObserver(()=>{
  setCatForWorld(worldElement.classList.contains('night'));
});
catWorldObserver.observe(worldElement,{attributes:true,attributeFilter:['class']});
setCatForWorld(worldElement.classList.contains('night'));
// Optional day/night toggle: double-click the sky to change the world mood.
document.getElementById('world').addEventListener('dblclick',()=>{
  const night = document.getElementById('world').classList.toggle('night');
  const mode = document.getElementById('worldMode');
  if(mode) mode.textContent = night ? '🌙 Malam' : '☀️ Siang';
  toast(night?'🌙 Dunia mulai mengantuk.':'☀️ Hari baru yang cerah!');
});

// Mini-game: collect five flowers to earn XP.
(() => {
  const flowers = [...document.querySelectorAll('.collectible')];
  const flowerCount = document.getElementById('flowerCount');
  const xpCount = document.getElementById('xpCount');
  const xpBar = document.getElementById('xpBar');
  const world = document.getElementById('world');
  const modeButton = document.getElementById('worldMode');
  let collected = 0;
  let isNight = false;
  flowers.forEach((flower) => {
    flower.addEventListener('click', () => {
      if (flower.classList.contains('collected')) return;
      flower.classList.add('collected');
      collected += 1;
      flowerCount.textContent = `${collected}/5`;
      xpCount.textContent = String(collected * 20);
      xpBar.style.width = `${collected * 20}%`;
      if (typeof toast === 'function') toast(collected === 5 ? '🏆 Quest selesai! Kamu menemukan semua bunga ajaib!' : `✨ +20 XP! Bunga ${collected} berhasil dikumpulkan!`);
      if (typeof flowerBurst === 'function') flowerBurst(flower.getBoundingClientRect());
      if (collected === 5) document.querySelector('.world-quest').innerHTML = '<span>✧ QUEST COMPLETE</span> Semua bunga terkumpul <b>🏆 +100 XP</b>';
    }, { once: true });
  });
  modeButton.addEventListener('click', () => {
    isNight = !isNight;
    world.classList.toggle('night', isNight);
    modeButton.textContent = isNight ? '🌙 Malam' : '☀️ Siang';
    toast(isNight ? '🌙 Senja turun di Nayla’s Valley...' : '☀️ Matahari kembali menyinari lembah!');
  });
})();

