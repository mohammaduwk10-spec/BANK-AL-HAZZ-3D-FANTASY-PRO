import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = id => document.getElementById(id);
const money = n => Math.max(0,Math.round(n)).toLocaleString('en-US')+' ج';
const players = [
 {id:0,name:'أنت',color:0x087cff,css:'#087cff',emoji:'👦🏻',cash:15000,pos:0,owned:[],human:true,alive:true},
 {id:1,name:'أحمد',color:0xe72f3e,css:'#e72f3e',emoji:'🧑🏻‍🦱',cash:15000,pos:0,owned:[],human:false,alive:true},
 {id:2,name:'سارة',color:0xe934a6,css:'#e934a6',emoji:'👩🏻',cash:15000,pos:0,owned:[],human:false,alive:true},
 {id:3,name:'محمود',color:0x8d3ce8,css:'#8d3ce8',emoji:'👦🏽',cash:15000,pos:0,owned:[],human:false,alive:true}
];
const egyptNames=['البداية','القاهرة','الجيزة','شركة الاتصالات','أسيوط','سوهاج','قنا','الذهاب للسجن','الأقصر','محطة القطار','أسوان','بني سويف','الفيوم','طنطا','المنصورة','محطة السكة الحديد','بورسعيد','الإسماعيلية','الاستراحة','السويس','دمياط','دمنهور','شركة الكهرباء','الإسكندرية','طنطا الجديدة','الزقازيق','المنوفية','فرصة','الغردقة','شرم الشيخ','محطة الميناء','المنيا','الواحات','ضريبة','مرسى مطروح','صندوق الحظ'];
const worldNames=['البداية','القاهرة','لندن','شركة الطيران','باريس','روما','مدريد','الذهاب للسجن','نيويورك','محطة القطار','طوكيو','سنغافورة','دبي','برلين','موسكو','محطة السكة الحديد','إسطنبول','الرياض','الاستراحة','سيدني','تورونتو','دلهي','شركة الطاقة','أمستردام','بكين','هونغ كونغ','ريو دي جانيرو','فرصة','كيب تاون','نيروبي','محطة الميناء','فيينا','أثينا','ضريبة','مكة','صندوق الحظ'];
const boardData = Array.from({length:36},(_,i)=>{
 const name=egyptNames[i]; const type=[0,7,18,27,33,35].includes(i)?'special':([3,9,15,22,30].includes(i)?'utility':'property');
 return {id:i,name,type,price:type==='property'?900+(i%6)*260:type==='utility'?2200:0,baseRent: type==='property'?130+(i%6)*55:type==='utility'?350:0,owner:null,level:0};
});
let map='egypt', current=0, rolled=false, canBuy=false, currentTile=null, scene,camera,renderer,controls,tokenMeshes=[],tileMeshes=[],boardGroup,rotating=true,gameStarted=false;
const toast = msg=>{ $('toast').textContent=msg; $('toast').classList.add('show'); setTimeout(()=>$('toast').classList.remove('show'),2100); };
function addLog(msg){const el=$('log');el.innerHTML='<div>• '+msg+'</div>'+el.innerHTML;}
function updateUI(){
 $('turnLabel').textContent=players[current].alive?`دور ${players[current].name}`:'انتهت اللعبة';
 $('phaseLabel').textContent=rolled?'اختر الإجراء المناسب':'ارمِ النرد لبدء الدور';
 $('menuCash').textContent=money(players[0].cash);$('bankCash').textContent=money(100000-players.reduce((s,p)=>s+p.cash,0));
 $('players').innerHTML=players.map(p=>`<div class="player-card ${p.id===current?'active':''}" style="--pc:${p.css};opacity:${p.alive?1:.35}"><div class="avatar" style="--pc:${p.css}">${p.emoji}</div><div class="player-info"><b>${p.name}</b><small>${money(p.cash)} · 🏠 ${p.owned.length}</small></div></div>`).join('');
 $('buyBtn').disabled=!(rolled&&canBuy&&players[current].human);$('upgradeBtn').disabled=!(rolled&&currentTile?.owner===current&&currentTile.type==='property'&&players[current].human&&currentTile.level<5);$('rentBtn').disabled=true;
 $('endBtn').disabled=!rolled||!players[current].human;$('rollBtn').disabled=rolled||!players[current].human;
}
function init3D(){
 const host=$('scene');scene=new THREE.Scene();scene.background=new THREE.Color(0x102a3b);scene.fog=new THREE.Fog(0x102a3b,22,48);
 camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(13,19,23);
 renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;host.appendChild(renderer.domElement);
 controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.target.set(0,0,0);controls.minDistance=13;controls.maxDistance=36;controls.maxPolarAngle=Math.PI/2.15;
 scene.add(new THREE.HemisphereLight(0xbfe4ff,0x47331d,2));
 const sun=new THREE.DirectionalLight(0xffe0a3,3);sun.position.set(-8,16,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
 buildBoard();
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};new ResizeObserver(resize).observe(host);resize();
 function animate(){requestAnimationFrame(animate);if(rotating&&!controls.enabled)boardGroup.rotation.y+=.001;controls.update();renderer.render(scene,camera);}animate();
}
function mat(color,rough=.72,metal=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});}
function box(parent,w,h,d,x,y,z,material,bevel=false){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function tilePosition(i){
 const side=Math.floor(i/9),k=i%9,lo=-9,step=2.25;
 if(side===0)return [lo+k*step,0,-9];
 if(side===1)return [9,0,lo+k*step];
 if(side===2)return [9-k*step,0,9];
 return [-9,0,9-k*step];
}
function buildBoard(){
 if(boardGroup)scene.remove(boardGroup);boardGroup=new THREE.Group();scene.add(boardGroup);tileMeshes=[];tokenMeshes=[];
 const ground=mat(0x173f42),gold=mat(0xd9a13a,.35,.65),dark=mat(0x152a3d),sand=mat(map==='egypt'?0xc9a56b:0x8296a8);
 box(boardGroup,22,.55,22,0,-.42,0,dark);
 box(boardGroup,21.7,.12,21.7,0,-.08,0,gold);
 box(boardGroup,19.4,.08,19.4,0,.02,0,ground);
 // central water and landmarks
 const water=new THREE.Mesh(new THREE.BoxGeometry(8,.06,5),mat(map==='egypt'?0x168ec1:0x367bb5,.25));water.position.set(0,.13,0);boardGroup.add(water);
 if(map==='egypt'){
   // pyramids
   for(const [x,z,s] of [[-3,-1,2.3],[-.8,-2,1.55],[2.3,1,1.2]]){
    const p=new THREE.Mesh(new THREE.ConeGeometry(s, s*1.25,4),mat(0xe7c27d));p.rotation.y=Math.PI/4;p.position.set(x,.45+s*.55,z);p.castShadow=true;boardGroup.add(p);
   }
   // sphinx-like landmark
   const sph=box(boardGroup,1.4,.7,.65,3.3,.55,-2,mat(0xd5b77c));const head=new THREE.Mesh(new THREE.SphereGeometry(.38,16,12),mat(0xd5b77c));head.position.set(3.3,1.15,-2);boardGroup.add(head);
   for(let n=0;n<5;n++){const palm=new THREE.Group();palm.position.set(-4+n*2,.2,3.5);const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,1.4,8),mat(0x9b642d));trunk.position.y=.7;palm.add(trunk);for(let j=0;j<6;j++){const leaf=new THREE.Mesh(new THREE.ConeGeometry(.16,1.3,5),mat(0x27934e));leaf.position.set(Math.cos(j*Math.PI/3)*.35,1.45,Math.sin(j*Math.PI/3)*.35);leaf.rotation.z=Math.cos(j*Math.PI/3)*.9;leaf.rotation.x=Math.sin(j*Math.PI/3)*.8;palm.add(leaf);}boardGroup.add(palm);}
   // obelisk
   box(boardGroup,.28,2.4,.28,4.2,1.2,2.5,mat(0xe5c47d));const tip=new THREE.Mesh(new THREE.ConeGeometry(.2,.5,4),gold);tip.position.set(4.2,2.65,2.5);boardGroup.add(tip);
 }else{
   for(let n=0;n<12;n++){const h=.7+(n%4)*.42;box(boardGroup,.65,h,.65,-4+(n%4)*2.5,.2+h/2,-3+Math.floor(n/4)*2.3,mat([0x7ea6bf,0xc3a37b,0x6c879a][n%3]));}
   const globe=new THREE.Mesh(new THREE.SphereGeometry(1.25,24,16),mat(0x2d8dbe,.35));globe.position.set(0,1.15,0);boardGroup.add(globe);
 }
 // tiles around perimeter
 for(let i=0;i<36;i++){
  const [x,_,z]=tilePosition(i),d=boardData[i];const w= i%9===0?2.05:2.05,dep=2.05;
  const tileMat=mat(d.type==='special'?0x9d3a25:(i%2?0xf3e5c9:0xe7d3ad));
  const tile=box(boardGroup,w,.32,dep,x,.17,z,tileMat);tileMeshes.push(tile);
  box(boardGroup,w,.09,dep,x,.36,z,gold);
  if(d.type==='property'||d.type==='utility'){
    box(boardGroup,w,.13,dep*.18,x,.48,z-(sideFor(i)===0||sideFor(i)===2?-.76:0),mat([0x1687df,0xe83c4e,0x28a66a,0xd6a02d,0x8d52d7][Math.floor(i/4)%5]));
  }
  const label=makeLabel((map==='egypt'?d.name:worldNames[i]),d.type==='special'?0xffe3a1:0x14263a);
  label.position.set(x,.58,z);label.rotation.x=-Math.PI/2;label.scale.set(.95,.36,1);boardGroup.add(label);
 }
 // corner posts
 for(const [x,z] of [[-9,-9],[9,-9],[9,9],[-9,9]]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.42,.5,.75,8),gold);c.position.set(x,.3,z);boardGroup.add(c);}
 // player tokens
 players.forEach((p,i)=>{const g=createToken(p);boardGroup.add(g);tokenMeshes.push(g);positionToken(p);});
}
function sideFor(i){return Math.floor(i/9);}
function makeLabel(text,color){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d');c.clearRect(0,0,512,128);c.fillStyle='#fff';c.font='bold 52px Tahoma,Arial';c.textAlign='center';c.textBaseline='middle';c.shadowColor='#fff';c.shadowBlur=2;c.fillText(text,256,64,490);const tex=new THREE.CanvasTexture(canvas);const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}));return m;
}
function createToken(p){
 const g=new THREE.Group();const base=new THREE.Mesh(new THREE.CylinderGeometry(.43,.48,.18,24),mat(p.color,.3,.4));base.position.y=.15;g.add(base);
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.24,.58,5,10),mat(p.color));body.position.y=.72;g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.25,18,14),mat(0xf0c49b));head.position.y=1.28;g.add(head);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.26,16,10,0,Math.PI*2,0,Math.PI/2),mat(p.id===2?0x512b21:0x30251f));hair.position.y=1.39;g.add(hair);
 const face=new THREE.Mesh(new THREE.BoxGeometry(.24,.08,.025),mat(0x33231d));face.position.set(0,1.27,.23);g.add(face);
 g.userData.playerId=p.id;return g;
}
function positionToken(p){
 const g=tokenMeshes[p.id];if(!g)return;const [x,_,z]=tilePosition(p.pos);const offsets=[[-.42,.42],[.42,.42],[-.42,-.42],[.42,-.42]][p.id];g.position.set(x+offsets[0],.45,z+offsets[1]);
}
function moveToken(p,steps){
 return new Promise(resolve=>{let done=0;const step=()=>{p.pos=(p.pos+1)%36;if(p.pos===0){p.cash+=2000;toast(`${p.name} مرّ بالبداية وحصل على 2,000 ج`);}positionToken(p);updateUI();done++;if(done<steps)setTimeout(step,180);else resolve();};step();});
}
function showTile(p){
 const t=boardData[p.pos];currentTile=t;canBuy=false;
 if(t.type==='property'||t.type==='utility'){
  if(t.owner===null){canBuy=true;$('actionCard').innerHTML=`<h3>${t.name}</h3><p>عقار متاح للشراء بسعر <b>${money(t.price)}</b>. الإيجار الأساسي ${money(t.baseRent)}.</p>`;}
  else if(t.owner!==p.id){const rent=Math.round(t.baseRent*(1+t.level*.7));p.cash-=rent;players[t.owner].cash+=rent;$('actionCard').innerHTML=`<h3>دفع إيجار</h3><p>${p.name} دفع ${money(rent)} إلى ${players[t.owner].name} عن ${t.name}.</p>`;addLog(`${p.name} دفع ${money(rent)} إيجارًا.`);if(p.cash<0)p.cash=0;}
  else $('actionCard').innerHTML=`<h3>عقارك: ${t.name}</h3><p>مستوى التطوير ${t.level}/5. الإيجار الحالي ${money(Math.round(t.baseRent*(1+t.level*.7)))}.</p>`;
 }else if(p.pos===7){p.pos=2;positionToken(p);$('actionCard').innerHTML='<h3>زيارة السجن</h3><p>تم إيقافك دورًا واحدًا في السجن.</p>';p.skip=true;}
 else if(p.pos===18){p.cash+=1500;$('actionCard').innerHTML='<h3>استراحة</h3><p>مكافأة استراحة 1,500 ج.</p>';}
 else if(p.pos===27||p.pos===35){const v=(Math.floor(Math.random()*5)+1)*400;p.cash+=p.pos===27?v:-v;$('actionCard').innerHTML=`<h3>بطاقة حظ</h3><p>${p.pos===27?'ربحت':'دفعت'} ${money(v)}.</p>`;}
 else if(p.pos===33){p.cash-=1000;$('actionCard').innerHTML='<h3>ضريبة</h3><p>تم خصم 1,000 ج.</p>';}
 else $('actionCard').innerHTML=`<h3>${t.name}</h3><p>استمتع بزيارتك. تابع دورك!</p>`;
 updateUI();
}
async function roll(){
 if(rolled||!players[current].human)return;rolled=true;$('rollBtn').disabled=true;const n=1+Math.floor(Math.random()*6);$('dice').textContent=['⚀','⚁','⚂','⚃','⚄','⚅'][n-1];toast(`نتيجة النرد: ${n}`);await moveToken(players[current],n);showTile(players[current]);updateUI();
}
function buy(){
 const p=players[current],t=currentTile;if(!t||!canBuy||p.cash<t.price)return toast('الرصيد غير كافٍ أو العقار غير متاح');
 p.cash-=t.price;t.owner=p.id;p.owned.push(t.id);canBuy=false;addLog(`${p.name} اشترى ${t.name} مقابل ${money(t.price)}.`);toast('تم شراء العقار!');updateUI();
}
function upgrade(){
 const p=players[current],t=currentTile;if(!t||t.owner!==p.id||t.level>=5)return;
 const cost=Math.round(t.price*(.38+t.level*.12));if(p.cash<cost)return toast('الرصيد غير كافٍ للتطوير');
 p.cash-=cost;t.level++;addLog(`${p.name} طوّر ${t.name} إلى المستوى ${t.level}.`);$('actionCard').innerHTML=`<h3>تم تطوير ${t.name}</h3><p>المستوى ${t.level}/5. الإيجار الجديد ${money(Math.round(t.baseRent*(1+t.level*.7)))}.</p>`;updateUI();
}
function endTurn(){if(!rolled)return;rolled=false;current=(current+1)%4;while(!players[current].alive)current=(current+1)%4;updateUI();if(!players[current].human)setTimeout(aiTurn,850);}
async function aiTurn(){
 const p=players[current];if(p.skip){p.skip=false;addLog(`${p.name} تخطى الدور بسبب السجن.`);rolled=true;endTurn();return;}
 rolled=true;const n=1+Math.floor(Math.random()*6);$('dice').textContent=['⚀','⚁','⚂','⚃','⚄','⚅'][n-1];addLog(`${p.name} رمى النرد: ${n}`);await moveToken(p,n);showTile(p);const t=boardData[p.pos];
 if(t.owner===null&&(t.type==='property'||t.type==='utility')&&p.cash>=t.price+500){p.cash-=t.price;t.owner=p.id;p.owned.push(t.id);addLog(`${p.name} اشترى ${t.name}.`);}
 else if(t.owner===p.id&&t.type==='property'&&t.level<5){const cost=Math.round(t.price*(.38+t.level*.12));if(p.cash>cost+1000){p.cash-=cost;t.level++;addLog(`${p.name} طوّر ${t.name}.`);}}
 updateUI();setTimeout(endTurn,850);
}
function openModal(title,html){$('modalTitle').textContent=title;$('modalBody').innerHTML=html;$('modal').classList.remove('hidden');}
function showProperties(){openModal('عقارات اللاعبين',players.map(p=>`<h3 style="color:${p.css}">${p.name}</h3>${p.owned.length? p.owned.map(id=>{const t=boardData[id];return `<div class="property-row"><span>${t.name} · مستوى ${t.level}</span><b>${money(Math.round(t.baseRent*(1+t.level*.7)))}</b></div>`}).join(''):'<p>لا توجد عقارات بعد.</p>'}`).join(''));}
function startGame(){gameStarted=true;$('menuScreen').classList.add('hidden');$('gameScreen').classList.remove('hidden');if(!renderer)init3D();else resize3D();updateUI();toast('أهلاً بك! دورك الأول.');}
function resize3D(){const host=$('scene');renderer.setSize(host.clientWidth,host.clientHeight,false);camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();}
function switchMap(next){map=next;boardData.forEach((t,i)=>t.name=(map==='egypt'?egyptNames:worldNames)[i]);$('mapName').textContent=map==='egypt'?'خريطة مصر':'خريطة العالم';$('egyptBtn').classList.toggle('selected',map==='egypt');$('worldBtn').classList.toggle('selected',map==='world');if(boardGroup)buildBoard();toast('تم تغيير الخريطة');}
$('startBtn').onclick=startGame;
$('mapSelectBtn').onclick=()=>{const next=map==='egypt'?'world':'egypt';switchMap(next);$('menuNotice').textContent=next==='egypt'?'تم اختيار خريطة مصر':'تم اختيار خريطة العالم';};
$('egyptBtn').onclick=()=>switchMap('egypt');$('worldBtn').onclick=()=>switchMap('world');
$('rollBtn').onclick=roll;$('buyBtn').onclick=buy;$('upgradeBtn').onclick=upgrade;$('endBtn').onclick=endTurn;$('propertiesBtn').onclick=showProperties;
$('closeModal').onclick=()=>$('modal').classList.add('hidden');$('backMenuBtn').onclick=()=>{$('gameScreen').classList.add('hidden');$('menuScreen').classList.remove('hidden');};
$('statsBtn').onclick=()=>openModal('الإحصائيات',players.map(p=>`<div class="property-row"><span>${p.name}</span><b>${money(p.cash)} · ${p.owned.length} عقار</b></div>`).join(''));
$('upgradeMenuBtn').onclick=()=>openModal('التطوير','<p>يمكن تطوير العقار الذي تملكه أثناء دورك حتى 5 مستويات. كل مستوى يزيد الإيجار.</p>');
$('exitBtn').onclick=()=>{$('menuNotice').textContent='يمكنك إغلاق التطبيق من جهازك.';};
$('settingsBtn').onclick=$('gameSettingsBtn').onclick=()=>openModal('الإعدادات','<p>استخدم اللمس بإصبع واحد لتدوير اللوحة، وبإصبعين للتقريب والإبعاد.</p>');
$('zoomIn').onclick=()=>{camera.position.multiplyScalar(.88);};$('zoomOut').onclick=()=>{camera.position.multiplyScalar(1.12);};$('rotateBtn').onclick=()=>{rotating=!rotating;controls.autoRotate=rotating;controls.autoRotateSpeed=.6;};
$('fullscreenBtn').onclick=()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.();};
$('soundBtn').onclick=()=>toast('المؤثرات الصوتية غير مفعلة في هذه النسخة');$('musicBtn').onclick=()=>toast('الموسيقى غير مفعلة في هذه النسخة');
window.addEventListener('resize',()=>{if(renderer)resize3D();});
init3D();$('gameScreen').classList.add('hidden');updateUI();
