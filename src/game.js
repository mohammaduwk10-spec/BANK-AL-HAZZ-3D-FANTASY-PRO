
function createBoard() {
  boardGroup = new THREE.Group();
  scene.add(boardGroup);

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(24.8,0.72,24.8),
    mat(0x26374a,0.58,0.28)
  );
  base.position.y = -0.52;
  base.receiveShadow = true;
  base.castShadow = true;
  boardGroup.add(base);

  const top = new THREE.Mesh(
    new THREE.BoxGeometry(23.8,0.12,23.8),
    mat(0x304b58,0.55,0.18)
  );
  top.position.y = -0.10;
  top.receiveShadow = true;
  boardGroup.add(top);

  const trim = mat(0xd4ad63,0.32,0.72);

  box(24.1,0.10,0.16,trim,0,-0.015,11.92,boardGroup);
  box(24.1,0.10,0.16,trim,0,-0.015,-11.92,boardGroup);
  box(0.16,0.10,23.8,trim,11.92,-0.015,0,boardGroup);
  box(0.16,0.10,23.8,trim,-11.92,-0.015,0,boardGroup);

  const center = new THREE.Mesh(
    new THREE.BoxGeometry(18.0,0.10,18.0),
    mat(0x36545c,0.62,0.12)
  );
  center.position.y = 0.005;
  center.receiveShadow = true;
  boardGroup.add(center);

  const innerGold = mat(0xe0bd72,0.3,0.65);

  box(18.25,0.08,0.12,innerGold,0,0.08,9.05,boardGroup);
  box(18.25,0.08,0.12,innerGold,0,0.08,-9.05,boardGroup);
  box(0.12,0.08,18.0,innerGold,9.05,0.08,0,boardGroup);
  box(0.12,0.08,18.0,innerGold,-9.05,0.08,0,boardGroup);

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

    tile.position.set(pos.x,0.10,pos.z);
    tile.rotation.y = pos.rotation;
    boardGroup.add(tile);

    const baseColor =
      p.type==='property' ? tileColor(i) : 0x34485a;

    box(2.25,0.30,1.72,mat(baseColor,0.52,0.22),0,0.03,0,tile);
    box(2.12,0.055,1.58,mat(0xe8ddc8,0.58,0.08),0,0.205,0,tile);

    const building = createBuilding(p);
    building.position.set(0,0.25,0.1);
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
