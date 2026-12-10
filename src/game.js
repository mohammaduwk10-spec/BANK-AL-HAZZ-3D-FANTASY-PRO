
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* =========================================
   BANK AL HAZZ 3D FANTASY PRO
   Complete game engine
========================================= */

const $ = id => document.getElementById(id);

const ui = {
  scene: $('scene'),
  toast: $('toast'),
  players: $('players'),
  cash: $('cash'),
  turnLabel: $('turnLabel'),
  rollBtn: $('rollBtn'),
  buyBtn: $('buyBtn'),
  endBtn: $('endBtn'),
  actionCard: $('actionCard'),
  log: $('log'),
  dice: $('dice'),
  mapName: $('mapName'),
  egyptBtn: $('egyptBtn'),
  worldBtn: $('worldBtn'),
  zoomIn: $('zoomIn'),
  zoomOut: $('zoomOut'),
  rotateBtn: $('rotateBtn'),
  helpBtn: $('helpBtn'),
  closeModal: $('closeModal'),
  modal: $('modal')
};

function ensureExtraUI() {
  const actions = document.querySelector('.actions');
  if (actions && !$('upgradeBtn')) {
    const b = document.createElement('button');
    b.id = 'upgradeBtn';
    b.textContent = 'تطوير العقار';
    b.disabled = true;
    actions.insertBefore(b, ui.endBtn);
    ui.upgradeBtn = b;
  } else {
    ui.upgradeBtn = $('upgradeBtn');
  }

  if (! $('propertyInfo')) {
    const box = document.createElement('div');
    box.id = 'propertyInfo';
    box.className = 'propertyInfo';
    box.innerHTML = '<h3>تفاصيل العقار</h3><p>اختر عقارًا لعرض تفاصيله.</p>';
    ui.actionCard?.after(box);
  }
  ui.propertyInfo = $('propertyInfo');
}
ensureExtraUI();

/* ---------- Maps ---------- */

const maps = {
  egypt: [
    ['البداية',0,'start'],
    ['شارع المعز',600],['صندوق الحظ',0,'chance'],
    ['خان الخليلي',800],['ضريبة البلدية',500,'tax'],
    ['محطة مصر',1200],['شارع قصر النيل',1000],
    ['بطاقة مفاجأة',0,'chance'],['وسط البلد',1200],
    ['شارع الهرم',1400],['السجن / زيارة',0,'jail'],
    ['كورنيش الإسكندرية',1600],['شركة الكهرباء',1500,'utility'],
    ['ستانلي',1800],['قلعة قايتباي',2000],
    ['استراحة مجانية',0,'free'],['الأهرامات',2400],
    ['صندوق الحظ',0,'chance'],['برج القاهرة',2600],
    ['المتحف المصري',2800],['اذهب إلى السجن',0,'gotojail'],
    ['الأقصر',3000],['معبد الكرنك',3200],
    ['بطاقة مفاجأة',0,'chance'],['أسوان',3400],
    ['محطة الصعيد',1800],['شرم الشيخ',3600],
    ['شركة المياه',1500,'utility'],['الغردقة',3800],
    ['ضريبة فاخرة',1000,'tax'],['الإسكندرية',4200],
    ['العاصمة الإدارية',4600],['صندوق الحظ',0,'chance'],
    ['مدينة العلمين',5000],['القاهرة الجديدة',5400],
    ['الميناء',2200]
  ],
  world: [
    ['البداية',0,'start'],['القاهرة',700],
    ['صندوق الحظ',0,'chance'],['باريس',1800],
    ['ضريبة',500,'tax'],['محطة قطار',1400],
    ['لندن',2200],['بطاقة مفاجأة',0,'chance'],
    ['روما',1900],['برلين',2000],
    ['السجن / زيارة',0,'jail'],['دبي',2600],
    ['شركة الكهرباء',1500,'utility'],['طوكيو',3000],
    ['سنغافورة',3200],['استراحة مجانية',0,'free'],
    ['نيويورك',3800],['صندوق الحظ',0,'chance'],
    ['لوس أنجلوس',3600],['تورونتو',3400],
    ['اذهب إلى السجن',0,'gotojail'],['مدريد',2400],
    ['إسطنبول',2300],['بطاقة مفاجأة',0,'chance'],
    ['سيدني',3100],['محطة قطار',1600],
    ['موسكو',2800],['شركة المياه',1500,'utility'],
    ['هونغ كونغ',4000],['ضريبة فاخرة',1000,'tax'],
    ['زيورخ',4400],['أمستردام',4200],
    ['صندوق الحظ',0,'chance'],['نيويورك تايمز سكوير',5000],
    ['طوكيو سنتر',5200],['ميناء عالمي',2200]
  ]
};

