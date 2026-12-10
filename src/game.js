
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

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
    const button = document.createElement('button');
    button.id = 'upgradeBtn';
    button.textContent = 'تطوير العقار';
    button.disabled = true;
    actions.insertBefore(button, ui.endBtn);
  }

  ui.upgradeBtn = $('upgradeBtn');

  if (!$('propertyInfo')) {
    const info = document.createElement('div');
    info.id = 'propertyInfo';
    info.className = 'propertyInfo';
    info.innerHTML = '<h3>تفاصيل العقار</h3><p>اختر عقارًا لعرض التفاصيل.</p>';
    ui.actionCard?.after(info);
  }

  ui.propertyInfo = $('propertyInfo');
}

ensureExtraUI();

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
let tokenMeshes = [];
let clock = new THREE.Clock();

const money = n => `${Math.round(n).toLocaleString('en-US')} ج`;

function mat(color, roughness=0.7, metalness=0) {
  return new THREE.MeshStandardMaterial({color,roughness,metalness});
}

function box(w,h,d,material,x=0,y=0,z=0,parent=scene) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(rt,rb,h,material,x=0,y=0,z=0,parent=scene) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rt,rb,h,24),
    material
  );
  mesh.position.set(x,y,z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(r,material,x=0,y=0,z=0,parent=scene) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(r,24,18),
    material
  );
  mesh.position.set(x,y,z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function init3D() {
  if (!ui.scene) throw new Error('مساحة العرض غير موجودة');

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101827);
  scene.fog = new THREE.Fog(0x101827,25,65);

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

  scene.add(new THREE.HemisphereLight(0xc8e4ff,0x49351e,2));

  const sun = new THREE.DirectionalLight(0xffe3b4,3.1);
  sun.position.set(-10,20,12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  scene.add(sun);

  const fill = new THREE.PointLight(0x4b91ff,45,45);
  fill.position.set(10,8,-10);
  scene.add(fill);

  createBoard();
  createPlayers3D();
  animate();
}

function tilePosition(i) {
  const side = 9;
  const step = 2.25;

  let x,z,rotation;

  if (i <= 8) {
    x = side - i * step;
    z = side;
    rotation = 0;
  } else if (i <= 17) {
    x = -side;
    z = side - (i - 8) * step;
    rotation = Math.PI / 2;
  } else if (i <= 26) {
    x = -side + (i - 17) * step;
    z = -side;
    rotation = Math.PI;
  } else {
    x = side;
    z = -side + (i - 26) * step;
    rotation = -Math.PI / 2;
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

  boardGroup.add(makeCenterLandmark());

  properties = maps[currentMap].map((p,i)=>({
    id:i,
    name:p[0],
    price:p[1],
    type:p[2] || 'property',
    owner:null,
    level:0,
    rent:Math.max(80,Math.round(p[1]*0.12)),
    mesh:null,
    building:null
  }));

  properties.forEach((p,i)=>{
    const pos = tilePosition(i);
    const tile = new THREE.Group();

    tile.position.set(pos.x,0,pos.z);
    tile.rotation.y = pos.rotation;
    boardGroup.add(tile);

    box(
      2.25,0.35,1.65,
      mat(p.type==='property'?tileColor(i):0x34485a,0.6,0.15),
      0,0.03,0,tile
    );

    box(2.12,0.055,1.52,mat(0xe5d5b7),0,0.23,0,tile);

    const building = createBuilding(p);
    building.position.set(0,0.27,0.1);
    tile.add(building);

    p.mesh = tile;
    p.building = building;

    if (p.type !== 'property') {
      building.visible = false;
      addSpecialDecoration(tile,p);
    }
  });

  addPalmTrees();
}

function createBuilding(property) {
  const group = new THREE.Group();
  const level = property.level;
  const height = 0.65 + Math.min(level,18)*0.13;

  const baseColor = new THREE.Color(tileColor(property.id));

  box(0.95,0.13,0.85,mat(0x9b9b91),0,0.08,0,group);

  const body = box(
    0.82,height,0.72,
    new THREE.MeshStandardMaterial({
      color:baseColor,
      roughness:0.48,
      metalness:0.12
    }),
    0,0.16+height/2,0,group
  );

  box(0.9,0.13,0.8,mat(0xd4b783),0,0.2+height,0,group);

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
    box(1.05,0.06,0.92,mat(0xd7c7a8),0,0.22+height,0,group);
  }

  if (level >= 5) {
    cylinder(0.025,0.035,0.65,mat(0xe6c15d),0,0.62+height,0,group);
    sphere(0.09,mat(0xffcf69),0,0.98+height,0,group);
  }

  if (level >= 10) {
    box(0.55,0.12,0.1,mat(0xf1d07a),0,0.45+height,0.4,group);
  }

  group.userData.body = body;
  return group;
}

function rebuildBuilding(property) {
  if (!property.mesh || !property.building) return;

  property.mesh.remove(property.building);

  const replacement = createBuilding(property);
  replacement.position.set(0,0.27,0.1);
  property.mesh.add(replacement);
  property.building = replacement;
}

function addSpecialDecoration(tile,p) {
  const gold = mat(0xe4bd67,0.35,0.5);

  if (p.type === 'start') {
    cylinder(0.42,0.5,0.3,gold,0,0.34,0,tile);
    sphere(0.23,mat(0xffd978),0,0.65,0,tile);
  } else if (p.type === 'chance') {
    box(0.65,0.45,0.55,mat(0x9d69c7),0,0.55,0,tile);
    box(0.72,0.08,0.62,gold,0,0.82,0,tile);
  } else if (p.type === 'tax') {
    cylinder(0.3,0.3,0.55,mat(0xc45e57),0,0.55,0,tile);
  } else if (p.type === 'jail' || p.type === 'gotojail') {
    for(let x=-1;x<=1;x++) {
      box(0.07,0.65,0.07,mat(0xa7b5c0),x*0.2,0.6,0,tile);
    }
    box(0.7,0.08,0.12,gold,0,0.95,0,tile);
  } else if (p.type === 'free') {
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
    const pyramid1 = new THREE.Mesh(
      new THREE.ConeGeometry(2.4,3.2,4),
      mat(0xd6b16d)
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
    group.add(pyramid2);

    box(1.4,0.45,0.5,mat(0xc7a66c),1,0.35,2,group);
    sphere(0.28,mat(0xc7a66c),1.55,0.8,2,group);
  } else {
    cylinder(0.38,0.6,4,mat(0x91a8b6),-2,2,0,group);
    cylinder(0.7,0.7,0.2,mat(0xd5b66f),-2,3.1,0,group);
    sphere(0.25,mat(0xffd47a),-2,4.1,0,group);

    box(1.4,2.2,1.1,mat(0x6e9ab0),2,1.1,0,group);
    box(1.65,0.12,1.3,mat(0xd6b46e),2,2.25,0,group);
  }

  return group;
}

function addPalmTrees() {
  const trunk = mat(0x8c633c);
  const leaves = mat(0x3e9865);

  for(let i=0;i<8;i++) {
    const a = i*Math.PI/4;
    const x = Math.cos(a)*6.3;
    const z = Math.sin(a)*6.3;

    cylinder(0.12,0.2,1.4,trunk,x,0.65,z,boardGroup);

    for(let j=0;j<5;j++) {
      const leaf = box(0.12,0.06,1.3,leaves,x,1.45,z,boardGroup);
      leaf.rotation.y = a+j*Math.PI*2/5;
      leaf.rotation.z = -0.25;
    }
  }
}

function createCharacter(color,index) {
  const group = new THREE.Group();

  const skins = [0xe9b88e,0xd5a27b,0xf0c8a0,0xb98160];
  const skin = mat(skins[index]);
  const clothes = mat(color);
  const dark = mat(0x263443);

  cylinder(0.28,0.32,0.65,clothes,0,0.55,0,group);
  sphere(0.25,skin,0,1.08,0,group);
  sphere(0.26,dark,0,1.29,-0.015,group);

  const eyes = mat(0x17212a);
  sphere(0.035,eyes,-0.09,1.1,0.22,group);
  sphere(0.035,eyes,0.09,1.1,0.22,group);

  for(const side of [-1,1]) {
    cylinder(0.075,0.075,0.42,clothes,side*0.34,0.55,0,group).rotation.z = side*0.35;
    cylinder(0.09,0.1,0.3,dark,side*0.14,0.15,0,group);
  }

  cylinder(0.43,0.43,0.09,mat(color,0.3,0.4),0,0.04,0,group);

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
  
function positionToken(index,animateMove=false) {
  const token = tokenMeshes[index];
  const player = players[index];

  if (!token || !player || !properties.length) return;

  const tile = tilePosition(player.position);

  const offsets = [
    [-0.34,0.34],
    [0.34,0.34],
    [-0.34,-0.34],
    [0.34,-0.34]
  ];

  const offset = offsets[index] || [0,0];

  const target = new THREE.Vector3(
    tile.x + offset[0],
    0.08,
    tile.z + offset[1]
  );

  token.rotation.y = tile.rotation;

  if (animateMove && clock) {
    token.userData.from = token.position.clone();
    token.userData.to = target;
    token.userData.moveStart = clock.getElapsedTime();
    token.userData.moving = true;
  } else {
    token.position.copy(target);
    token.userData.moving = false;
    token.userData.from = target.clone();
    token.userData.to = target.clone();
  }
}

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
  if (boardGroup) {
    scene.remove(boardGroup);
    boardGroup.traverse(o=>{
      o.geometry?.dispose();
    });
  }

  createBoard();
}

function switchMap(map) {
  if (isAnimating || map===currentMap) return;

  currentMap = map;

  if (ui.mapName) {
    ui.mapName.textContent = map==='egypt'?'مصر':'العالم';
  }

  ui.egyptBtn?.classList.toggle('selected',map==='egypt');
  ui.worldBtn?.classList.toggle('selected',map==='world');

  resetPlayers();
  resetMap();

  if (tokenGroup) scene.remove(tokenGroup);
  createPlayers3D();

  setCard('مرحبًا بك في بنك الحظ','ابدأ اللعب على الخريطة الجديدة.');
  refreshUI();
}

function currentRent(p) {
  return Math.min(
    100000000,
    Math.round(p.rent*Math.pow(1.55,Math.min(p.level,30)))
  );
}

function upgradeCost(p) {
  return Math.max(
    300,
    Math.min(100000000,Math.round(p.price*0.25*Math.pow(1.32,p.level)))
  );
}

function nextRent(p) {
  return Math.min(
    100000000,
    Math.round(p.rent*Math.pow(1.55,Math.min(p.level+1,30)))
  );
}

function buyProperty() {
  const player = players[currentPlayer];
  const p = properties[player.position];

  if (!player.isHuman || !hasRolled || !p ||
      !['property','utility'].includes(p.type) || p.owner!==null) return;

  if (player.money < p.price) {
    notify('رصيدك لا يكفي للشراء');
    return;
  }

  player.money -= p.price;
  player.properties.push(p.id);
  p.owner = currentPlayer;

  log(player.name+' اشترى '+p.name+' بمبلغ '+money(p.price));
  setCard('تم شراء العقار','أصبحت مالك '+p.name+'. يمكنك تطويره لزيادة الإيجار.');
  refreshUI();
}

function upgradeProperty() {
  const player = players[currentPlayer];
  const p = properties[player.position];

  if (!player.isHuman || !hasRolled || !p || p.owner!==currentPlayer) return;

  const cost = upgradeCost(p);

  if (player.money < cost) {
    notify('رصيدك لا يكفي للتطوير');
    return;
  }

  player.money -= cost;
  p.level++;

  rebuildBuilding(p);

  log('تم تطوير '+p.name+' إلى المستوى '+p.level);
  setCard('تم تطوير العقار','المستوى '+p.level+' · الإيجار الجديد '+money(currentRent(p)));

  refreshUI();
}

function landOnProperty(index) {
  const player = players[index];
  const p = properties[player.position];

  if (p.type==='start') {
    player.money += 1500;
    setCard('نقطة البداية','حصلت على 1,500 ج.');
  } else if (p.type==='tax') {
    player.money = Math.max(0,player.money-p.price);
    setCard('ضريبة','تم خصم '+money(p.price));
  } else if (p.type==='chance') {
    drawChance(index);
  } else if (p.type==='gotojail') {
    player.position = 10;
    player.jailed = true;
    positionToken(index,true);
    setCard('اذهب إلى السجن','ستفقد دورًا واحدًا.');
  } else if (p.type==='jail') {
    setCard('زيارة السجن','لا توجد عقوبة.');
  } else if (p.type==='free') {
    player.money += 500;
    setCard('استراحة مجانية','حصلت على 500 ج.');
  } else if (p.type==='utility') {
    handleUtility(index,p);
  } else {
    handleProperty(index,p);
  }

  if (player.money<=0) bankrupt(index);

  refreshUI();
}

function handleProperty(index,p) {
  const player = players[index];

  if (p.owner===null) {
    if (player.isHuman) {
      setCard('عقار متاح: '+p.name,'سعر الشراء '+money(p.price));
    } else if (player.money>=p.price && Math.random()<0.72) {
      player.money -= p.price;
      player.properties.push(p.id);
      p.owner = index;
      log(player.name+' اشترى '+p.name);
    }
  } else if (p.owner!==index) {
    const rent = currentRent(p);

    player.money = Math.max(0,player.money-rent);
    players[p.owner].money += rent;

    log(player.name+' دفع إيجار '+money(rent));
    setCard('دفع الإيجار','تم دفع '+money(rent)+' مقابل '+p.name);
  } else {
    setCard('عقارك','المستوى '+p.level+' · الإيجار '+money(currentRent(p)));
  }
}

function handleUtility(index,p) {
  if (p.owner===null && players[index].money>=p.price) {
    if (!players[index].isHuman && Math.random()<0.6) {
      players[index].money -= p.price;
      players[index].properties.push(p.id);
      p.owner = index;
    } else if (players[index].isHuman) {
      setCard('مرفق متاح','يمكنك شراء '+p.name+' مقابل '+money(p.price));
    }
  } else if (p.owner!==null && p.owner!==index) {
    const fee = 600;
    players[index].money = Math.max(0,players[index].money-fee);
    players[p.owner].money += fee;
  }
}

function drawChance(index) {
  const p = players[index];

  const cards = [
    ['مكافأة من بنك الحظ',1200],
    ['هدية مالية',700],
    ['صيانة طارئة',-900],
    ['غرامة مرورية',-600],
    ['استثمار ناجح',1600],
    ['مصاريف إضافية',-500]
  ];

  const card = cards[Math.floor(Math.random()*cards.length)];

  p.money = Math.max(0,p.money+card[1]);

  setCard('بطاقة الحظ',card[0]+' · '+money(card[1]));
  log(card[0]+' للاعب '+p.name);
}

function bankrupt(index) {
  const p = players[index];

  if (!p || p.out) return;

  p.out = true;
  p.money = 0;

  p.properties.forEach(id=>{
    if (properties[id]) properties[id].owner = null;
  });

  p.properties = [];

  log(p.name+' أفلس وخرج من اللعبة.');

  const active = players.filter(x=>!x.out);

  if (active.length<=1) {
    gameOver = true;
    setCard('انتهت اللعبة',active.length?'الفائز هو '+active[0].name:'لا يوجد فائز');
  }
}

function notify(message) {
  if (!ui.toast) return;

  ui.toast.textContent = message;
  ui.toast.classList.add('show');

  clearTimeout(notify.timer);

  notify.timer = setTimeout(()=>{
    ui.toast.classList.remove('show');
  },2400);
}

function log(message) {
  if (!ui.log) return;

  const item = document.createElement('div');
  item.className = 'logItem';
  item.textContent = message;

  ui.log.prepend(item);

  while (ui.log.children.length>30) {
    ui.log.lastElementChild.remove();
  }
}

function setCard(title,description) {
  if (!ui.actionCard) return;

  ui.actionCard.innerHTML = '';

  const h = document.createElement('h3');
  const p = document.createElement('p');

  h.textContent = title;
  p.textContent = description;

  ui.actionCard.append(h,p);
}

function refreshUI() {
  const human = players[0];
  const p = properties[human.position];

  if (ui.cash) ui.cash.textContent = money(human.money);

  if (ui.turnLabel) {
    ui.turnLabel.textContent = currentPlayer===0?'دورك الآن':'دور '+players[currentPlayer].name;
  }

  if (ui.rollBtn) {
    ui.rollBtn.disabled = gameOver || hasRolled || currentPlayer!==0 || human.out;
  }

  if (ui.buyBtn) {
    ui.buyBtn.disabled =
      gameOver || !hasRolled || currentPlayer!==0 ||
      !p || !['property','utility'].includes(p.type) || p.owner!==null ||
      human.money<p.price;
  }

  if (ui.upgradeBtn) {
    ui.upgradeBtn.disabled =
      gameOver || !hasRolled || currentPlayer!==0 ||
      !p || p.owner!==0 || human.money<upgradeCost(p);
  }

  if (ui.endBtn) {
    ui.endBtn.disabled = gameOver || !hasRolled || currentPlayer!==0;
  }

  if (ui.propertyInfo && p) {
    const owner = p.owner===null?'غير مملوك':players[p.owner].name;

    ui.propertyInfo.innerHTML =
      '<h3>تفاصيل العقار</h3>'+
      '<p>'+p.name+' · المالك: '+owner+' · المستوى: '+p.level+'</p>'+
      '<p>الإيجار الحالي: '+money(currentRent(p))+'</p>'+
      (p.owner===0
        ? '<p>تكلفة التطوير: '+money(upgradeCost(p))+
          ' · الإيجار بعد التطوير: '+money(nextRent(p))+'</p>'
        : '');
  }

  if (ui.players) {
    ui.players.innerHTML = '';

    players.forEach((p,i)=>{
      const card = document.createElement('div');

      card.className =
        'playerCard'+
        (p.out?' out':'')+
        (i===currentPlayer?' active':'');

      card.textContent = p.name+' — '+money(p.money);

      ui.players.appendChild(card);
    });
  }
}

function nextPlayer() {
  if (gameOver) return;

  let attempts = 0;

  do {
    currentPlayer = (currentPlayer+1)%players.length;
    attempts++;
  } while (players[currentPlayer].out && attempts<players.length);

  if (players[currentPlayer].jailed) {
    players[currentPlayer].jailed = false;
    log(players[currentPlayer].name+' فقد هذا الدور بسبب السجن.');
    currentPlayer = (currentPlayer+1)%players.length;
  }

  hasRolled = false;
  refreshUI();

  if (currentPlayer!==0 && !gameOver) {
    setTimeout(computerTurn,700);
  }
}

function finishTurn() {
  if (currentPlayer===0 && hasRolled && !gameOver) {
    nextPlayer();
  }
}

function movePlayer(index,steps) {
  const player = players[index];
  const old = player.position;

  player.position = (old+steps)%properties.length;

  if (old+steps>=properties.length) {
    player.money += 1500;
    log(player.name+' مرّ بنقطة البداية وحصل على 1,500 ج.');
  }

  positionToken(index,true);

  setTimeout(()=>{
    landOnProperty(index);

    if (index!==0 && !gameOver) {
      setTimeout(nextPlayer,850);
    }

    refreshUI();
  },850);
}

function rollDice() {
  if (currentPlayer!==0 || hasRolled || gameOver || isAnimating) return;

  const value = 1+Math.floor(Math.random()*6);

  hasRolled = true;

  if (ui.dice) {
    ui.dice.textContent = ['⚀','⚁','⚂','⚃','⚄','⚅'][value-1];
  }

  isAnimating = true;

  movePlayer(0,value);

  setTimeout(()=>{
    isAnimating = false;
    refreshUI();
  },950);
}

function computerTurn() {
  if (gameOver || currentPlayer===0 || players[currentPlayer].out) return;

  const value = 1+Math.floor(Math.random()*6);

  if (ui.dice) {
    ui.dice.textContent = ['⚀','⚁','⚂','⚃','⚄','⚅'][value-1];
  }

  log(players[currentPlayer].name+' رمى النرد: '+value);

  movePlayer(currentPlayer,value);
}

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(),0.05);
  const elapsed = clock.getElapsedTime();

  tokenMeshes.forEach(token=>{
    if (token.userData.moving) {
      const t = Math.min(1,(elapsed-token.userData.moveStart)/0.75);

      token.position.lerpVectors(
        token.userData.from,
        token.userData.to,
        t
      );

      token.position.y = 0.08+Math.sin(t*Math.PI)*0.5;

      if (t>=1) {
        token.userData.moving = false;
        token.position.y = 0.08;
      }
    } else {
      token.rotation.y += delta*0.2;
    }
  });

  if (cameraAutoRotate && camera) {
    camera.position.applyAxisAngle(new THREE.Vector3(0,1,0),delta*0.12);
  }

  if (controls) controls.update();

  if (renderer && scene && camera) {
    renderer.render(scene,camera);
  }
}

