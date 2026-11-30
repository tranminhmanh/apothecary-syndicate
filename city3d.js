/* =========================================================
   NEW VERBENA 1928 — CINEMATIC 3D METROPOLIS (MATTE 1920s NOIR)
   - Dense Urban City Fabric + Surrounding Metropolis Skyline & Seawall
   - Matte Desaturated 1920s Palette (Zero Toy/Plastic Shine)
   - Stepped Art Deco Skyscrapers, Gabled Roofs, Weathered Asphalt & Curbs
   - Real Vehicle Physics (Right-Hand Lanes, Braking, Steering, Wheels)
   - Sidewalk Pedestrians, 3D Cargo Convoys & 3D Shootouts
   ========================================================= */

(function () {
  if (typeof THREE === 'undefined') {
    console.error('Three.js failed to load!');
    return;
  }

  const ROAD_X = [-96, -48, 0, 48, 96];
  const ROAD_Z = [-72, -24, 24, 72];
  const ROAD_W = 13;
  const LANE_OFFSET = 3.1;

  const DISTRICT_3D = {
    // Row 0 (North Waterfront & High Finance)
    docks:        { cx: -72, cz: -48, labelY: 14, roadNode: 6 },
    rail_yard:    { cx: -24, cz: -48, labelY: 16, roadNode: 7 },
    wall:         { cx:  24, cz: -48, labelY: 28, roadNode: 8 },
    chinatown:    { cx:  72, cz: -48, labelY: 15, roadNode: 8 },
    // Row 1 (Heart of the City)
    little_italy: { cx: -72, cz:   0, labelY: 15, roadNode: 11 },
    midtown:      { cx: -24, cz:   0, labelY: 20, roadNode: 12 },
    medical_row:  { cx:  24, cz:   0, labelY: 16, roadNode: 13 },
    casino_row:   { cx:  72, cz:   0, labelY: 17, roadNode: 13 },
    // Row 2 (South Industry, Underworld & Law)
    ironworks:    { cx: -72, cz:  48, labelY: 18, roadNode: 16 },
    slums:        { cx: -24, cz:  48, labelY: 14, roadNode: 17 },
    courthouse:   { cx:  24, cz:  48, labelY: 17, roadNode: 18 },
    city_hall:    { cx:  72, cz:  48, labelY: 18, roadNode: 18 },
  };

  const NODES = [];
  const COLS = ROAD_X.length;
  const ROWS = ROAD_Z.length;
  for (let iz = 0; iz < ROWS; iz++) {
    for (let ix = 0; ix < COLS; ix++) {
      NODES.push({ id: iz * COLS + ix, ix, iz, x: ROAD_X[ix], z: ROAD_Z[iz], neighbors: [] });
    }
  }
  NODES.forEach((n) => {
    if (n.ix > 0) n.neighbors.push(n.id - 1);
    if (n.ix < COLS - 1) n.neighbors.push(n.id + 1);
    if (n.iz > 0) n.neighbors.push(n.id - COLS);
    if (n.iz < ROWS - 1) n.neighbors.push(n.id + COLS);
  });

  function shortestRoadPath(startId, endId) {
    if (startId === endId) return [startId];
    const queue = [[startId]];
    const visited = new Set([startId]);
    while (queue.length > 0) {
      const path = queue.shift();
      const last = path[path.length - 1];
      for (const nxt of NODES[last].neighbors) {
        if (nxt === endId) return [...path, nxt];
        if (!visited.has(nxt)) { visited.add(nxt); queue.push([...path, nxt]); }
      }
    }
    return [startId, endId];
  }

  let scene, camera, renderer;
  const clock = new THREE.Clock();

  const camState = {
    target: new THREE.Vector3(0, 0, 4),
    radius: 205,
    theta: Math.PI / 4,
    phi: 0.84,
    shake: 0,
    draggingLeft: false,
    draggingRight: false,
    lastX: 0,
    lastY: 0,
    keys: {},
  };

  const vehicles = [];
  const pedestrians = [];
  const gangPatrols = [];
  const smokeParticles = [];
  const combatParticles = [];
  const smokeSources = [];
  let tugboatGroup = null;
  let districtMarkers = {};
  let overlayMeshes = {};
  let onDistrictClickCb = null;

  // =========================================================
  // CINEMATIC MATTE 1920s ARCHITECTURAL TEXTURES
  // =========================================================
  function makeRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#363432');
    g.addColorStop(0.5, '#42403d');
    g.addColorStop(1, '#363432');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 1600; i++) {
      const v = 46 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${v},${v - 1},${v - 3})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    ctx.fillStyle = 'rgba(20, 18, 16, 0.25)';
    ctx.fillRect(0, 48, 256, 26);
    ctx.fillRect(0, 182, 256, 26);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 1);
    return tex;
  }

  function makeSidewalkTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#8f877b';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? 'rgba(40,36,30,0.14)' : 'rgba(200,192,178,0.1)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    ctx.strokeStyle = 'rgba(42, 38, 32, 0.35)';
    ctx.lineWidth = 1.5;
    for (let p = 0; p < 256; p += 32) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(256, p); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    return tex;
  }

  function makeFacadeTexture(topHex, bottomHex, trimHex, cols = 4, rows = 4, hasShop = true) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, topHex);
    grad.addColorStop(0.72, bottomHex);
    grad.addColorStop(1, '#26201c'); // grounded ambient occlusion
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle weathered masonry grain
    for (let i = 0; i < 800; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? 'rgba(20,14,10,0.14)' : 'rgba(220,205,185,0.08)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
    }

    ctx.fillStyle = trimHex;
    ctx.fillRect(0, 0, 256, 11);
    ctx.fillStyle = 'rgba(18, 14, 10, 0.42)';
    ctx.fillRect(0, 11, 256, 4);

    const winRows = hasShop ? Math.max(1, rows - 1) : rows;
    const areaH = hasShop ? 190 : 238;
    const cellW = 256 / cols;
    const cellH = areaH / winRows;

    for (let r = 0; r < winRows; r++) {
      for (let col = 0; col < cols; col++) {
        const wx = col * cellW + cellW * 0.22;
        const wy = 19 + r * cellH + cellH * 0.14;
        const ww = cellW * 0.56;
        const wh = cellH * 0.65;

        ctx.fillStyle = trimHex;
        ctx.fillRect(wx - 3, wy - 4, ww + 6, 4);
        ctx.fillRect(wx - 3, wy + wh, ww + 6, 4);

        const wGrad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        if (Math.random() < 0.28) {
          wGrad.addColorStop(0, '#e6bd6c');
          wGrad.addColorStop(1, '#9c6c2d');
        } else {
          wGrad.addColorStop(0, '#2c333b');
          wGrad.addColorStop(1, '#1a1e24');
        }
        ctx.fillStyle = wGrad;
        ctx.fillRect(wx, wy, ww, wh);
        ctx.strokeStyle = '#181410';
        ctx.lineWidth = 2;
        ctx.strokeRect(wx, wy, ww, wh);

        ctx.strokeStyle = 'rgba(165, 155, 138, 0.42)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh);
        ctx.moveTo(wx, wy + wh * 0.52); ctx.lineTo(wx + ww, wy + wh * 0.52);
        ctx.stroke();
      }
    }

    if (hasShop) {
      ctx.fillStyle = '#29231f';
      ctx.fillRect(0, 200, 256, 56);
      ctx.fillStyle = trimHex;
      ctx.fillRect(0, 195, 256, 5);
      for (let col = 0; col < cols; col++) {
        const sx = col * cellW + 8, sw = cellW - 16;
        ctx.fillStyle = col === 1 ? '#38271b' : (Math.random() < 0.5 ? '#c4964c' : '#212529');
        ctx.fillRect(sx, 208, sw, 42);
        ctx.strokeStyle = '#14100d';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, 208, sw, 42);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeWaterTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#263a47';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(180, 196, 204, 0.14)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 36; i++) {
      const x = Math.random() * 230, y = Math.random() * 250;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 12, y - 3, x + 24, y); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(7, 5);
    return tex;
  }

  const MAT = {};
  function initMaterials() {
    MAT.ground = new THREE.MeshStandardMaterial({ color: 0x35322e, roughness: 0.96, metalness: 0.02 });
    MAT.asphalt = new THREE.MeshStandardMaterial({ map: makeRoadTexture(), roughness: 0.92, metalness: 0.03 });
    MAT.sidewalk = new THREE.MeshStandardMaterial({ map: makeSidewalkTexture(), roughness: 0.92, metalness: 0.02 });
    MAT.curb = new THREE.MeshStandardMaterial({ color: 0x6e685f, roughness: 0.92 });
    MAT.laneYellow = new THREE.MeshBasicMaterial({ color: 0xb8933e });
    MAT.laneWhite = new THREE.MeshBasicMaterial({ color: 0xbab3a6, transparent: true, opacity: 0.58 });
    MAT.water = new THREE.MeshStandardMaterial({ map: makeWaterTexture(), roughness: 0.35, metalness: 0.2 });

    // Rich Desaturated 1920s Matte Palette
    MAT.brickRed = new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#874938', '#633428', '#7d7264', 4, 4, true), roughness: 0.92 });
    MAT.brownstone = new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#6e4e3e', '#4d362b', '#695f54', 4, 4, true), roughness: 0.92 });
    MAT.ochreStone = new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#9e8158', '#786040', '#8c7d66', 4, 4, true), roughness: 0.9 });
    MAT.limestone = new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#b0a48e', '#857b6a', '#9c917d', 4, 4, true), roughness: 0.88 });
    MAT.decoTower = new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#9e9380', '#70685a', '#8c816f', 5, 7, false), roughness: 0.86 });
    MAT.decoSlate = new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#5c6670', '#414850', '#757d85', 4, 5, false), roughness: 0.88 });
    MAT.industrial = new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#544c46', '#3b3530', '#635c55', 5, 3, false), roughness: 0.94 });
    MAT.bgBlock = new THREE.MeshStandardMaterial({ map: makeFacadeTexture('#5e554d', '#3d3732', '#524b44', 4, 4, false), roughness: 0.95 });

    MAT.roofTar = new THREE.MeshStandardMaterial({ color: 0x363431, roughness: 0.95 });
    MAT.roofSlate = new THREE.MeshStandardMaterial({ color: 0x454d54, roughness: 0.9 });
    MAT.roofCopper = new THREE.MeshStandardMaterial({ color: 0x4f6b5d, roughness: 0.78, metalness: 0.12 });
    MAT.roofTile = new THREE.MeshStandardMaterial({ color: 0x6e392d, roughness: 0.9 });

    MAT.stonePlain = new THREE.MeshStandardMaterial({ color: 0x9c9282, roughness: 0.9 });
    MAT.stoneDark = new THREE.MeshStandardMaterial({ color: 0x383532, roughness: 0.9 });
    MAT.metalVent = new THREE.MeshStandardMaterial({ color: 0x858a8f, roughness: 0.65, metalness: 0.35 });
    MAT.brass = new THREE.MeshStandardMaterial({ color: 0x9e7d3b, roughness: 0.55, metalness: 0.4 });
    MAT.pagodaRed = new THREE.MeshStandardMaterial({ color: 0x7d2c25, roughness: 0.85 });
    MAT.awningGreen = new THREE.MeshStandardMaterial({ color: 0x2d523d, roughness: 0.9 });
    MAT.awningRed = new THREE.MeshStandardMaterial({ color: 0x732c29, roughness: 0.9 });
    MAT.awningBlue = new THREE.MeshStandardMaterial({ color: 0x2c425e, roughness: 0.9 });
    MAT.parkGreen = new THREE.MeshStandardMaterial({ color: 0x4b5c3e, roughness: 0.95 });
    MAT.treeLeaf = new THREE.MeshStandardMaterial({ color: 0x3a4d30, roughness: 0.94 });
    MAT.wood = new THREE.MeshStandardMaterial({ color: 0x5c412c, roughness: 0.92 });
    MAT.lanternGlow = new THREE.MeshBasicMaterial({ color: 0xe67a32 });
    MAT.windowGlow = new THREE.MeshBasicMaterial({ color: 0xebd08a });
    MAT.tire = new THREE.MeshStandardMaterial({ color: 0x1a1918, roughness: 0.92 });
    MAT.headlight = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    MAT.taillight = new THREE.MeshBasicMaterial({ color: 0x6e1818 });
    MAT.brakeLight = new THREE.MeshBasicMaterial({ color: 0xff2b2b });
  }

  function addTree(parent, x, z, scale = 1) {
    const t = new THREE.Group();
    t.position.set(x, 0.48, z);
    t.scale.setScalar(scale);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 2.2, 6), MAT.wood);
    trunk.position.y = 1.1; trunk.castShadow = true; t.add(trunk);
    const f1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 1), MAT.treeLeaf);
    f1.position.set(0, 3.0, 0); f1.castShadow = true; t.add(f1);
    const f2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), MAT.treeLeaf);
    f2.position.set(0.7, 3.6, 0.4); t.add(f2);
    parent.add(t);
  }

  function addCityBuilding(parent, x, z, w, h, d, wallMat, roofMat = MAT.roofTar, opts = {}) {
    const g = new THREE.Group();
    g.position.set(x, 0.48, z);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Cornice ledge
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.55, d + 0.5), MAT.stonePlain);
    cornice.position.y = h + 0.2;
    g.add(cornice);

    if (opts.pitched) {
      // Classic Gabled/Pitched Roof
      const pitch = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.8, 4), roofMat);
      pitch.position.y = h + 1.8;
      pitch.rotation.y = Math.PI / 4;
      pitch.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
      pitch.castShadow = true;
      g.add(pitch);
    } else {
      // Flat Roof with Parapet Walls + Rooftop Props
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.2, d - 0.3), roofMat);
      roof.position.y = h + 0.52;
      roof.receiveShadow = true;
      g.add(roof);

      const pH = 0.55, pT = 0.32;
      const pN = new THREE.Mesh(new THREE.BoxGeometry(w, pH, pT), MAT.stonePlain);
      pN.position.set(0, h + 0.7, -d / 2 + pT / 2); g.add(pN);
      const pS = pN.clone(); pS.position.z = d / 2 - pT / 2; g.add(pS);
      const pW = new THREE.Mesh(new THREE.BoxGeometry(pT, pH, d), MAT.stonePlain);
      pW.position.set(-w / 2 + pT / 2, h + 0.7, 0); g.add(pW);
      const pE = pW.clone(); pE.position.x = w / 2 - pT / 2; g.add(pE);

      if (!opts.noProps && w >= 5 && d >= 5) {
        const ph = new THREE.Mesh(new THREE.BoxGeometry(Math.min(2.6, w * 0.3), 1.3, Math.min(2.4, d * 0.3)), MAT.stoneDark);
        ph.position.set(-w * 0.2, h + 1.1, -d * 0.16); ph.castShadow = true; g.add(ph);
        const duct = new THREE.Mesh(new THREE.BoxGeometry(w * 0.4, 0.4, 0.5), MAT.metalVent);
        duct.position.set(w * 0.14, h + 0.8, d * 0.16); g.add(duct);

        if (opts.waterTower) {
          const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 1.5, 6), MAT.stoneDark);
          legs.position.set(w * 0.22, h + 1.2, -d * 0.18); g.add(legs);
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 1.8, 10), MAT.wood);
          tank.position.set(w * 0.22, h + 2.7, -d * 0.18); tank.castShadow = true; g.add(tank);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.65, 10), MAT.stoneDark);
          cap.position.set(w * 0.22, h + 3.9, -d * 0.18); g.add(cap);
        }
      }
    }

    if (opts.awning) {
      const awn = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.32, 1.35), opts.awning);
      awn.position.set(0, 2.2, d / 2 + 0.62);
      awn.rotation.x = 0.28;
      g.add(awn);
    }

    parent.add(g);
    return g;
  }

  function buildRoadNetworkAndSkyline() {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(660, 560), MAT.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.15;
    ground.receiveShadow = true;
    scene.add(ground);

    // Harbor Bay Water (North) + Stone Seawall Quay
    const harbor = new THREE.Mesh(new THREE.PlaneGeometry(460, 180), MAT.water);
    harbor.rotation.x = -Math.PI / 2;
    harbor.position.set(0, -0.05, -172);
    scene.add(harbor);

    const seawall = new THREE.Mesh(new THREE.BoxGeometry(460, 1.8, 4), MAT.curb);
    seawall.position.set(0, 0.6, -82);
    scene.add(seawall);

    // Horizontal Avenues
    ROAD_Z.forEach((z) => {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(300, ROAD_W), MAT.asphalt);
      road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, z); road.receiveShadow = true; scene.add(road);
      [-0.26, 0.26].forEach((off) => {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(290, 0.16), MAT.laneYellow);
        line.rotation.x = -Math.PI / 2; line.position.set(0, 0.04, z + off); scene.add(line);
      });
      for (let x = -138; x <= 138; x += 6) {
        if (ROAD_X.some((rx) => Math.abs(x - rx) < 7.5)) continue;
        [-3.4, 3.4].forEach((lo) => {
          const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.14), MAT.laneWhite);
          dash.rotation.x = -Math.PI / 2; dash.position.set(x, 0.04, z + lo); scene.add(dash);
        });
      }
    });

    // Vertical Avenues
    ROAD_X.forEach((x) => {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, 224), MAT.asphalt);
      road.rotation.x = -Math.PI / 2; road.position.set(x, 0.03, 28); road.receiveShadow = true; scene.add(road);
      [-0.26, 0.26].forEach((off) => {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 218), MAT.laneYellow);
        line.rotation.x = -Math.PI / 2; line.position.set(x + off, 0.05, 28); scene.add(line);
      });
      for (let z = -74; z <= 130; z += 6) {
        if (ROAD_Z.some((rz) => Math.abs(z - rz) < 7.5)) continue;
        [-3.4, 3.4].forEach((lo) => {
          const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.5), MAT.laneWhite);
          dash.rotation.x = -Math.PI / 2; dash.position.set(x + lo, 0.05, z); scene.add(dash);
        });
      }
    });

    // Crosswalks
    NODES.forEach((n) => {
      [-7.0, 7.0].forEach((off) => {
        for (let s = -4.2; s <= 4.2; s += 2.1) {
          const cw1 = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.55), MAT.laneWhite);
          cw1.rotation.x = -Math.PI / 2; cw1.position.set(n.x + off, 0.06, n.z + s); scene.add(cw1);
          const cw2 = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.5), MAT.laneWhite);
          cw2.rotation.x = -Math.PI / 2; cw2.position.set(n.x + s, 0.06, n.z + off); scene.add(cw2);
        }
      });
    });

    // Concrete Sidewalks + 3D Tactical Overlay Border Ring for all 12 Playable Districts
    Object.entries(DISTRICT_3D).forEach(([dId, d]) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(35.2, 0.45, 35.2), MAT.curb);
      curb.position.set(d.cx, 0.22, d.cz); curb.receiveShadow = true; scene.add(curb);
      const top = new THREE.Mesh(new THREE.BoxGeometry(34.6, 0.08, 34.6), MAT.sidewalk);
      top.position.set(d.cx, 0.46, d.cz); top.receiveShadow = true; scene.add(top);

      // 3D Glowing Tactical Border Ring (visible in Turf / Trade / Threat overlays)
      const ringGroup = new THREE.Group();
      ringGroup.position.set(d.cx, 0.62, d.cz);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xf2d26b, transparent: true, opacity: 0.85 });
      const bN = new THREE.Mesh(new THREE.BoxGeometry(36.4, 0.35, 1.1), ringMat); bN.position.z = -17.6; ringGroup.add(bN);
      const bS = bN.clone(); bS.position.z = 17.6; ringGroup.add(bS);
      const bW = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 36.4), ringMat); bW.position.x = -17.6; ringGroup.add(bW);
      const bE = bW.clone(); bE.position.x = 17.6; ringGroup.add(bE);
      ringGroup.visible = false;
      scene.add(ringGroup);
      overlayMeshes[dId] = { group: ringGroup, mat: ringMat };

      [[-16.4, -16.4], [16.4, -16.4], [-16.4, 16.4], [16.4, 16.4]].forEach(([lx, lz]) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 4.8, 6), MAT.stoneDark);
        pole.position.set(d.cx + lx, 2.8, d.cz + lz); scene.add(pole);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.36, 6, 6), MAT.windowGlow);
        lamp.position.set(d.cx + lx, 5.3, d.cz + lz); scene.add(lamp);
      });
    });

    // SURROUNDING METROPOLIS RING (12 outer blocks framing the 12 core districts)
    const outerBlocks = [
      [-120, -48], [-120, 0], [-120, 48], [-120, 96],
      [-72, 96], [-24, 96], [24, 96], [72, 96],
      [120, -48], [120, 0], [120, 48], [120, 96],
    ];
    const outerMats = [MAT.bgBlock, MAT.brownstone, MAT.industrial, MAT.brickRed];
    outerBlocks.forEach(([bx, bz], idx) => {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(35, 0.45, 35), MAT.curb);
      slab.position.set(bx, 0.22, bz); slab.receiveShadow = true; scene.add(slab);
      const g = new THREE.Group(); g.position.set(bx, 0, bz);
      addCityBuilding(g, -7.5, -7.5, 13, 7 + (idx % 4) * 2.2, 12, outerMats[idx % 4], MAT.roofTar, { noProps: false });
      addCityBuilding(g, 7.5, -7.5, 13, 9 + ((idx + 1) % 3) * 2, 12, outerMats[(idx + 1) % 4], MAT.roofSlate, { noProps: true });
      addCityBuilding(g, -7.5, 7.5, 13, 6 + ((idx + 2) % 3) * 2, 12, outerMats[(idx + 2) % 4], MAT.roofTar, { noProps: true });
      addCityBuilding(g, 7.5, 7.5, 13, 8 + (idx % 3) * 2, 12, outerMats[(idx + 3) % 4], MAT.roofSlate, { noProps: true });
      scene.add(g);
    });
  }

  function buildDistricts3D() {
    // 1. THE DOCKS (-72, -48) — Harbor Cove, Pier, Smoking Tugboat & Crane
    {
      const g = new THREE.Group(); g.position.set(-72, 0, -48);
      const cove = new THREE.Mesh(new THREE.PlaneGeometry(31, 15), MAT.water);
      cove.rotation.x = -Math.PI / 2; cove.position.set(0, 0.52, -8); g.add(cove);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.5, 13), MAT.wood);
      pier.position.set(-6, 0.65, -7); g.add(pier);

      tugboatGroup = new THREE.Group(); tugboatGroup.position.set(4, 0.6, -9);
      const hull = new THREE.Mesh(new THREE.BoxGeometry(11, 1.8, 4.2), MAT.stoneDark); hull.position.y = 0.8; hull.castShadow = true; tugboatGroup.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(5, 2.1, 3.2), MAT.stonePlain); cabin.position.set(-1, 2.4, 0); tugboatGroup.add(cabin);
      const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 3.2, 8), MAT.pagodaRed); funnel.position.set(2.2, 3.1, 0); tugboatGroup.add(funnel);
      g.add(tugboatGroup);
      smokeSources.push({ x: -72 + 6.2, y: 5.5, z: -48 - 9 });

      addCityBuilding(g, -8.5, 7.5, 12, 7.2, 11, MAT.brickRed, MAT.roofTar, { awning: MAT.awningBlue });
      addCityBuilding(g, 3.5, 7.5, 9, 6.2, 11, MAT.industrial, MAT.roofSlate, { waterTower: true });
      addCityBuilding(g, 11.5, 7.5, 6.5, 8.2, 11, MAT.brownstone, MAT.roofTar, {});
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.9, 10, 0.9), MAT.brass); mast.position.set(-12, 5.4, -1); g.add(mast);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(7, 0.6, 0.6), MAT.brass); arm.position.set(-9, 10, -1); arm.rotation.z = 0.2; g.add(arm);
      scene.add(g);
    }

    // 2. UNION STATION / RAIL YARD (-24, -48) — Arched Iron Train Shed, Clock Tower & Freight Cars
    {
      const g = new THREE.Group(); g.position.set(-24, 0, -48);
      // Main terminal building & clock tower
      addCityBuilding(g, -6, -7, 16, 8.5, 11, MAT.limestone, MAT.roofSlate, { noProps: true });
      const tower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 15.5, 4.2), MAT.ochreStone);
      tower.position.set(-11, 8.2, -7); tower.castShadow = true; g.add(tower);
      const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.3, 12), MAT.windowGlow);
      clockFace.rotation.x = Math.PI / 2; clockFace.position.set(-11, 13.0, -4.8); g.add(clockFace);
      const tCap = new THREE.Mesh(new THREE.ConeGeometry(3.1, 3.2, 4), MAT.roofCopper);
      tCap.position.set(-11, 17.5, -7); tCap.rotation.y = Math.PI / 4; g.add(tCap);

      // Arched iron train shed roof
      const shed = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 22, 12, 1, false, 0, Math.PI), MAT.decoSlate);
      shed.rotation.z = Math.PI / 2; shed.rotation.y = Math.PI / 2; shed.position.set(6.5, 4.5, 2); shed.castShadow = true; g.add(shed);

      // Rail tracks & 2 freight boxcars
      [-9, -3].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(28, 0.18, 1.2), MAT.stoneDark);
        rail.position.set(0, 0.56, rz + 12); g.add(rail);
      });
      const car1 = new THREE.Mesh(new THREE.BoxGeometry(9.5, 2.8, 3.2), MAT.brickRed); car1.position.set(-7, 2.1, 9); car1.castShadow = true; g.add(car1);
      const car2 = new THREE.Mesh(new THREE.BoxGeometry(9.5, 2.8, 3.2), MAT.wood); car2.position.set(5, 2.1, 9); car2.castShadow = true; g.add(car2);
      const loco = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 5.5, 10), MAT.stoneDark);
      loco.rotation.z = Math.PI / 2; loco.position.set(-10, 2.2, 3); g.add(loco);
      smokeSources.push({ x: -24 - 11.5, y: 4.5, z: -48 + 3 });
      scene.add(g);
    }

    // 3. WALL FINANCIAL DISTRICT (+24, -48) — Stepped 1928 Art Deco Skyscrapers & Bank
    {
      const g = new THREE.Group(); g.position.set(24, 0, -48);
      addCityBuilding(g, 0, -5, 12, 14, 11, MAT.decoTower, MAT.roofSlate, { noProps: true });
      addCityBuilding(g, 0, -5, 8.2, 21, 7.8, MAT.decoTower, MAT.roofSlate, { noProps: true });
      addCityBuilding(g, 0, -5, 4.8, 25.5, 4.8, MAT.limestone, MAT.roofCopper, { noProps: true });
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.42, 5.5, 8), MAT.stonePlain);
      spire.position.set(0, 28.5, -5); g.add(spire);

      addCityBuilding(g, -11, -5.5, 8.5, 16, 10.5, MAT.decoSlate, MAT.roofTar, { waterTower: true });
      addCityBuilding(g, 11, -5.5, 8.5, 18, 10.5, MAT.ochreStone, MAT.roofSlate, {});

      addCityBuilding(g, 0, 8.5, 16, 8.0, 9, MAT.limestone, MAT.roofCopper, { noProps: true });
      const bankRoof = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.6, 2.2, 4), MAT.roofCopper);
      bankRoof.position.set(0, 9.8, 8.5); bankRoof.rotation.y = Math.PI / 4; g.add(bankRoof);
      for (let i = -5.5; i <= 5.5; i += 2.2) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 7.4, 8), MAT.stonePlain);
        col.position.set(i, 4.2, 13.2); g.add(col);
      }
      addCityBuilding(g, -12, 8.5, 6.5, 9.5, 9, MAT.brownstone, MAT.roofTar, {});
      addCityBuilding(g, 12, 8.5, 6.5, 10.5, 9, MAT.brickRed, MAT.roofTar, {});
      scene.add(g);
    }

    // 4. CHINATOWN (+72, -48) — Pagoda, Brick Tenements & Glowing Lanterns
    {
      const g = new THREE.Group(); g.position.set(72, 0, -48);
      addCityBuilding(g, 0, -6, 11, 6.0, 10, MAT.brownstone, MAT.pagodaRed, { noProps: true });
      const roof1 = new THREE.Mesh(new THREE.ConeGeometry(8.8, 2.6, 4), MAT.pagodaRed); roof1.position.set(0, 8.0, -6); roof1.rotation.y = Math.PI / 4; g.add(roof1);
      const tier2 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.4, 6.2), MAT.pagodaRed); tier2.position.set(0, 9.8, -6); g.add(tier2);
      const roof2 = new THREE.Mesh(new THREE.ConeGeometry(6.0, 2.4, 4), MAT.brass); roof2.position.set(0, 12.6, -6); roof2.rotation.y = Math.PI / 4; g.add(roof2);

      addCityBuilding(g, -11, -6, 8, 8.5, 10, MAT.brickRed, MAT.roofTar, {});
      addCityBuilding(g, 11, -6, 8, 7.5, 10, MAT.ochreStone, MAT.roofSlate, {});
      addCityBuilding(g, -10.5, 7, 9, 8.2, 10, MAT.brickRed, MAT.roofTar, { awning: MAT.awningRed });
      addCityBuilding(g, 0, 7.2, 10, 6.8, 9.5, MAT.ochreStone, MAT.roofTile, { pitched: true });
      addCityBuilding(g, 10.5, 7, 9, 7.8, 10, MAT.brownstone, MAT.roofTar, { waterTower: true });
      for (let lx = -9; lx <= 9; lx += 3.6) {
        const lan = new THREE.Mesh(new THREE.SphereGeometry(0.52, 8, 8), MAT.lanternGlow);
        lan.position.set(lx, 5.5, 0.8); g.add(lan);
      }
      scene.add(g);
    }

    // 5. LITTLE ITALY (-72, 0) — Gothic Church, Dense Rowhouses & Apothecary
    {
      const g = new THREE.Group(); g.position.set(-72, 0, 0);
      addCityBuilding(g, -9, -7, 10, 8.2, 11, MAT.stoneDark, MAT.roofSlate, { pitched: true });
      [-12.6, -5.4].forEach((tx) => {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(2.5, 12.2, 2.5), MAT.stoneDark);
        tower.position.set(tx, 6.6, -2); tower.castShadow = true; g.add(tower);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(1.8, 2.8, 4), MAT.roofCopper);
        cap.position.set(tx, 14.0, -2); cap.rotation.y = Math.PI / 4; g.add(cap);
      });
      addCityBuilding(g, 2.5, -7.5, 9, 9.5, 10.5, MAT.brickRed, MAT.roofTar, { waterTower: true });
      addCityBuilding(g, 11.2, -7.5, 7.2, 8.2, 10.5, MAT.ochreStone, MAT.roofSlate, {});
      addCityBuilding(g, -9, 7.5, 10.5, 8.4, 10, MAT.brownstone, MAT.roofTar, { awning: MAT.awningBlue });
      addCityBuilding(g, 1.5, 7.5, 8.5, 9.0, 10, MAT.brickRed, MAT.roofTar, { awning: MAT.awningRed });
      addCityBuilding(g, 10.5, 7.5, 8.5, 8.6, 10, MAT.limestone, MAT.roofCopper, { awning: MAT.awningGreen });
      scene.add(g);
    }

    // 6. JAZZ MIDTOWN (-24, 0) — Grand Art Deco Theater, Warm Marquee & Hotel Tower
    {
      const g = new THREE.Group(); g.position.set(-24, 0, 0);
      // Grand Theater & Illuminated Marquee
      addCityBuilding(g, -3, -6, 16, 11.5, 12, MAT.ochreStone, MAT.roofCopper, { noProps: true });
      const marquee = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.8, 3.2), MAT.windowGlow);
      marquee.position.set(-3, 4.2, 1.2); g.add(marquee);
      const bladeSign = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.5, 2.2), MAT.lanternGlow);
      bladeSign.position.set(-10.8, 7.8, 0.8); g.add(bladeSign);

      // Jazz Hotel Tower
      addCityBuilding(g, 10.5, -6, 8.5, 17.5, 11, MAT.decoTower, MAT.roofSlate, { waterTower: true });
      // Speakeasy Clubs & Jazz Row
      addCityBuilding(g, -9.5, 8.5, 10, 8.5, 9.5, MAT.brickRed, MAT.roofTar, { awning: MAT.awningRed });
      addCityBuilding(g, 1.5, 8.5, 9.5, 9.2, 9.5, MAT.brownstone, MAT.roofTar, { awning: MAT.awningBlue });
      addCityBuilding(g, 11, 8.5, 7.5, 10.5, 9.5, MAT.decoSlate, MAT.roofSlate, {});
      addTree(g, -14, 1.5, 0.9);
      addTree(g, 14, 1.5, 0.9);
      scene.add(g);
    }

    // 7. ST. JUDE MEDICAL ROW (+24, 0) — H-Shaped Hospital, Red Cross Rooftop & Courtyard
    {
      const g = new THREE.Group(); g.position.set(24, 0, 0);
      // Main Hospital Central Wing & Side Wings
      addCityBuilding(g, 0, -6.5, 22, 10.5, 10, MAT.limestone, MAT.roofSlate, { noProps: true });
      addCityBuilding(g, -10, 4.5, 8.5, 8.5, 13, MAT.limestone, MAT.roofTar, { waterTower: true });
      addCityBuilding(g, 10, 4.5, 8.5, 8.5, 13, MAT.ochreStone, MAT.roofTar, {});
      // Rooftop Medical Cross Emblem
      const crossA = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.35, 1.5), MAT.pagodaRed);
      crossA.position.set(0, 11.4, -6.5); g.add(crossA);
      const crossB = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.35, 5.2), MAT.pagodaRed);
      crossB.position.set(0, 11.4, -6.5); g.add(crossB);
      // Courtyard Lawn & Trees
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(10, 0.25, 12), MAT.parkGreen);
      lawn.position.set(0, 0.58, 6); lawn.receiveShadow = true; g.add(lawn);
      addTree(g, -2.5, 8.5, 0.95);
      addTree(g, 2.5, 8.5, 0.9);
      scene.add(g);
    }

    // 8. VELVET QUARTER / CASINO ROW (+72, 0) — Grand Casino Palace, Gold Dome & Fountain
    {
      const g = new THREE.Group(); g.position.set(72, 0, 0);
      // Casino Palace
      addCityBuilding(g, 0, -6, 20, 10.5, 12, MAT.ochreStone, MAT.pagodaRed, { noProps: true });
      const cDome = new THREE.Mesh(new THREE.SphereGeometry(4.4, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), MAT.brass);
      cDome.position.set(0, 11.2, -6); cDome.castShadow = true; g.add(cDome);
      const entryGlow = new THREE.Mesh(new THREE.BoxGeometry(9.5, 1.5, 2.2), MAT.windowGlow);
      entryGlow.position.set(0, 3.6, 0.8); g.add(entryGlow);
      // Flanking Luxury Hotels
      addCityBuilding(g, -11, 7.5, 8.5, 13.5, 10, MAT.brickRed, MAT.roofCopper, { awning: MAT.awningRed });
      addCityBuilding(g, 11, 7.5, 8.5, 13.5, 10, MAT.decoTower, MAT.roofCopper, { awning: MAT.awningRed });
      // Central Plaza Fountain
      const fBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.9, 14), MAT.stonePlain); fBase.position.set(0, 0.9, 8); g.add(fBase);
      const fPool = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.96, 14), MAT.water); fPool.position.set(0, 0.96, 8); g.add(fPool);
      scene.add(g);
    }

    // 9. IRONWORKS (-72, +48) — Brick Factories, Steel Tanks & 3 Smokestacks
    {
      const g = new THREE.Group(); g.position.set(-72, 0, 48);
      addCityBuilding(g, -6.5, 5.5, 16, 8.2, 13.5, MAT.industrial, MAT.roofTar, {});
      addCityBuilding(g, 9.2, 5.5, 12, 7.0, 13.5, MAT.brickRed, MAT.roofSlate, { waterTower: true });
      [[-10, -8, 17], [-4, -9, 19], [2, -8, 16]].forEach(([sx, sz, sh]) => {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.35, sh, 10), MAT.brownstone);
        stack.position.set(sx, sh / 2 + 0.4, sz); stack.castShadow = true; g.add(stack);
        smokeSources.push({ x: -72 + sx, y: sh + 0.8, z: 48 + sz });
      });
      [8, 12.2].forEach((tx) => {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 5.5, 12), MAT.decoSlate);
        tank.position.set(tx, 3.1, -8); g.add(tank);
      });
      scene.add(g);
    }

    // 10. THE BOWERY / SLUMS (-24, +48) — Crowded Tenements, Alleyway & Barrels
    {
      const g = new THREE.Group(); g.position.set(-24, 0, 48);
      addCityBuilding(g, -10.5, -8, 9.5, 7.2, 9.5, MAT.brownstone, MAT.roofTar, { waterTower: true });
      addCityBuilding(g, 0, -8, 9.5, 6.4, 9.5, MAT.bgBlock, MAT.roofTar, {});
      addCityBuilding(g, 10.5, -8, 9.5, 8.0, 9.5, MAT.industrial, MAT.roofSlate, {});
      addCityBuilding(g, -10.5, 8, 9.5, 6.0, 9.5, MAT.industrial, MAT.roofTar, {});
      addCityBuilding(g, 1.5, 8.5, 11, 7.0, 9.0, MAT.brickRed, MAT.roofTar, { pitched: true });
      addCityBuilding(g, 11.5, 8, 7.5, 5.8, 9.5, MAT.brownstone, MAT.roofTar, {});
      // Back-alley burn barrel fire glow
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 8), MAT.stoneDark);
      barrel.position.set(-2, 1.1, 0.5); g.add(barrel);
      const fire = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 6), MAT.lanternGlow);
      fire.position.set(-2, 1.9, 0.5); g.add(fire);
      smokeSources.push({ x: -24 - 2, y: 2.5, z: 48 + 0.5 });
      scene.add(g);
    }

    // 11. FEDERAL COURTHOUSE (+24, +48) — Neoclassical Steps, 6 Columns & Pediment
    {
      const g = new THREE.Group(); g.position.set(24, 0, 48);
      // Grand stone steps
      const steps = new THREE.Mesh(new THREE.BoxGeometry(22, 1.4, 6), MAT.stonePlain);
      steps.position.set(0, 1.1, 6.5); g.add(steps);
      addCityBuilding(g, 0, -3.5, 22, 11.5, 14, MAT.limestone, MAT.roofSlate, { noProps: true });
      // Classical pediment
      const ped = new THREE.Mesh(new THREE.ConeGeometry(13.5, 3.6, 4), MAT.stonePlain);
      ped.position.set(0, 13.8, -3.5); ped.rotation.y = Math.PI / 4; ped.scale.set(1.15, 1, 0.72); g.add(ped);
      // 6 Tall Columns
      for (let cx = -8.5; cx <= 8.5; cx += 3.4) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 10.5, 10), MAT.stonePlain);
        col.position.set(cx, 6.2, 4.2); col.castShadow = true; g.add(col);
      }
      addTree(g, -12, 10.5, 0.95);
      addTree(g, 12, 10.5, 0.95);
      scene.add(g);
    }

    // 12. CITY HALL (+72, +48) — Classical Sandstone Capitol, Verdigris Dome & Park
    {
      const g = new THREE.Group(); g.position.set(72, 0, 48);
      addCityBuilding(g, 0, -5.5, 24, 9.0, 12, MAT.limestone, MAT.roofCopper, { noProps: true });
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.9, 3.6, 16), MAT.stonePlain); drum.position.set(0, 11.2, -5.5); g.add(drum);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(4.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), MAT.roofCopper); dome.position.set(0, 13.0, -5.5); dome.castShadow = true; g.add(dome);
      const lawn = new THREE.Mesh(new THREE.BoxGeometry(26, 0.25, 11), MAT.parkGreen); lawn.position.set(0, 0.58, 9.5); lawn.receiveShadow = true; g.add(lawn);
      const fountain = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.8, 0.9, 14), MAT.stonePlain); fountain.position.set(0, 1.0, 9.5); g.add(fountain);
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.96, 14), MAT.water); pool.position.set(0, 1.05, 9.5); g.add(pool);
      addTree(g, -10.5, 6.5, 1.05);
      addTree(g, -10.5, 12.5, 0.92);
      addTree(g, 10.5, 6.5, 1.0);
      addTree(g, 10.5, 12.5, 0.95);
      scene.add(g);
    }
  }

  // =========================================================
  // 3D VEHICLES & PEDESTRIANS (STRICT LANE & SIDEWALK PHYSICS)
  // =========================================================
  function createCarMesh(colorHex, type = 'sedan', crateColors = []) {
    const root = new THREE.Group();
    const chassis = new THREE.Group();
    root.add(chassis);
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.62, metalness: 0.18 });
    const isTruck = type === 'truck', isPolice = type === 'police';

    if (isTruck) {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.2, 3.8), MAT.wood); bed.position.set(0, 1.05, -0.9); bed.castShadow = true; chassis.add(bed);
      crateColors.slice(0, 6).forEach((cHex, i) => {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.75, 0.85), new THREE.MeshStandardMaterial({ color: cHex, roughness: 0.8 }));
        crate.position.set((i % 2 === 0 ? -0.52 : 0.52), 1.9 + (i >= 4 ? 0.75 : 0), -2.0 + Math.floor((i % 4) / 2) * 1.15); chassis.add(crate);
      });
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.8, 1.9), bodyMat); cab.position.set(0, 1.45, 1.8); cab.castShadow = true; chassis.add(cab);
    } else {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 4.6), bodyMat); lower.position.y = 0.85; lower.castShadow = true; chassis.add(lower);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 2.3), isPolice ? MAT.stonePlain : MAT.stoneDark); cabin.position.set(0, 1.65, -0.2); cabin.castShadow = true; chassis.add(cabin);
    }

    [-0.75, 0.75].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 0.15), MAT.headlight); hl.position.set(hx, 0.9, isTruck ? 2.75 : 2.32); chassis.add(hl);
    });
    const brakeLights = [];
    [-0.75, 0.75].forEach((tx) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.15), MAT.taillight); tl.position.set(tx, 0.9, isTruck ? -2.8 : -2.32); chassis.add(tl); brakeLights.push(tl);
    });

    let sirenRed = null, sirenBlue = null;
    if (isPolice) {
      sirenRed = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2222 })); sirenRed.position.set(-0.45, 2.28, -0.2); chassis.add(sirenRed);
      sirenBlue = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), new THREE.MeshBasicMaterial({ color: 0x2288ff })); sirenBlue.position.set(0.45, 2.28, -0.2); chassis.add(sirenBlue);
    }

    const wheels = [];
    (isTruck ? [-1.9, 1.8] : [-1.45, 1.45]).forEach((zPos) => {
      [-1.15, 1.15].forEach((xPos) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.35, 10), MAT.tire); w.rotation.z = Math.PI / 2; w.position.set(xPos, 0.48, zPos); root.add(w); wheels.push(w);
      });
    });
    return { root, chassis, wheels, brakeLights, sirenRed, sirenBlue };
  }

  function getLaneTarget(fromNode, toNode, frac) {
    const dx = toNode.x - fromNode.x, dz = toNode.z - fromNode.z, len = Math.hypot(dx, dz) || 1;
    return { x: fromNode.x + dx * frac + (-dz / len) * LANE_OFFSET, z: fromNode.z + dz * frac + (dx / len) * LANE_OFFSET, heading: Math.atan2(dx, dz) };
  }

  function spawnAmbientTraffic() {
    const palette = [0x242220, 0x2f3b47, 0x5c2a26, 0x334232, 0xb88f32, 0x45352a];
    for (let i = 0; i < 22; i++) {
      const start = NODES[i % NODES.length], next = NODES[start.neighbors[Math.floor(Math.random() * start.neighbors.length)]];
      const meshObj = createCarMesh(palette[i % palette.length], 'sedan');
      const pos = getLaneTarget(start, next, Math.random() * 0.7);
      meshObj.root.position.set(pos.x, 0.04, pos.z); meshObj.root.rotation.y = pos.heading; scene.add(meshObj.root);
      vehicles.push({ ...meshObj, fromId: start.id, toId: next.id, speed: 8 + Math.random() * 6, maxSpeed: 13 + Math.random() * 6, accel: 12, brakeDecel: 26, heading: pos.heading, isBraking: false, route: null, isConvoy: false });
    }
  }

  function createPersonMesh(coatColor, isGangster = false) {
    const root = new THREE.Group();
    const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.88 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x241d18, roughness: 0.92 });
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.26), legMat); leftLeg.position.set(-0.18, 0.39, 0); root.add(leftLeg);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.26), legMat); rightLeg.position.set(0.18, 0.39, 0); root.add(rightLeg);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.45), coatMat); torso.position.y = 1.22; torso.castShadow = true; root.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), new THREE.MeshStandardMaterial({ color: 0xdec09c, roughness: 0.8 })); head.position.y = 1.98; root.add(head);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.07, 10), legMat); brim.position.y = 2.18; root.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.3, 10), legMat); crown.position.y = 2.36; root.add(crown);
    if (isGangster) { const gun = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 1.1), MAT.stoneDark); gun.position.set(0.42, 1.22, 0.52); root.add(gun); }
    return { root, leftLeg, rightLeg };
  }

  function getSidewalkPoint(cx, cz, sideProgress) {
    const R = 16.5;
    const p = ((sideProgress % 4) + 4) % 4;
    if (p < 1) return { x: cx - R + p * 2 * R, z: cz - R, heading: Math.PI / 2 };
    if (p < 2) return { x: cx + R, z: cz - R + (p - 1) * 2 * R, heading: 0 };
    if (p < 3) return { x: cx + R - (p - 2) * 2 * R, z: cz + R, heading: -Math.PI / 2 };
    return { x: cx - R, z: cz + R - (p - 3) * 2 * R, heading: Math.PI };
  }

  function spawnSidewalkCitizens() {
    const coats = [0x6e5544, 0x4f443c, 0x424f5c, 0x6b3e30, 0x5c5749, 0x3a4740];
    const blocks = Object.values(DISTRICT_3D);
    for (let i = 0; i < 42; i++) {
      const b = blocks[i % blocks.length];
      const person = createPersonMesh(coats[i % coats.length], false);
      scene.add(person.root);
      pedestrians.push({ ...person, cx: b.cx, cz: b.cz, progress: Math.random() * 4, dir: i % 2 === 0 ? 1 : -1, speed: 0.09 + Math.random() * 0.06, phase: Math.random() * 6 });
    }
  }

  // =========================================================
  // PHYSICS & ANIMATION LOOP
  // =========================================================
  function angleDiff(a, b) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function updateVehiclesPhysics(dt, elapsed) {
    for (let i = vehicles.length - 1; i >= 0; i--) {
      const v = vehicles[i];
      const target = getLaneTarget(NODES[v.fromId], NODES[v.toId], 1.0);
      const dx = target.x - v.root.position.x, dz = target.z - v.root.position.z;
      const distToEnd = Math.hypot(dx, dz);

      let desiredSpeed = distToEnd < 9 ? v.maxSpeed * 0.55 : v.maxSpeed;
      v.isBraking = false;

      const fwdX = Math.sin(v.heading), fwdZ = Math.cos(v.heading);
      for (let j = 0; j < vehicles.length; j++) {
        if (i === j) continue;
        const other = vehicles[j];
        const ox = other.root.position.x - v.root.position.x, oz = other.root.position.z - v.root.position.z;
        const dist = Math.hypot(ox, oz);
        if (dist < 13 && dist > 0.1) {
          if (((ox * fwdX + oz * fwdZ) / dist) > 0.82 && Math.cos(v.heading - other.heading) > 0.55) {
            desiredSpeed = Math.min(desiredSpeed, Math.max(0, other.speed * 0.85 - (dist < 7.5 ? 6 : 0)));
            v.isBraking = true;
          }
        }
      }

      const prevSpeed = v.speed;
      if (v.speed < desiredSpeed) v.speed = Math.min(desiredSpeed, v.speed + v.accel * dt);
      else if (v.speed > desiredSpeed) { v.speed = Math.max(desiredSpeed, v.speed - v.brakeDecel * dt); v.isBraking = true; }

      const turnDelta = angleDiff(v.heading, Math.atan2(dx, dz));
      v.heading += Math.max(-4.5 * dt, Math.min(4.5 * dt, turnDelta * 6 * dt));
      v.root.position.x += Math.sin(v.heading) * v.speed * dt;
      v.root.position.z += Math.cos(v.heading) * v.speed * dt;
      v.root.rotation.y = v.heading;

      const accelRate = (v.speed - prevSpeed) / Math.max(0.001, dt);
      v.chassis.rotation.x = THREE.MathUtils.lerp(v.chassis.rotation.x, Math.max(-0.07, Math.min(0.07, -accelRate * 0.003)), 8 * dt);
      v.chassis.rotation.z = THREE.MathUtils.lerp(v.chassis.rotation.z, Math.max(-0.09, Math.min(0.09, turnDelta * 0.14)), 8 * dt);
      v.wheels.forEach((w) => { w.rotation.x += v.speed * dt * 1.9; });
      v.brakeLights.forEach((bl) => { bl.material = v.isBraking ? MAT.brakeLight : MAT.taillight; });

      if (v.sirenRed && v.sirenBlue) {
        const redOn = Math.floor(elapsed * 5) % 2 === 0;
        v.sirenRed.visible = redOn; v.sirenBlue.visible = !redOn;
      }

      if (distToEnd < 2.8) {
        if (v.route && v.route.length > 0) { v.fromId = v.toId; v.toId = v.route.shift(); }
        else if (v.isConvoy) { scene.remove(v.root); vehicles.splice(i, 1); continue; }
        else {
          const cur = NODES[v.toId];
          const choices = cur.neighbors.filter((id) => id !== v.fromId);
          v.fromId = v.toId;
          v.toId = choices.length ? choices[Math.floor(Math.random() * choices.length)] : cur.neighbors[0];
        }
      }
    }
  }

  function updatePedestrians(dt, elapsed) {
    [...pedestrians, ...gangPatrols].forEach((p) => {
      p.progress += p.speed * p.dir * dt;
      const pos = getSidewalkPoint(p.cx, p.cz, p.progress);
      const stride = Math.sin(elapsed * 8.5 + p.phase);
      p.root.position.set(pos.x, 0.5 + Math.abs(stride) * 0.12, pos.z);
      p.root.rotation.y = p.dir > 0 ? pos.heading : pos.heading + Math.PI;
      p.leftLeg.rotation.x = stride * 0.55;
      p.rightLeg.rotation.x = -stride * 0.55;
    });
  }

  function updateParticlesAndEnv(dt, elapsed) {
    if (tugboatGroup) {
      tugboatGroup.position.y = 0.6 + Math.sin(elapsed * 2.1) * 0.16;
      tugboatGroup.rotation.z = Math.sin(elapsed * 1.7) * 0.035;
    }

    if (Math.random() < dt * 4.2 && smokeSources.length > 0) {
      const src = smokeSources[Math.floor(Math.random() * smokeSources.length)];
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.85 + Math.random() * 0.55, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xb0a99e, transparent: true, opacity: 0.38 })
      );
      puff.position.set(src.x, src.y, src.z);
      scene.add(puff);
      smokeParticles.push({ mesh: puff, life: 0, maxLife: 3.8, vx: 1.4 + Math.random(), vy: 2.3 + Math.random() });
    }

    for (let i = smokeParticles.length - 1; i >= 0; i--) {
      const sp = smokeParticles[i]; sp.life += dt;
      sp.mesh.position.x += sp.vx * dt; sp.mesh.position.y += sp.vy * dt;
      const s = 1 + sp.life * 0.6; sp.mesh.scale.set(s, s, s);
      sp.mesh.material.opacity = Math.max(0, 0.38 * (1 - sp.life / sp.maxLife));
      if (sp.life >= sp.maxLife) { scene.remove(sp.mesh); sp.mesh.geometry.dispose(); sp.mesh.material.dispose(); smokeParticles.splice(i, 1); }
    }

    for (let i = combatParticles.length - 1; i >= 0; i--) {
      const cp = combatParticles[i]; cp.life += dt;
      cp.mesh.position.x += cp.vx * dt; cp.mesh.position.y += cp.vy * dt; cp.mesh.position.z += cp.vz * dt;
      if (cp.life >= cp.maxLife) { scene.remove(cp.mesh); combatParticles.splice(i, 1); }
    }
  }

  function updateCamera(dt) {
    if (camState.keys['KeyQ']) camState.theta -= 1.1 * dt;
    if (camState.keys['KeyE']) camState.theta += 1.1 * dt;
    let sx = 0, sy = 0;
    if (camState.shake > 0) {
      sx = (Math.random() - 0.5) * camState.shake; sy = (Math.random() - 0.5) * camState.shake;
      camState.shake = Math.max(0, camState.shake - dt * 10);
    }
    camera.position.set(
      camState.target.x + camState.radius * Math.sin(camState.phi) * Math.sin(camState.theta) + sx,
      camState.target.y + camState.radius * Math.cos(camState.phi) + sy,
      camState.target.z + camState.radius * Math.sin(camState.phi) * Math.cos(camState.theta)
    );
    camera.lookAt(camState.target);
  }

  function projectToScreen(worldPos) {
    const v = worldPos.clone().project(camera);
    return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight, visible: v.z < 1 };
  }

  function updateProjectedLabels() {
    Object.entries(districtMarkers).forEach(([id, el]) => {
      const d = DISTRICT_3D[id];
      if (!d || !el) return;
      const p = projectToScreen(new THREE.Vector3(d.cx, d.labelY, d.cz));
      el.style.left = `${p.x.toFixed(1)}px`; el.style.top = `${p.y.toFixed(1)}px`;
      el.style.display = p.visible ? 'block' : 'none';
    });
  }

  function animateLoop() {
    requestAnimationFrame(animateLoop);
    const dt = Math.min(0.05, clock.getDelta());
    const elapsed = clock.elapsedTime;
    updateCamera(dt);
    updateVehiclesPhysics(dt, elapsed);
    updatePedestrians(dt, elapsed);
    updateParticlesAndEnv(dt, elapsed);
    renderer.render(scene, camera);
    updateProjectedLabels();
  }

  // =========================================================
  // PUBLIC API
  // =========================================================
  function init(onDistrictClick) {
    onDistrictClickCb = onDistrictClick;
    const canvas = document.getElementById('city3dCanvas');
    if (!canvas) return;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x332e2b);
    scene.fog = new THREE.FogExp2(0x332e2b, 0.0018);

    camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 1, 900);
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Warm Golden-Hour Cinematic 1928 Lighting (rich shadows, zero plastic glare)
    const hemi = new THREE.HemisphereLight(0xd9ccb8, 0x383236, 0.8);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffd28f, 1.1);
    sun.position.set(105, 115, 58);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.left = -180;
    sun.shadow.camera.right = 180;
    sun.shadow.camera.top = 160;
    sun.shadow.camera.bottom = -160;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    initMaterials();
    buildRoadNetworkAndSkyline();
    buildDistricts3D();
    spawnAmbientTraffic();
    spawnSidewalkCitizens();

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) camState.draggingLeft = true;
      if (e.button === 2) camState.draggingRight = true;
      camState.lastX = e.clientX; camState.lastY = e.clientY;
    });
    window.addEventListener('mouseup', () => { camState.draggingLeft = false; camState.draggingRight = false; });
    window.addEventListener('mousemove', (e) => {
      if (!camState.draggingLeft && !camState.draggingRight) return;
      const dx = e.clientX - camState.lastX, dy = e.clientY - camState.lastY;
      camState.lastX = e.clientX; camState.lastY = e.clientY;
      if (camState.draggingRight) {
        camState.theta -= dx * 0.006;
        camState.phi = Math.max(0.4, Math.min(1.15, camState.phi - dy * 0.005));
      } else if (camState.draggingLeft) {
        const panSpeed = camState.radius * 0.0012;
        const sinT = Math.sin(camState.theta), cosT = Math.cos(camState.theta);
        camState.target.x = Math.max(-95, Math.min(95, camState.target.x - (dx * cosT + dy * sinT) * panSpeed));
        camState.target.z = Math.max(-72, Math.min(72, camState.target.z - (-dx * sinT + dy * cosT) * panSpeed));
      }
    });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      camState.radius = Math.max(70, Math.min(285, camState.radius + e.deltaY * 0.12));
    }, { passive: false });

    window.addEventListener('keydown', (e) => { camState.keys[e.code] = true; });
    window.addEventListener('keyup', (e) => { camState.keys[e.code] = false; });
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    animateLoop();
  }

  function syncLabels(gameState, activePlayer, districts, getDonArch, areAlliesFn, hasFreeTaxiFn, locked) {
    const container = document.getElementById('mapLabelsLayer');
    if (!container) return;
    container.innerHTML = '';
    districtMarkers = {};

    const currentDist = districts.find((d) => d.id === activePlayer.districtId);
    const inspectedId = gameState.inspectedDistrictId || activePlayer.districtId;

    districts.forEach((d) => {
      const isHere = d.id === activePlayer.districtId;
      const isInspected = d.id === inspectedId && !isHere;
      const isNeighbor = currentDist.neighbors.includes(d.id);
      const isPatrolled = gameState.patrolDistricts.includes(d.id);
      const hasMyAmbush = gameState.ambushes.some((a) => a.ownerId === activePlayer.id && a.districtId === d.id);
      const storeOwner = gameState.drugstoreOwners[d.id] !== undefined ? gameState.players[gameState.drugstoreOwners[d.id]] : null;
      const turfOwner = gameState.districtControl[d.id] !== undefined ? gameState.players[gameState.districtControl[d.id]] : null;

      const el = document.createElement('div');
      el.className = `plaque-3d ${isHere ? 'is-here' : ''} ${isInspected ? 'is-inspected' : ''} ${isPatrolled ? 'is-patrolled' : ''}`;
      const isEn = window.I18N && window.I18N.lang === 'en';
      const dispName = isEn ? d.en : d.name;
      const dispPerk = isEn ? (d.perkEn || d.perk) : d.perk;
      el.title = `${dispName} — ${dispPerk}`;

      const needsTaxi = !isHere && !isNeighbor && !hasFreeTaxiFn(activePlayer);
      const fac = gameState.districtFacilities?.[d.id];
      const facIcon = fac ? (fac.type === 'distillery' ? '🥃' : fac.type === 'fortress' ? '🏰' : '🎷') : '';
      const isFbi = gameState.fbiDistrictId === d.id;
      const isContractTarget = gameState.activeContract && gameState.activeContract.targetDistrictId === d.id;
      const badgesHtml = [
        isFbi ? `<span class="p-badge" style="background:#8a1218;border-color:#f2d26b" title="Đặc vụ FBI Eliot Ness (+2 Heat & chặn rửa tiền)">🕵️‍♂️</span>` : '',
        isContractTarget ? `<span class="p-badge" style="background:#b8860b" title="Mục tiêu Hợp Đồng Mật">📩</span>` : '',
        turfOwner ? `<span class="p-badge" style="background:${turfOwner.color}" title="Kiểm soát: ${turfOwner.name}">🏴</span>` : '',
        facIcon ? `<span class="p-badge" style="background:#3a2818" title="Cơ sở địa bàn">${facIcon}</span>` : '',
        storeOwner ? `<span class="p-badge" style="background:${storeOwner.color}" title="Hiệu thuốc: ${storeOwner.name}">✚</span>` : '',
        isPatrolled ? `<span class="p-badge" style="background:#182236" title="Tuần tra gắt (+1 Heat)">🚓</span>` : '',
        hasMyAmbush ? `<span class="p-badge" style="background:#7a1418" title="Ổ phục kích của bạn">🎯</span>` : '',
      ].join('');

      const playersHere = gameState.players.filter((pl) => pl.districtId === d.id);
      const medsHtml = playersHere.length
        ? `<div class="plaque-medallions">${playersHere.map((pl) => {
            const don = getDonArch(pl.donId);
            const borderCol = pl.id === activePlayer.id ? '#f2d26b' : areAlliesFn(activePlayer.id, pl.id) ? '#8ad6ad' : pl.color;
            return `<div class="plaque-med ${pl.id === activePlayer.id ? 'active-med' : ''}" style="border-color:${borderCol}" title="${pl.name}"><img src="${don.img}" alt="${pl.name}" /></div>`;
          }).join('')}</div>`
        : '';

      el.innerHTML = `
        <div class="plaque-pin"></div>
        <div class="plaque-badges">${badgesHtml}</div>
        <div class="plaque-title">${dispName}</div>
        <div class="plaque-prices">${isEn ? 'Bourbon' : 'Rượu'} $${gameState.prices[d.id]?.bourbon ?? 0} · ${isEn ? 'Snow' : 'Tuyết'} $${gameState.prices[d.id]?.alkaloid ?? 0}${needsTaxi ? ' · 🚕' : ''}</div>
        ${medsHtml}
      `;

      if (!locked && onDistrictClickCb) {
        el.addEventListener('click', (e) => { e.stopPropagation(); onDistrictClickCb(d.id); });
      }
      container.appendChild(el);
      districtMarkers[d.id] = el;
    });
    updateProjectedLabels();
  }

  function syncDynamicWorld(gameState) {
    gangPatrols.forEach((g) => scene.remove(g.root));
    gangPatrols.length = 0;

    for (let i = vehicles.length - 1; i >= 0; i--) {
      if (vehicles[i].isPolicePatrol) { scene.remove(vehicles[i].root); vehicles.splice(i, 1); }
    }

    Object.entries(DISTRICT_3D).forEach(([dId, b]) => {
      const ownerId = gameState.districtControl[dId] ?? gameState.drugstoreOwners[dId];
      if (ownerId !== undefined) {
        const owner = gameState.players[ownerId];
        for (let i = 0; i < 2; i++) {
          const man = createPersonMesh(owner.color, true);
          scene.add(man.root);
          gangPatrols.push({ ...man, cx: b.cx, cz: b.cz, progress: i * 2 + Math.random(), dir: i % 2 === 0 ? 1 : -1, speed: 0.12, phase: Math.random() * 6 });
        }
      }

      if (gameState.patrolDistricts.includes(dId) || gameState.fbiDistrictId === dId) {
        const start = NODES[b.roadNode], next = NODES[start.neighbors[0]];
        const isFbi = gameState.fbiDistrictId === dId;
        const cop = createCarMesh(isFbi ? 0x111111 : 0x1f2e47, 'police');
        const pos = getLaneTarget(start, next, 0.2);
        cop.root.position.set(pos.x, 0.04, pos.z); cop.root.rotation.y = pos.heading;
        scene.add(cop.root);
        vehicles.push({ ...cop, fromId: start.id, toId: next.id, speed: 10, maxSpeed: isFbi ? 19 : 15, accel: 14, brakeDecel: 28, heading: pos.heading, isBraking: false, route: null, isConvoy: false, isPolicePatrol: true });
      }
    });
  }

  function syncOverlay(gameState, districts) {
    const mode = gameState.mapOverlay || 'standard';
    // Precompute best bourbon/alkaloid trade districts for Trade Overlay
    let minBourbon = Infinity, maxBourbon = -Infinity;
    districts.forEach((d) => {
      const p = gameState.prices[d.id]?.bourbon ?? 50;
      if (p < minBourbon) minBourbon = p;
      if (p > maxBourbon) maxBourbon = p;
    });

    Object.entries(overlayMeshes).forEach(([dId, obj]) => {
      if (mode === 'standard') {
        obj.group.visible = false;
      } else if (mode === 'turf') {
        const ownerId = gameState.districtControl[dId];
        if (ownerId !== undefined) {
          obj.mat.color.set(gameState.players[ownerId].color);
          obj.group.visible = true;
        } else {
          obj.group.visible = false;
        }
      } else if (mode === 'trade') {
        const p = gameState.prices[dId]?.bourbon ?? 50;
        if (p <= minBourbon * 1.08) {
          obj.mat.color.set(0x38d39f); // Emerald = Cheap Buy!
          obj.group.visible = true;
        } else if (p >= maxBourbon * 0.92) {
          obj.mat.color.set(0xf2d26b); // Gold = High Sell!
          obj.group.visible = true;
        } else {
          obj.group.visible = false;
        }
      } else if (mode === 'threat') {
        if (gameState.fbiDistrictId === dId) {
          obj.mat.color.set(0xff2b2b); // Crimson = FBI Untouchables!
          obj.group.visible = true;
        } else if (gameState.patrolDistricts.includes(dId)) {
          obj.mat.color.set(0x3b82f6); // Police Blue
          obj.group.visible = true;
        } else if (gameState.ambushes.some((a) => a.districtId === dId)) {
          obj.mat.color.set(0xf59e0b); // Amber = Ambush
          obj.group.visible = true;
        } else {
          obj.group.visible = false;
        }
      }
    });
  }

  function spawnCargoConvoy(fromId, toId, player, goodsList) {
    const startNodeId = DISTRICT_3D[fromId]?.roadNode ?? 0;
    const endNodeId = DISTRICT_3D[toId]?.roadNode ?? 5;
    const path = shortestRoadPath(startNodeId, endNodeId);
    if (path.length < 2) return;

    const crateColors = [];
    goodsList.forEach((g) => {
      for (let i = 0; i < Math.min(2, player.inventory[g.id] || 0); i++) crateColors.push(g.color);
    });

    const isTruck = crateColors.length > 0;
    const truck = createCarMesh(player.color, isTruck ? 'truck' : 'sedan', crateColors);
    const pos = getLaneTarget(NODES[path[0]], NODES[path[1]], 0.05);
    truck.root.position.set(pos.x, 0.04, pos.z); truck.root.rotation.y = pos.heading;
    scene.add(truck.root);
    vehicles.push({ ...truck, fromId: path[0], toId: path[1], route: path.slice(2), speed: 6, maxSpeed: isTruck ? 18 : 22, accel: 16, brakeDecel: 30, heading: pos.heading, isBraking: false, isConvoy: true });

    if (isTruck && (player.lieutenants.length > 0 || player.soldiers >= 15)) {
      setTimeout(() => {
        const escort = createCarMesh(player.color, 'sedan');
        escort.root.position.set(pos.x, 0.04, pos.z); escort.root.rotation.y = pos.heading;
        scene.add(escort.root);
        vehicles.push({ ...escort, fromId: path[0], toId: path[1], route: path.slice(2), speed: 5, maxSpeed: 18, accel: 16, brakeDecel: 30, heading: pos.heading, isBraking: false, isConvoy: true });
      }, 380);
    }
  }

  function triggerCombat(districtId, atkColor, defColor) {
    const b = DISTRICT_3D[districtId];
    if (!b) return;
    camState.shake = 2.4;

    const fighters = [];
    for (let i = 0; i < 4; i++) {
      const a = createPersonMesh(atkColor, true);
      a.root.position.set(b.cx - 8 - i * 1.8, 0.5, b.cz + 16.5); a.root.rotation.y = Math.PI / 2;
      scene.add(a.root); fighters.push(a.root);
      const d = createPersonMesh(defColor, true);
      d.root.position.set(b.cx + 8 + i * 1.8, 0.5, b.cz + 16.5); d.root.rotation.y = -Math.PI / 2;
      scene.add(d.root); fighters.push(d.root);
    }

    for (let v = 0; v < 10; v++) {
      setTimeout(() => {
        const fromLeft = v % 2 === 0;
        const bullet = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 0.25), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
        bullet.position.set(b.cx + (fromLeft ? -7 : 7), 1.8 + Math.random() * 0.5, b.cz + 16.5);
        scene.add(bullet);
        combatParticles.push({ mesh: bullet, vx: fromLeft ? 48 : -48, vy: 0, vz: 0, life: 0, maxLife: 0.3 });

        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.85, 6, 6), new THREE.MeshBasicMaterial({ color: 0xd4cdc2, transparent: true, opacity: 0.65 }));
        puff.position.set(b.cx + (fromLeft ? -7 : 7), 1.9, b.cz + 16.5);
        scene.add(puff);
        smokeParticles.push({ mesh: puff, life: 0, maxLife: 1.4, vx: (Math.random() - 0.5) * 2, vy: 2.8 });
      }, v * 160);
    }

    setTimeout(() => { fighters.forEach((f) => scene.remove(f)); }, 1850);
  }

  function spawnFx(districtId, text, color = '#e9c46a') {
    const b = DISTRICT_3D[districtId];
    const layer = document.getElementById('mapFxHtmlLayer');
    if (!b || !layer) return;
    const p = projectToScreen(new THREE.Vector3(b.cx, b.labelY + 5, b.cz));
    const toast = document.createElement('div');
    toast.className = 'fx-toast-3d';
    toast.style.left = `${p.x.toFixed(1)}px`;
    toast.style.top = `${p.y.toFixed(1)}px`;
    toast.style.color = color;
    toast.style.borderColor = color;
    toast.textContent = text;
    layer.appendChild(toast);
    setTimeout(() => toast.remove(), 2700);
  }

  window.City3D = { init, syncLabels, syncDynamicWorld, syncOverlay, spawnCargoConvoy, triggerCombat, spawnFx };
})();
