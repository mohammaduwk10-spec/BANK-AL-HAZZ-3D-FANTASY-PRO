import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';

const $=id=>document.getElementById(id);
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x101b2c); scene.fog=new THREE.Fog(0x101b2c,24,55);
const camera=new THREE.PerspectiveCamera(42,1,.1,100); camera.position.set(0,18,22);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.outputColorSpace=THREE.SRGBColorSpace; $('scene').appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement); controls.enableDamping=true; controls.target.set(0,0,0); controls.maxPolarAngle=Math.PI*.48; controls.minDistance=11; controls.maxDistance=34;
scene.add(new THREE.HemisphereLight(0xbad7ff,0x45311d,2));
const sun=new THREE.DirectionalLight(0xffe2a0,3.2);sun.position.set(-8,16,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
const mat=(color,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const floor=new THREE.Mesh(new THREE.CircleGeometry(35,64),mat(0x172b38));floor.rotation.x=-Math.PI/2;floor.position.y=-.65;floor.receiveShadow=true;scene.add(floor);
const board=new THREE.Group();scene.add(board);
const players=[
{name:'أنت',color:0x38a8ff,cash:15000,pos:0,human:true},
{name:'المستثمر',color:0xf05252,cash:15000,pos:0,style:'buy'},
{name:'المغامر',color:0x4bd18a,cash:15000,pos:0,style:'risk'},
{name:'رجل الأعمال',color:0xb48aff,cash:15000,pos:0,style:'save'}
];
const egypt=[
['البداية',0,'start'],['شارع المعز',600],['صندوق الحظ',0,'chance'],['خان الخليلي',800],['ضريبة البلدية',500,'tax'],
['محطة مصر',1200],['شارع قصر النيل',1000],['بطاقة مفاجأة',0,'chance'],['وسط البلد',1200],['شارع الهرم',1400],
['السجن / زيارة',0,'jail'],['كورنيش الإسكندرية',1600],['شركة الكهرباء',1500,'utility'],['ستانلي',1800],['قلعة قايتباي',2000],
['استراحة مجانية',0,'free'],['الأهرامات',2400],['صندوق الحظ',0,'chance'],['برج القاهرة',2600],['المتحف المصري',2800],
['اذهب إلى السجن',0,'gotojail'],['الأقصر',3000],['معبد الكرنك',3200],['بطاقة مفاجأة',0,'chance'],['أسوان',3400],
['محطة الصعيد',1800],['شرم الشيخ',3600],['شركة المياه',1500,'utility'],['الغردقة',3800],['ضريبة فاخرة',1000,'tax'],
['الإسكندرية',4200],['العاصمة الإدارية',4600],['صندوق الحظ',0,'chance'],['مدينة العلمين',5000],['القاهرة الجديدة',5400],['الميناء',2200]
];
const world=[
['البداية',0,'start'],['القاهرة',700],['صندوق الحظ',0,'chance'],['باريس',1800],['ضريبة',500,'tax'],['محطة قطار',1400],['لندن',2200],['بطاقة مفاجأة',0,'chance'],['روما',1900],['برلين',2000],['السجن / زيارة',0,'jail'],['دبي',2600],['شركة الكهرباء',1500,'utility'],['طوكيو',3000],['سنغافورة',3200],['استراحة مجانية',0,'free'],['نيويورك',3800],['صندوق الحظ',0,'chance'],['لوس أنجلوس',3600],['تورونتو',3400],['اذهب إلى السجن',0,'gotojail'],['مدريد',2400],['إسطنبول',2300],['بطاقة مفاجأة',0,'chance'],['سيدني',3100],['محطة قطار',1600],['موسكو',2800],['شركة المياه',1500,'utility'],['هونغ كونغ',4000],['ضريبة فاخرة',1000,'tax'],['زيورخ',4400],['أمستردام',4200],['صندوق الحظ',0,'chance'],['نيويورك تايمز سكوير',5000],['طوكيو سنتر',5200],['ميناء عالمي',2200]
];
let properties=[],map='egypt',tiles=[],tokens=[],current=0,rolled=false,gameOver=false;
const tilePos=i=>{const n=36,side=10;let x,z;if(i<10){x=-9+i*2;z=9}else if(i<19){x=9;z=9-(i-9)*2}else if(i<28){x=9-(i-18)*2;z=-9}else{x=-9;z=-9+(i-27)*2}return new THREE.Vector3(x,.1,z)};
function roundedBox(w,h,d,material,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;board.add(m);return m}
function makeBoard(){
 board.clear();tiles=[];tokens=[];
 roundedBox(22,.5,22,mat(0x18334a),0,-.25,0);
 const data=map==='egypt'?egypt:world;properties=data.map((d,i)=>({name:d[0],price:d[1],type:d[2]||'property',owner:-1,level:0,rent:Math.round(d[1]*.12)}));
 for(let i=0;i<36;i++){const p=tilePos(i),d=data[i];const tile=new THREE.Mesh(new THREE.BoxGeometry(1.85,.28,1.85),mat(i%2?0xe6dfca:0xf3ead4));tile.position.set(p.x,.16,p.z);tile.receiveShadow=true;tile.castShadow=true;board.add(tile);
 const stripe=new THREE.Mesh(new THREE.BoxGeometry(1.7,.12,.34),mat(d[2]==='chance'?0x399b9a:d[2]==='tax'?0xc9584e:0xd6ad51));stripe.position.set(p.x,.37,p.z-.67);board.add(stripe);
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#172638';ctx.font='bold 25px Tahoma';ctx.textAlign='center';ctx.fillText(d[0],128,48);ctx.fillStyle='#a67b2d';ctx.font='bold 22px Arial';if(d[1])ctx.fillText(d[1].toLocaleString('en-US')+' ج',128,91);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const label=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.72),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide}));label.rotation.x=-Math.PI/2;label.position.set(p.x,.48,p.z);board.add(label);
 if(d[1]>0){const b=new THREE.Mesh(new THREE.BoxGeometry(.95,.55,.95),mat(0x3c9b72));b.position.set(p.x,.65,p.z);b.castShadow=true;board.add(b)}
 tiles.push(tile);
 }
 // central miniature skyline and landmark
 const city=new THREE.Group();board.add(city);
 for(let i=0;i<13;i++){const h=.8+Math.random()*2.4;const b=new THREE.Mesh(new THREE.BoxGeometry(.7,h,.7),mat([0x54758c,0x98764c,0x718c91][i%3]));b.position.set((Math.random()-.5)*6,h/2,(Math.random()-.5)*6);b.castShadow=true;city.add(b)}
 if(map==='egypt'){const pyramidMat=mat(0xd9ad65);for(let i=0;i<3;i++){const py=new THREE.Mesh(new THREE.ConeGeometry(1.2-i*.15,1.8-i*.2,4),pyramidMat);py.rotation.y=Math.PI/4;py.position.set(-2+i*2,.9,0);py.castShadow=true;city.add(py)}}else{const tower=new THREE.Mesh(new THREE.CylinderGeometry(.18,.55,4,8),mat(0x91b6d3,.3,.4));tower.position.set(0,2,0);city.add(tower)}
 players.forEach((pl,i)=>{const group=new THREE.Group();const body=new THREE.Mesh(new THREE.CylinderGeometry(.28,.34,.75,16),mat(pl.color,.35,.15));body.position.y=.62;body.castShadow=true;group.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.27,16,12),mat(0xffd6a8));head.position.y=1.15;group.add(head);const ring=new THREE.Mesh(new THREE.TorusGeometry(.38,.07,8,24),mat(pl.color));ring.rotation.x=Math.PI/2;ring.position.y=.16;group.add(ring);board.add(group);tokens.push(group);placeToken(i)});
 updatePlayers();
}
function placeToken(i){const pl=players[i],p=tilePos(pl.pos),offset=(i-1.5)*.23;tokens[i].position.set(p.x+offset,.1,p.z+offset)}
function updatePlayers(){$('players').innerHTML=players.map((p,i)=>`<div class="player ${i===current?'active':''}"><span class="dot" style="background:#${p.color.toString(16)}"></span>${p.name}<strong>${p.cash.toLocaleString('en-US')} ج</strong></div>`).join('');$('cash').textContent=players[0].cash.toLocaleString('en-US')+' ج';$('turnLabel').textContent=players[current].human?'دورك الآن':'دور '+players[current].name;$('rollBtn').disabled=!players[current].human||rolled||gameOver;$('buyBtn').disabled=!players[current].human||!rolled||!canBuy();$('endBtn').disabled=!players[current].human||!rolled||gameOver}
function log(s){const el=$('log');el.innerHTML='• '+s+'<br>'+el.innerHTML}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),1900)}
function canBuy(){const p=properties[players[current].pos];return p&&p.price>0&&p.owner===-1}
function card(title,body){$('actionCard').innerHTML=`<h3>${title}</h3><p>${body}</p>`}
function pay(from,to,amount){amount=Math.max(0,amount);players[from].cash-=amount;if(to>=0)players[to].cash+=amount;else log(players[from].name+' دفع '+amount+' ج للبنك');if(players[from].cash<0){players[from].cash=0;log(players[from].name+' أفلس وخرج من المنافسة');players[from].out=true}updatePlayers()}
function land(playerIndex){const pl=players[playerIndex],p=properties[pl.pos];if(p.type==='tax'){pay(playerIndex,-1,p.price);card('ضريبة','دفعت '+p.price+' جنيه ضريبة.');return}
 if(p.type==='chance'){const events=[['مكافأة','ربحت 1000 جنيه.',1000],['صيانة','دفعت 700 جنيه.',-700],['هدية','حصلت على 500 جنيه.',500],['رسوم طريق','دفعت 400 جنيه.',-400],['عائد إيجار','حصلت على 800 جنيه.',800]];const e=events[Math.floor(Math.random()*events.length)];if(e[2]>0)pl.cash+=e[2];else pay(playerIndex,-1,-e[2]);card(e[0],e[1]);log(pl.name+': '+e[1]);updatePlayers();return}
 if(p.type==='gotojail'){pl.pos=10;placeToken(playerIndex);card('إلى السجن','انتقلت إلى خانة السجن. يفوتك الدور القادم.');pl.skip=true;return}
 if(p.type==='jail'||p.type==='free'||p.type==='start'){card(p.name,p.type==='start'?'مررت من نقطة البداية وحصلت على 2000 جنيه.':'لا توجد غرامة في هذه الخانة.');if(p.type==='start')pl.cash+=2000;updatePlayers();return}
 if(p.owner===-1){card('عقار متاح: '+p.name,`سعر الشراء ${p.price} جنيه. الإيجار الأساسي ${p.rent} جنيه. ${pl.human?'يمكنك شراء العقار الآن.':'الكمبيوتر يدرس قرار الشراء.'}`);if(!pl.human&&pl.cash>p.price+1500&&Math.random()>(pl.style==='save'?.4:.15))buy(playerIndex);return}
 if(p.owner!==playerIndex){const rent=p.rent*(1+p.level*1.5);pay(playerIndex,p.owner,rent);card('إيجار مستحق',`${pl.name} دفع ${rent} جنيه إلى ${players[p.owner].name} مقابل ${p.name}.`);log(pl.name+' دفع إيجار '+rent+' ج');}
 else card('ممتلكاتك',`أنت تملك ${p.name}. يمكنك تطوير العقار في إصدار التطوير القادم.`);
}
function buy(i=current){const p=properties[players[i].pos],pl=players[i];if(!p||p.owner!==-1||pl.cash<p.price)return;pl.cash-=p.price;p.owner=i;card('تم الشراء!',`أصبحت ${p.name} ملكًا لك. قيمة الإيجار ${p.rent} جنيه.`);log(pl.name+' اشترى '+p.name);updatePlayers()}
const diceFaces=['⚀','⚁','⚂','⚃','⚄','⚅'];
async function roll(){if(rolled||gameOver)return;rolled=true;updatePlayers();$('rollBtn').disabled=true;let n=1;for(let k=0;k<10;k++){n=1+Math.floor(Math.random()*6);$('dice').textContent=diceFaces[n-1];await new Promise(r=>setTimeout(r,65))}
 const pl=players[current];pl.pos=(pl.pos+n)%36;if(pl.pos<n){pl.cash+=2000;log(pl.name+' مر بنقطة البداية وحصل على 2000 ج')}placeToken(current);toast('نتيجة النرد: '+n);land(current);updatePlayers();if(!pl.human)setTimeout(nextTurn,1100)}