function bindEvents() {
  ui.rollBtn?.addEventListener('click',rollDice);
  ui.buyBtn?.addEventListener('click',buyProperty);
  ui.endBtn?.addEventListener('click',finishTurn);
  ui.upgradeBtn?.addEventListener('click',upgradeProperty);

  ui.egyptBtn?.addEventListener('click',()=>switchMap('egypt'));
  ui.worldBtn?.addEventListener('click',()=>switchMap('world'));

  ui.zoomIn?.addEventListener('click',()=>{
    if (camera) camera.position.multiplyScalar(0.88);
  });

  ui.zoomOut?.addEventListener('click',()=>{
    if (camera) camera.position.multiplyScalar(1.12);
  });

  ui.rotateBtn?.addEventListener('click',()=>{
    cameraAutoRotate = !cameraAutoRotate;
    notify(cameraAutoRotate?'تم تشغيل تدوير الكاميرا':'تم إيقاف تدوير الكاميرا');
  });

  ui.helpBtn?.addEventListener('click',()=>{
    ui.modal?.classList.remove('hidden');
  });

  ui.closeModal?.addEventListener('click',()=>{
    ui.modal?.classList.add('hidden');
  });

  ui.modal?.addEventListener('click',e=>{
    if (e.target===ui.modal) ui.modal.classList.add('hidden');
  });

  window.addEventListener('resize',()=>{
    if (!renderer || !camera || !ui.scene) return;

    const w = ui.scene.clientWidth;
    const h = Math.max(1,ui.scene.clientHeight);

    camera.aspect = w/h;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h);
  });
}

function startGame() {
  resetPlayers();
  bindEvents();
  init3D();
  refreshUI();

  log('بدأت اللعبة: أنت وثلاثة منافسين.');
}

try {
  startGame();
} catch(error) {
  console.error('Bank Al Hazz startup error:',error);
  notify('تعذر تشغيل اللعبة: '+(error.message||'خطأ غير معروف'));
  setCard('حدث خطأ في تشغيل اللعبة',error.message||'راجع اتصال الإنترنت ثم أعد فتح التطبيق.');
      }
         