const playerColors = [0x38a9ff,0xff5353,0xffc34e,0x9c73ff];
const playerNames = ['أنت','أحمد','سارة','محمود'];

let currentMap = 'egypt';
let properties = [];
let players = [];
let currentPlayer = 0;
let hasRolled = false;
let gameOver = false;
let isAnimating = false;
let cameraAutoRotate = false;

let scene, camera, renderer, controls;
let boardGroup, tokenGroup;
let tileMeshes = [];
let propertyBuildings = [];
let tokenMeshes = [];
let clock = new THREE.Clock();

const money = n => `${Math.round(n).toLocaleString('en-US')} ج`;
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));

/* ---------- Three.js setup ---------- */

function init3D() {
  if (!ui.scene) throw new Error('لم يتم العثور على مساحة العرض scene');

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101827);
  scene.fog = new THREE.Fog(0x101827, 24, 65);

  camera = new THREE.PerspectiveCamera(
    42,
    ui.scene.clientWidth / Math.max(1,ui.scene.clientHeight),
    0.1,
    150
  );
  camera.position.set(0,22,25);

  renderer = new THREE.WebGLRenderer({
    antialias:true,
    alpha:false,
    powerPreference:'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2));
  renderer.setSize(ui.scene.clientWidth,ui.scene.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  ui.scene.innerHTML = '';
  ui.scene.appendChild(renderer.domElement);

  controls = new OrbitControls(camera,renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 13;
  controls.maxDistance = 42;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.target.set(0,0,0);

  scene.add(new THREE.HemisphereLight(0xc8e4ff,0x49351e,2));

  const sun = new THREE.DirectionalLight(0xffe3b4,3.1);
  sun.position.set(-10,20,12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 22;
  sun.shadow.camera.bottom = -22;
  scene.add(sun);

  const fill = new THREE.PointLight(0x4b91ff,45,45);
  fill.position.set(10,8,-10);
  scene.add(fill);

  createBoard();
  createPlayers3D();
  animate();
}

function mat(color,roughness=0.7,metalness=0) {
  return new THREE.MeshStandardMaterial({
    color,roughness,metalness
  });
}

function box(w,h,d,material,x=0,y=0,z=0,parent=scene) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w,h,d),material
  );
  mesh.position.set(x,y,z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(rt,rb,h,material,x=0,y=0,z=0,parent=scene) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rt,rb,h,24),material
  );
  mesh.position.set(x,y,z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(r,material,x=0,y=0,z=0,parent=scene) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(r,24,18),material
  );
  mesh.position.set(x,y,z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

/* ---------- Board ---------- */

function createBoard() {
  boardGroup = new THREE.Group();
  scene.add(boardGroup);

  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(14.8,15.2,0.65,96),
    mat(0x26374a,0.65,0.25)
  );
  floor.position.y = -0.55;
  floor.receiveShadow = true;
  boardGroup.add(floor);

  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(10.8,11.2,0.12,96),
    mat(0x304b58)
  );
  inner.position.y = -0.17;
  boardGroup.add(inner);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(13.9,0.12,12,100),
    mat(0xd4ad63,0.35,0.7)
  );
  ring.rotation.x = Math.PI/2;
  ring.position.y = -0.12;
  boardGroup.add(ring);

  const centerText = makeCenterLandmark();
  boardGroup.add(centerText);

  tileMeshes = [];
  propertyBuildings = [];

  properties = maps[currentMap].map((p,i)=>({
    id:i,
    name:p[0],
    price:p[1],
    type:p[2] || 'property',
    owner:null,
    level:0,
    rent:Math.max(80,Math.round(p[1]*0.12)),
    mesh:null
  }));

  properties.forEach((p,i)=>{
    const pos = tilePosition(i);
    const tile = new THREE.Group();
    tile.position.set(pos.x,0,pos.z);
    tile.rotation.y = pos.rotation;
    boardGroup.add(tile);

    const tileMat = mat(
      p.type === 'property' ? tileColor(i) : 0x34485a,
      0.6,0.15
    );

    const base = box(2.25,0.35,1.65,tileMat,0,0,0,tile);
    base.position.y = 0.03;

    const top = box(2.12,0.055,1.52,mat(0xe5d5b7),0,0.23,0,tile);
    top.castShadow = false;

    const marker = cylinder(0.15,0.15,0.08,mat(0xe9c477),0,0.29,0,tile);
    marker.position.z = -0.55;

    const building = createBuilding(p);
    building.position.set(0,0.27,0.1);
    tile.add(building);

    p.mesh = tile;
    p.building = building;
    tileMeshes.push(tile);
    propertyBuildings.push(building);

    if (p.type !== 'property') {
      building.visible = false;
      addSpecialDecoration(tile,p);
    }
  });

  addPalmTrees();
}