function nextTurn(){if(gameOver)return;current=(current+1)%4;let tries=0;while((players[current].out||players[current].skip)&&tries<4){if(players[current].skip)players[current].skip=false;current=(current+1)%4;tries++}rolled=false;updatePlayers();if(players[current].human){card('دورك الآن','اضغط على النرد لتحريك قطعتك.')}else{card('دور الكمبيوتر',players[current].name+' يفكر في خطوته...');setTimeout(roll,850)}}
$('rollBtn').onclick=roll;$('buyBtn').onclick=()=>{buy();updatePlayers()};$('endBtn').onclick=nextTurn;
$('egyptBtn').onclick=()=>changeMap('egypt');$('worldBtn').onclick=()=>changeMap('world');
function changeMap(m){if(rolled||current!==0){toast('يمكن تغيير الخريطة قبل بدء اللعب فقط');return}map=m;$('mapName').textContent=m==='egypt'?'مصر':'العالم';$('egyptBtn').classList.toggle('selected',m==='egypt');$('worldBtn').classList.toggle('selected',m==='world');players.forEach(p=>{p.pos=0;p.cash=15000;p.out=false});current=0;rolled=false;makeBoard();card('خريطة جديدة','تم تحميل '+(m==='egypt'?'الخريطة المصرية':'الخريطة العالمية')+'. ابدأ اللعب!')}
$('zoomIn').onclick=()=>{camera.position.multiplyScalar(.88);controls.update()};$('zoomOut').onclick=()=>{camera.position.multiplyScalar(1.12);controls.update()};$('rotateBtn').onclick=()=>{camera.position.x=-camera.position.x;camera.position.z=-camera.position.z;controls.update()};$('helpBtn').onclick=()=>$('modal').classList.remove('hidden');$('closeModal').onclick=()=>$('modal').classList.add('hidden');
function resize(){const w=$('scene').clientWidth,h=$('scene').clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}window.addEventListener('resize',resize);resize();makeBoard();
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)}animate();
log('بدأت اللعبة. أنت اللاعب الأول.');card('أهلًا بك في بنك الحظ','أنت اللاعب الأزرق وتواجه ثلاثة منافسين. ارمِ النرد لبدء اللعب.');