function tilePosition(i) {
  const side = 9;
  const corners = [
    {x:side,z:side,rotation:0},
    {x:-side,z:side,rotation:Math.PI/2},
    {x:-side,z:-side,rotation:Math.PI},
    {x:side,z:-side,rotation:-Math.PI/2}
  ];

  let x,z,rotation;
  if (i <= 9) {
    x = side - i*2;
    z = side;
    rotation = 0;
  } else if (i <= 18) {
    x = -side;
    z = side - (i-9)*2;
    rotation = Math.PI/2;
  } else if (i <= 27) {
    x = -side + (i-18)*2;
    z = -side;
    rotation = Math.PI;
  } else {
    x = side;
    z = -side + (i-27)*2;
    rotation = -Math.PI/2;
  }
  return {x,z,rotation};
}

function tileColor(i) {
  const colors = [
    0x43a6a0,0xe2ad54,0x5c8fbd,
    0xb76f68,0x8e79bd,0x66a77a
  ];
  return colors[Math.floor(i/6)%colors.length];
}

/* ---------- Buildings ---------- */

function createBuilding(property) {
  const group = new THREE.Group();
  const level = property.level;
  const height = 0.65 + Math.min(level,18)*0.13;
  const baseColor = new THREE.Color(tileColor(property.id));

  const foundation = box(
    0.95,0.13,0.85,mat(0x9b9b91),0,0.08,0,group
  );

  const body = box(
    0.82,height,0.72,
    new THREE.MeshStandardMaterial({
      color:baseColor,
      roughness:0.48,
      metalness:0.12
    }),
    0,0.16+height/2,0,group
  );

  const roof = box(
    0.9,0.13,0.8,mat(0xd4b783),0,0.2+height,0,group
  );

  const windowMat = new THREE.MeshStandardMaterial({
    color:0x9cdbed,
    emissive:0x23506b,
    emissiveIntensity:0.25,
    metalness:0.4,
    roughness:0.2
  });

  const floors = Math.min(1+level,18);
  for (let f=0;f<floors;f++) {
    const y = 0.25+f*0.13;
    for (const x of [-0.24,0,0.24]) {
      box(0.1,0.085,0.025,windowMat,x,y,0.37,group);
      box(0.1,0.085,0.025,windowMat,x,y,-0.37,group);
    }
  }

  if (level >= 2) {
    const balcony = box(
      1.05,0.06,0.92,mat(0xd7c7a8),0,0.22+height,0,group
    );
    balcony.position.y = 0.22+height;
  }

  if (level >= 5) {
    const antenna = cylinder(
      0.025,0.035,0.65,mat(0xe6c15d),
      0,0.62+height,0,group
    );
    sphere(0.09,mat(0xffcf69),0,0.98+height,0,group);
  }

  if (level >= 10) {
    const sign = box(
      0.55,0.12,0.1,mat(0xf1d07a),
      0,0.45+height,0.4,group
    );
  }

  group.userData.body = body;
  group.userData.roof = roof;
  group.userData.foundation = foundation;
  group.scale.setScalar(1);
  return group;
}

function rebuildBuilding(property) {
  if (!property.mesh || !property.building) return;

  property.mesh.remove(property.building);
  const replacement = createBuilding(property);
  replacement.position.set(0,0.27,0.1);
  property.mesh.add(replacement);
  property.building = replacement;
  propertyBuildings[property.id] = replacement;
}

function addSpecialDecoration(tile,property) {
  const gold = mat(0xe4bd67,0.35,0.5);

  if (property.type === 'start') {
    cylinder(0.42,0.5,0.3,gold,0,0.34,0,tile);
    sphere(0.23,mat(0xffd978),0,0.65,0,tile);
  } else if (property.type === 'chance') {
    box(0.65,0.45,0.55,mat(0x9d69c7),0,0.55,0,tile);
    box(0.72,0.08,0.62,gold,0,0.82,0,tile);
  } else if (property.type === 'tax') {
    cylinder(0.3,0.3,0.55,mat(0xc45e57),0,0.55,0,tile);
  } else if (property.type === 'jail' || property.type === 'gotojail') {
    for(let x=-1;x<=1;x++) {
      box(0.07,0.65,0.07,mat(0xa7b5c0),x*0.2,0.6,0,tile);
    }
    box(0.7,0.08,0.12,gold,0,0.95,0,tile);
  } else if (property.type === 'free') {
    cylinder(0.38,0.38,0.12,mat(0x55a981),0,0.38,0,tile);
    sphere(0.2,mat(0x9ee6b1),0,0.58,0,tile);
  } else {
    cylinder(0.3,0.3,0.5,mat(0x75a9bd),0,0.5,0,tile);
    sphere(0.13,gold,0,0.8,0,tile);
  }
}

function makeCenterLandmark() {
  const group = new THREE.Group();

  if (currentMap === 'egypt') {
    const sand = mat(0xd6b16d);
    const pyramid1 = new THREE.Mesh(
      new THREE.ConeGeometry(2.4,3.2,4),
      sand
    );
    pyramid1.position.set(-2,1.45,-1);
    pyramid1.rotation.y = Math.PI/4;
    pyramid1.castShadow = true;
    group.add(pyramid1);

    const pyramid2 = new THREE.Mesh(
      new THREE.ConeGeometry(1.6,2.2,4),
      mat(0xb9955b)
    );
    pyramid2.position.set(2,1,-2);
    pyramid2.rotation.y = Math.PI/4;
    pyramid2.castShadow = true;
    group.add(pyramid2);

    const sphinx = box(1.4,0.45,0.5,mat(0xc7a66c),1,0.35,2,group);
    sphere(0.28,mat(0xc7a66c),1.55,0.8,2,group);
  } else {
    const tower = cylinder(0.38,0.6,4,mat(0x91a8b6),-2,2,0,group);
    cylinder(0.7,0.7,0.2,mat(0xd5b66f),-2,3.1,0,group);
    sphere(0.25,mat(0xffd47a),-2,4.1,0,group);

    box(1.4,2.2,1.1,mat(0x6e9ab0),2,1.1,0,group);
    box(1.65,0.12,1.3,mat(0xd6b46e),2,2.25,0,group);
  }

  return group;
}

function addPalmTrees() {
  const palmMat = mat(0x8c633c);
  const leafMat = mat(0x3e9865);

  for (let i=0;i<8;i++) {
    const a = i*Math.PI/4;
    const x = Math.cos(a)*6.3;
    const z = Math.sin(a)*6.3;

    cylinder(0.12,0.2,1.4,palmMat,x,0.65,z,boardGroup);

    for(let j=0;j<5;j++) {
      const leaf = box(0.12,0.06,1.3,leafMat,x,1.45,z,boardGroup);
      leaf.rotation.y = a+j*Math.PI*2/5;
      leaf.rotation.z = -0.25;
    }
  }
}

/* ---------- Players ---------- */

function createCharacter(color,index) {
  const group = new THREE.Group();
  const skin = mat(index===0 ? 0xe9b88e : [0xd5a27b,0xf0c8a0,0xb98160][index-1]);
  const clothes = mat(color);
  const dark = mat(0x263443);

  cylinder(0.28,0.32,0.65,clothes,0,0.55,0,group);
  sphere(0.25,skin,0,1.08,0,group);

  sphere(0.26,dark,0,1.29,-0.015,group);

  const eyeMat = mat(0x17212a);
  sphere(0.035,eyeMat,-0.09,1.1,0.22,group);
  sphere(0.035,eyeMat,0.09,1.1,0.22,group);

  for (const side of [-1,1]) {
    cylinder(0.075,0.075,0.42,clothes,side*0.34,0.55,0,group)
      .rotation.z = side*0.35;
    cylinder(0.09,0.1,0.3,dark,side*0.14,0.15,0,group);
  }

  const base = cylinder(
    0.43,0.43,0.09,mat(color,0.3,0.4),0,0.04,0,group
  );
  base.position.y = 0.04;

  return group;
}

function createPlayers3D() {
  tokenGroup = new THREE.Group();
  scene.add(tokenGroup);
  tokenMeshes = [];

  players.forEach((p,i)=>{
    const token = createCharacter(playerColors[i],i);
    tokenGroup.add(token);
    tokenMeshes.push(token);
    positionToken(i,false);
  });
}

function positionToken(index,animateMove=true) {
  const player = players[index];
  const pos = tilePosition(player.position);
  const offset = [
    [-0.35,-0.35],[0.35,-0.35],
    [-0.35,0.35],[0.35,0.35]
  ][index];

  const target = new THREE.Vector3(
    pos.x+offset[0],0.08,pos.z+offset[1]
  );

  const token = tokenMeshes[index];
  if (!token) return;

  if (!animateMove) {
    token.position.copy(target);
  } else {
    token.userData.from = token.position.clone();
    token.userData.to = target;
    token.userData.moveStart = clock.getElapsedTime();
    token.userData.moving = true;
  }
}

/* ---------- Game data ---------- */

function resetPlayers() {
  players = playerNames.map((name,i)=>({
    name,
    money:15000,
    position:0,
    color:playerColors[i],
    out:false,
    jailed:false,
    properties:[],
    isHuman:i===0
  }));

  currentPlayer = 0;
  hasRolled = false;
  gameOver = false;
}

function resetMap() {
  properties = [];
  tileMeshes = [];
  propertyBuildings = [];
  if (boardGroup) {
    scene.remove(boardGroup);
    boardGroup.traverse(o=>{
      if(o.geometry) o.geometry.dispose();
    });
  }
  createBoard();
}

function switchMap(map) {
  if (isAnimating) return;
  currentMap = map;
  ui.mapName.textContent = map==='egypt'?'مصر':'العالم';
  ui.egyptBtn?.classList.toggle('selected',map==='egypt');
  ui.worldBtn?.classList.toggle('selected',map==='world');

  resetPlayers();
  resetMap();

  if (tokenGroup) scene.remove(tokenGroup);
  createPlayers3D();

  log(`بدأت لعبة جديدة على خريطة ${map==='egypt'?'مصر':'العالم'}.`);
  setCard('مرحبًا بك في بنك الحظ','ارمِ النرد وابدأ رحلتك. اشترِ العقارات وطوّرها لزيادة أرباحك.');
  refreshUI();
}

/* ---------- Property economics ---------- */

function currentRent(property) {
  const multiplier = Math.pow(1.55,Math.min(property.level,30));
  return Math.min(100000000,Math.round(property.rent*multiplier));
}

function upgradeCost(property) {
  const cost = property.price*0.25*Math.pow(1.32,property.level);
  return Math.max(300,Math.min(100000000,Math.round(cost)));
}

function nextRent(property) {
  const nextLevel = property.level+1;
  return Math.min(
    100000000,
    Math.round(property.rent*Math.pow(1.55,Math.min(nextLevel,30)))
  );
}

function buyProperty() {
  const player = players[currentPlayer];
  const property = properties[player.position];

  if (!player.isHuman || !hasRolled || property.type!=='property' || property.owner!==null) return;

  if (player.money < property.price) {
    notify('رصيدك لا يكفي لشراء العقار');
    return;
  }

  player.money -= property.price;
  player.properties.push(property.id);
  property.owner = currentPlayer;

  log(`${player.name} اشترى ${property.name} بمبلغ ${money(property.price)}.`);
  setCard('تم شراء العقار',`أصبحت مالك ${property.name}. يمكنك تطويره الآن لزيادة الإيجار.`);
  refreshUI();
}

function upgradeProperty() {
  const player = players[currentPlayer];
  const property = properties[player.position];

  if (!player.isHuman || !hasRolled || property.owner!==currentPlayer) return;

  const cost = upgradeCost(property);
  if (player.money < cost) {
    notify(`تحتاج إلى ${money(cost)} للتطوير`);
    return;
  }

  player.money -= cost;
  property.level++;
  rebuildBuilding(property);

  log(`طوّرت ${property.name} إلى المستوى ${property.level}. تكلفة التطوير ${money(cost)}.`);
  setCard(
    'تم تطوير العقار',
    `${property.name} أصبح المستوى ${property.level}. الإيجار الجديد ${money(currentRent(property))}.`
  );
  refreshUI();
}

/* ---------- Landing and rent ---------- */

function landOnProperty(playerIndex) {
  const player = players[playerIndex];
  const property = properties[player.position];

  if (property.type==='start') {
    player.money += 1500;
    log(`${player.name} مرّ من البداية وحصل على 1,500 ج.`);
    setCard('نقطة البداية','حصلت على مكافأة المرور.');
  } else if (property.type==='tax') {
    const amount = property.price;
    player.money = Math.max(0,player.money-amount);
    log(`${player.name} دفع ضريبة ${money(amount)}.`);
    setCard('ضريبة','تم خصم قيمة الضريبة من رصيدك.');
  } else if (property.type==='chance') {
    drawChance(playerIndex);
  } else if (property.type==='gotojail') {
    player.position = 10;
    player.jailed = true;
    positionToken(playerIndex,true);
    log(`${player.name} ذهب إلى السجن.`);
    setCard('اذهب إلى السجن','ستفقد دورًا واحدًا.');
  } else if (property.type==='jail') {
    setCard('زيارة السجن','أنت في زيارة فقط. لا توجد عقوبة.');
  } else if (property.type==='free') {
    player.money += 500;
    log(`${player.name} حصل على مكافأة الاستراحة 500 ج.`);
    setCard('استراحة مجانية','حصلت على 500 ج.');
  } else if (property.type==='utility') {
    handleUtility(playerIndex,property);
  } else {
    handleProperty(playerIndex,property);
  }

  if (player.money<=0) bankrupt(playerIndex);
  refreshUI();
}

function handleProperty(playerIndex,property) {
  const player = players[playerIndex];

  if (property.owner===null) {
    if (playerIndex===0) {
      setCard(
        `عقار متاح: ${property.name}`,
        `سعر الشراء ${money(property.price)}. يمكنك شراء العقار أو إنهاء دورك.`
      );
    } else if (player.money>=property.price && Math.random()<0.72) {
      player.money-=property.
