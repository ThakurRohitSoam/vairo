import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ProductItem } from '../../types';

THREE.Cache.enabled = true;

export type GarmentMaterialType = 'cotton' | 'fleece' | 'canvas' | 'polyester' | 'ceramic';
export type PrintTechniqueType = 'dtg' | 'puff' | 'embroidery' | 'foil';
export type ProductModelKind = 'tee' | 'hoodie' | 'tote' | 'mug';

export interface ProductModelManifestEntry {
  productId: string;
  label: string;
  kind: ProductModelKind;
  glbPath: string;
  defaultMaterial: GarmentMaterialType;
  printAreaLabel: string;
  notes: string;
}

/**
 * Manifest of expected GLB model files.
 * Drop matching .glb files into frontend/public/models/ to automatically
 * override the built-in procedural 3D studio models.
 */
export const PRODUCT_MODEL_MANIFEST: ProductModelManifestEntry[] = [
  {
    productId: 'prod-tee-01',
    label: 'Heavyweight Boxy Tee',
    kind: 'tee',
    glbPath: '/models/tshirt.glb',
    defaultMaterial: 'cotton',
    printAreaLabel: '12" × 16" Front & Back',
    notes: 'Include named meshes "print_front" and "print_back" for custom artwork mapping.',
  },
  {
    productId: 'prod-hoodie-01',
    label: 'Essential Fleece Hoodie',
    kind: 'hoodie',
    glbPath: '/models/hoodie.glb',
    defaultMaterial: 'fleece',
    printAreaLabel: '12" × 14" Chest & Back',
    notes: 'Include named meshes "print_front" and "print_back" above kangaroo pocket.',
  },
  {
    productId: 'prod-tote-01',
    label: 'Organic Canvas Tote',
    kind: 'tote',
    glbPath: '/models/tote.glb',
    defaultMaterial: 'canvas',
    printAreaLabel: '11" × 13" Front & Back',
    notes: 'Include named meshes "print_front" and "print_back" centered on bag panels.',
  },
  {
    productId: 'prod-mug-01',
    label: 'Ceramic Studio Mug',
    kind: 'mug',
    glbPath: '/models/mug.glb',
    defaultMaterial: 'ceramic',
    printAreaLabel: 'Wrap Cylinder Decal',
    notes: 'Include named mesh "print_wrap" / "print_front" on outer cylinder wall.',
  },
];

export function resolveModelManifest(product?: ProductItem | null): ProductModelManifestEntry {
  if (!product) return PRODUCT_MODEL_MANIFEST[0];

  const byId = PRODUCT_MODEL_MANIFEST.find((m) => m.productId === product.id);
  if (byId) return byId;

  const haystack = `${product.name} ${product.category} ${product.fabricType || ''}`.toLowerCase();
  if (haystack.includes('hoodie') || haystack.includes('sweat') || haystack.includes('fleece')) {
    return PRODUCT_MODEL_MANIFEST[1];
  }
  if (haystack.includes('tote') || haystack.includes('bag')) {
    return PRODUCT_MODEL_MANIFEST[2];
  }
  if (haystack.includes('mug') || haystack.includes('cup') || haystack.includes('ceramic') || product.category === 'Drinkware') {
    return PRODUCT_MODEL_MANIFEST[3];
  }
  return PRODUCT_MODEL_MANIFEST[0];
}

export interface MaterialProps {
  roughness: number;
  metalness: number;
  bumpScale: number;
  sheen: number;
  sheenRoughness: number;
  clearcoat: number;
  repeat: number;
}

export const MATERIAL_PRESETS: Record<GarmentMaterialType, MaterialProps> = {
  cotton: {
    roughness: 0.9,
    metalness: 0.0,
    bumpScale: 0.016,
    sheen: 0.42,
    sheenRoughness: 0.85,
    clearcoat: 0.0,
    repeat: 10,
  },
  fleece: {
    roughness: 0.96,
    metalness: 0.0,
    bumpScale: 0.028,
    sheen: 0.65,
    sheenRoughness: 0.9,
    clearcoat: 0.0,
    repeat: 8,
  },
  canvas: {
    roughness: 0.93,
    metalness: 0.0,
    bumpScale: 0.032,
    sheen: 0.25,
    sheenRoughness: 0.9,
    clearcoat: 0.0,
    repeat: 7,
  },
  polyester: {
    roughness: 0.68,
    metalness: 0.05,
    bumpScale: 0.01,
    sheen: 0.5,
    sheenRoughness: 0.55,
    clearcoat: 0.06,
    repeat: 14,
  },
  ceramic: {
    roughness: 0.16,
    metalness: 0.04,
    bumpScale: 0.002,
    sheen: 0.0,
    sheenRoughness: 0.5,
    clearcoat: 0.72,
    repeat: 4,
  },
};

export interface ProceduralSurfaceMaps {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Generates seamless tileable bump + roughness maps per material type.
 * Always kept in linear color space (never SRGB).
 */
export function createSurfaceMaps(
  materialType: GarmentMaterialType,
  maxAnisotropy: number
): ProceduralSurfaceMaps {
  const size = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#dadada';
  rCtx.fillRect(0, 0, size, size);

  if (materialType === 'ceramic') {
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const n = 122 + Math.floor(Math.random() * 12);
        bCtx.fillStyle = `rgb(${n},${n},${n})`;
        bCtx.fillRect(x, y, 2, 2);
        const r = 42 + Math.floor(Math.random() * 18);
        rCtx.fillStyle = `rgb(${r},${r},${r})`;
        rCtx.fillRect(x, y, 2, 2);
      }
    }
  } else if (materialType === 'canvas') {
    // Heavy basket weave
    const step = 8;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const warp = ((x / step) + (y / step)) % 2 === 0;
        const shade = warp ? 158 : 102;
        bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
        bCtx.fillRect(x + 1, y + 1, step - 2, step - 2);
        const rough = warp ? 236 : 210;
        rCtx.fillStyle = `rgb(${rough},${rough},${rough})`;
        rCtx.fillRect(x, y, step, step);
      }
    }
  } else if (materialType === 'fleece') {
    // Soft plush looped fleece grain
    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const rad = 1.1 + Math.random() * 2.2;
      const v = 90 + Math.floor(Math.random() * 88);
      bCtx.fillStyle = `rgba(${v},${v},${v},0.45)`;
      bCtx.beginPath();
      bCtx.arc(x, y, rad, 0, Math.PI * 2);
      bCtx.fill();
      const r = 222 + Math.floor(Math.random() * 28);
      rCtx.fillStyle = `rgba(${r},${r},${r},0.55)`;
      rCtx.fillRect(x, y, 2, 2);
    }
  } else {
    // Jersey knit / interlock diagonal rib (cotton / polyester)
    const step = materialType === 'polyester' ? 4 : 6;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const offset = ((x / step) % 2) * (step / 2);
        const v = 108 + Math.floor(Math.random() * 34);
        bCtx.fillStyle = `rgb(${v + 24},${v + 24},${v + 24})`;
        bCtx.fillRect(x, (y + offset) % size, step - 1, Math.max(2, step - 2));
        const r = materialType === 'polyester' ? 168 + Math.floor(Math.random() * 22) : 218 + Math.floor(Math.random() * 24);
        rCtx.fillStyle = `rgb(${r},${r},${r})`;
        rCtx.fillRect(x, y, step, step);
      }
    }
  }

  const repeat = MATERIAL_PRESETS[materialType].repeat;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeat, repeat);
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat, repeat);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  return { bumpMap, roughnessMap };
}

export interface LoadedProductModel {
  group: THREE.Group;
  frontPrintMesh: THREE.Mesh | null;
  backPrintMesh: THREE.Mesh | null;
  baseMaterials: THREE.MeshPhysicalMaterial[];
  source: 'glb' | 'procedural';
  modelPath: string;
  dispose: () => void;
}

function makeFabricMaterial(colorHex: string, matType: GarmentMaterialType): THREE.MeshPhysicalMaterial {
  const p = MATERIAL_PRESETS[matType];
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    roughness: p.roughness,
    metalness: p.metalness,
    sheen: p.sheen,
    sheenColor: new THREE.Color('#ffffff'),
    sheenRoughness: p.sheenRoughness,
    clearcoat: p.clearcoat,
    clearcoatRoughness: matType === 'ceramic' ? 0.14 : 0.45,
    bumpScale: p.bumpScale,
  });
}

function makePrintMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.98,
    alphaTest: 0.02,
    roughness: 0.62,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.FrontSide,
    depthWrite: false,
  });
}

function buildCurvedDecalGeometry(
  width: number,
  height: number,
  curveRadius: number,
  segX = 24,
  segY = 20
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const theta = x / curveRadius;
    const zOffset = curveRadius * (Math.cos(theta) - 1);
    const subtleChestDrop = -Math.pow(y / (height * 0.5), 2) * 0.012;
    pos.setZ(i, zOffset + subtleChestDrop);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildBoxyTorsoGeometry(
  widthTop: number,
  widthBottom: number,
  height: number,
  depth: number,
  cornerRadius: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hw = widthTop / 2;
  const hh = height / 2;
  const r = Math.min(cornerRadius, hw * 0.4, hh * 0.25);

  shape.moveTo(-widthBottom / 2 + r, -hh);
  shape.lineTo(widthBottom / 2 - r, -hh);
  shape.quadraticCurveTo(widthBottom / 2, -hh, widthBottom / 2, -hh + r);
  shape.lineTo(hw, hh - r * 1.4);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r * 1.4);
  shape.lineTo(-widthBottom / 2, -hh + r);
  shape.quadraticCurveTo(-widthBottom / 2, -hh, -widthBottom / 2 + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 6,
    curveSegments: 14,
  });
  geo.center();

  // Gently round chest & back depth so studio light rolls organically across fabric
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = x / (widthTop * 0.55);
    const ny = y / (height * 0.55);
    const bulge = Math.max(0, 1 - nx * nx * 0.52) * Math.max(0.2, 1 - ny * ny * 0.22);
    const factor = 1 + bulge * 0.34;
    pos.setZ(i, z * factor);
  }
  geo.computeVertexNormals();
  return geo;
}

function groundGroup(group: THREE.Group): void {
  const box = new THREE.Box3().setFromObject(group);
  if (!box.isEmpty()) {
    group.position.y -= box.min.y;
  }
}

function enableShadows(group: THREE.Group): void {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function buildTeeGroup(colorHex: string, matType: GarmentMaterialType) {
  const group = new THREE.Group();
  const bodyMat = makeFabricMaterial(colorHex, matType);
  const ribMat = makeFabricMaterial(colorHex, matType);
  ribMat.roughness = Math.min(1, ribMat.roughness + 0.05);
  const baseMaterials = [bodyMat, ribMat];

  // Torso
  const torso = new THREE.Mesh(buildBoxyTorsoGeometry(1.16, 1.12, 1.56, 0.3, 0.14), bodyMat);
  torso.position.y = 0.88;
  group.add(torso);

  // Sculpted collar rib ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.036, 14, 36), ribMat);
  collar.rotation.x = Math.PI / 2 - 0.14;
  collar.scale.set(1.06, 0.82, 1.1);
  collar.position.set(0, 1.66, 0.01);
  group.add(collar);

  // Inner neck shadow cavity
  const neckWellMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex).multiplyScalar(0.35),
    roughness: 0.96,
  });
  const neckWell = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.08, 28), neckWellMat);
  neckWell.scale.set(1.05, 1, 0.78);
  neckWell.position.set(0, 1.62, 0);
  group.add(neckWell);

  // Left & Right dropped sleeves + cuffs
  [-1, 1].forEach((side) => {
    const sleeveGeo = new THREE.CylinderGeometry(0.185, 0.22, 0.56, 24, 6);
    const sleeve = new THREE.Mesh(sleeveGeo, bodyMat);
    sleeve.scale.set(1, 1, 0.86);
    sleeve.position.set(side * 0.72, 1.38, 0.0);
    sleeve.rotation.z = side * 0.68;
    group.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.018, 10, 24), ribMat);
    cuff.scale.set(1, 0.86, 1);
    cuff.rotation.x = Math.PI / 2;
    cuff.rotation.y = side * -0.68;
    cuff.position.set(side * 0.89, 1.17, 0);
    group.add(cuff);
  });

  // Bottom hem welt
  const hem = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.055, 0.42), ribMat);
  hem.position.set(0, 0.12, 0);
  group.add(hem);

  // Woven inside neck label detail
  const tagMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.006), tagMat);
  tag.position.set(0, 1.59, -0.115);
  group.add(tag);

  // Front & back curved print surfaces
  const frontPrintGeo = buildCurvedDecalGeometry(0.76, 0.94, 1.25);
  const frontPrintMesh = new THREE.Mesh(frontPrintGeo, makePrintMaterial());
  frontPrintMesh.name = 'print_front';
  frontPrintMesh.position.set(0, 1.0, 0.305);
  frontPrintMesh.castShadow = false;
  frontPrintMesh.receiveShadow = false;
  group.add(frontPrintMesh);

  const backPrintGeo = buildCurvedDecalGeometry(0.76, 0.94, 1.25);
  const backPrintMesh = new THREE.Mesh(backPrintGeo, makePrintMaterial());
  backPrintMesh.name = 'print_back';
  backPrintMesh.position.set(0, 1.02, -0.305);
  backPrintMesh.rotation.y = Math.PI;
  backPrintMesh.castShadow = false;
  backPrintMesh.receiveShadow = false;
  group.add(backPrintMesh);

  enableShadows(group);
  groundGroup(group);
  return { group, frontPrintMesh, backPrintMesh, baseMaterials };
}

function buildHoodieGroup(colorHex: string, matType: GarmentMaterialType) {
  const group = new THREE.Group();
  const bodyMat = makeFabricMaterial(colorHex, matType);
  const ribMat = makeFabricMaterial(colorHex, matType);
  ribMat.roughness = Math.min(1, ribMat.roughness + 0.04);
  const cordMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.92 });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.85,
    roughness: 0.25,
  });
  const baseMaterials = [bodyMat, ribMat];

  // Heavy boxy torso
  const torso = new THREE.Mesh(buildBoxyTorsoGeometry(1.24, 1.16, 1.56, 0.38, 0.16), bodyMat);
  torso.position.y = 0.92;
  group.add(torso);

  // Ribbed waist hem
  const waistRib = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 0.48), ribMat);
  waistRib.position.set(0, 0.14, 0);
  group.add(waistRib);

  // Hood shell (arched dome behind neck)
  const hoodGeo = new THREE.SphereGeometry(0.37, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const hood = new THREE.Mesh(hoodGeo, bodyMat);
  hood.scale.set(1.06, 1.12, 1.18);
  hood.position.set(0, 1.66, -0.09);
  hood.rotation.x = -0.35;
  group.add(hood);

  // Collar overlap rim
  const neckRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 14, 32), ribMat);
  neckRim.rotation.x = Math.PI / 2 - 0.18;
  neckRim.scale.set(1.08, 0.88, 1);
  neckRim.position.set(0, 1.68, 0.04);
  group.add(neckRim);

  // Drawstrings with metal aglets
  [-0.085, 0.085].forEach((xPos) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 10), cordMat);
    cord.position.set(xPos, 1.46, 0.32);
    cord.rotation.x = -0.06;
    group.add(cord);

    const aglet = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.045, 12), metalMat);
    aglet.position.set(xPos, 1.27, 0.33);
    group.add(aglet);
  });

  // Kangaroo pocket
  const pocketShape = new THREE.Shape();
  pocketShape.moveTo(-0.34, -0.18);
  pocketShape.lineTo(0.34, -0.18);
  pocketShape.lineTo(0.34, 0.03);
  pocketShape.lineTo(0.2, 0.17);
  pocketShape.lineTo(-0.2, 0.17);
  pocketShape.lineTo(-0.34, 0.03);
  pocketShape.closePath();
  const pocketGeo = new THREE.ExtrudeGeometry(pocketShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.015,
    bevelSegments: 3,
  });
  pocketGeo.center();
  const pocket = new THREE.Mesh(pocketGeo, bodyMat);
  pocket.position.set(0, 0.45, 0.345);
  group.add(pocket);

  // Long sleeves + ribbed cuffs
  [-1, 1].forEach((side) => {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 1.12, 24), bodyMat);
    sleeve.scale.set(1, 1, 0.9);
    sleeve.position.set(side * 0.78, 1.05, 0.02);
    sleeve.rotation.z = side * 0.25;
    group.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.115, 0.12, 20), ribMat);
    cuff.position.set(side * 0.92, 0.5, 0.02);
    cuff.rotation.z = side * 0.25;
    group.add(cuff);
  });

  // Chest & Back print decals
  const frontPrintMesh = new THREE.Mesh(
    buildCurvedDecalGeometry(0.68, 0.68, 1.35),
    makePrintMaterial()
  );
  frontPrintMesh.name = 'print_front';
  frontPrintMesh.position.set(0, 1.08, 0.37);
  frontPrintMesh.castShadow = false;
  frontPrintMesh.receiveShadow = false;
  group.add(frontPrintMesh);

  const backPrintMesh = new THREE.Mesh(
    buildCurvedDecalGeometry(0.76, 0.92, 1.35),
    makePrintMaterial()
  );
  backPrintMesh.name = 'print_back';
  backPrintMesh.position.set(0, 1.04, -0.37);
  backPrintMesh.rotation.y = Math.PI;
  backPrintMesh.castShadow = false;
  backPrintMesh.receiveShadow = false;
  group.add(backPrintMesh);

  enableShadows(group);
  groundGroup(group);
  return { group, frontPrintMesh, backPrintMesh, baseMaterials };
}

function buildToteGroup(colorHex: string, matType: GarmentMaterialType) {
  const group = new THREE.Group();
  const bodyMat = makeFabricMaterial(colorHex, matType);
  const strapMat = makeFabricMaterial(colorHex, matType);
  strapMat.roughness = Math.min(1, strapMat.roughness + 0.04);
  const baseMaterials = [bodyMat, strapMat];

  // Bag body with gusset thickness
  const bagGeo = buildBoxyTorsoGeometry(1.08, 0.98, 1.2, 0.22, 0.06);
  const bag = new THREE.Mesh(bagGeo, bodyMat);
  bag.position.y = 0.65;
  group.add(bag);

  // Top stitched hem rim
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.065, 0.28), strapMat);
  rim.position.set(0, 1.23, 0);
  group.add(rim);

  // Inner dark pocket cavity
  const interiorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex).multiplyScalar(0.28),
    roughness: 0.98,
  });
  const interior = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.04, 0.2), interiorMat);
  interior.position.set(0, 1.245, 0);
  group.add(interior);

  // Front & back curved woven cotton handles
  [-0.125, 0.125].forEach((zOff) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 1.21, zOff),
      new THREE.Vector3(-0.22, 1.62, zOff * 1.05),
      new THREE.Vector3(0, 1.84, zOff * 1.05),
      new THREE.Vector3(0.22, 1.62, zOff * 1.05),
      new THREE.Vector3(0.24, 1.21, zOff),
    ]);
    const handleGeo = new THREE.TubeGeometry(curve, 32, 0.028, 10, false);
    const handle = new THREE.Mesh(handleGeo, strapMat);
    handle.scale.set(1, 1, 0.52);
    group.add(handle);
  });

  // Flat slightly offset print surfaces
  const frontPrintMesh = new THREE.Mesh(
    buildCurvedDecalGeometry(0.74, 0.86, 2.2),
    makePrintMaterial()
  );
  frontPrintMesh.name = 'print_front';
  frontPrintMesh.position.set(0, 0.66, 0.225);
  frontPrintMesh.castShadow = false;
  frontPrintMesh.receiveShadow = false;
  group.add(frontPrintMesh);

  const backPrintMesh = new THREE.Mesh(
    buildCurvedDecalGeometry(0.74, 0.86, 2.2),
    makePrintMaterial()
  );
  backPrintMesh.name = 'print_back';
  backPrintMesh.position.set(0, 0.66, -0.225);
  backPrintMesh.rotation.y = Math.PI;
  backPrintMesh.castShadow = false;
  backPrintMesh.receiveShadow = false;
  group.add(backPrintMesh);

  enableShadows(group);
  groundGroup(group);
  return { group, frontPrintMesh, backPrintMesh, baseMaterials };
}

function buildMugGroup(colorHex: string, matType: GarmentMaterialType) {
  const group = new THREE.Group();
  const outerMat = makeFabricMaterial(colorHex, matType === 'ceramic' ? 'ceramic' : matType);
  const innerMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.14,
    metalness: 0.0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
  });
  const baseMaterials = [outerMat];

  // Lathe profile for thick ceramic mug with rounded lip & recessed foot
  const points = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.42, 0.02),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.5, 0.0),
    new THREE.Vector2(0.54, 0.07),
    new THREE.Vector2(0.56, 0.16),
    new THREE.Vector2(0.56, 1.18),
    new THREE.Vector2(0.555, 1.24),
    new THREE.Vector2(0.525, 1.275),
    new THREE.Vector2(0.495, 1.24),
    new THREE.Vector2(0.485, 1.15),
    new THREE.Vector2(0.475, 0.12),
    new THREE.Vector2(0.0, 0.12),
  ];
  const bodyGeo = new THREE.LatheGeometry(points, 48);
  const body = new THREE.Mesh(bodyGeo, outerMat);
  group.add(body);

  // Subtle inner glaze lining
  const innerLining = new THREE.Mesh(new THREE.CylinderGeometry(0.482, 0.47, 1.08, 40, 1, true), innerMat);
  innerLining.position.y = 0.67;
  innerLining.material.side = THREE.BackSide;
  group.add(innerLining);

  // C-shaped handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.52, 1.02, 0),
    new THREE.Vector3(0.84, 0.99, 0),
    new THREE.Vector3(0.95, 0.68, 0),
    new THREE.Vector3(0.84, 0.34, 0),
    new THREE.Vector3(0.52, 0.28, 0),
  ]);
  const handleGeo = new THREE.TubeGeometry(handleCurve, 32, 0.072, 16, false);
  const handle = new THREE.Mesh(handleGeo, outerMat);
  handle.scale.set(1, 1, 0.85);
  group.add(handle);

  // Front cylindrical wrap decal (facing camera +Z)
  const frontArcGeo = new THREE.CylinderGeometry(0.564, 0.564, 0.86, 40, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
  const frontPrintMesh = new THREE.Mesh(frontArcGeo, makePrintMaterial());
  frontPrintMesh.name = 'print_front';
  frontPrintMesh.position.y = 0.67;
  frontPrintMesh.castShadow = false;
  frontPrintMesh.receiveShadow = false;
  group.add(frontPrintMesh);

  // Back arc decal (-Z)
  const backArcGeo = new THREE.CylinderGeometry(0.564, 0.564, 0.86, 40, 1, true, Math.PI - Math.PI * 0.42, Math.PI * 0.84);
  const backPrintMesh = new THREE.Mesh(backArcGeo, makePrintMaterial());
  backPrintMesh.name = 'print_back';
  backPrintMesh.position.y = 0.67;
  backPrintMesh.castShadow = false;
  backPrintMesh.receiveShadow = false;
  group.add(backPrintMesh);

  enableShadows(group);
  groundGroup(group);
  return { group, frontPrintMesh, backPrintMesh, baseMaterials };
}

function disposeObjectTree(group: THREE.Group): void {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m) return;
        const std = m as THREE.MeshPhysicalMaterial;
        std.map?.dispose();
        std.bumpMap?.dispose();
        std.roughnessMap?.dispose();
        std.normalMap?.dispose();
        m.dispose();
      });
    }
  });
}

const missingGlbCache = new Set<string>();

/**
 * Loads a real .glb file from /models/*.glb if present in public assets,
 * otherwise builds the corresponding composite procedural 3D studio model.
 */
export async function loadProductModel(
  manifest: ProductModelManifestEntry,
  colorHex: string,
  materialType: GarmentMaterialType
): Promise<LoadedProductModel> {
  if (!missingGlbCache.has(manifest.glbPath)) {
    try {
      const head = await fetch(manifest.glbPath, { method: 'HEAD' });
      const contentType = head.headers.get('content-type') || '';
      const isActualGlb =
        head.ok &&
        !contentType.includes('text/html') &&
        !contentType.includes('application/json');

      if (isActualGlb) {
        const loader = new GLTFLoader();
        const gltf = await loader.loadAsync(manifest.glbPath);
        const root = gltf.scene;

        // Normalize model height to ~1.7m and center bottom-center at origin
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 1.75 / maxDim;
        root.scale.setScalar(scale);

        const normBox = new THREE.Box3().setFromObject(root);
        const center = new THREE.Vector3();
        normBox.getCenter(center);
        root.position.x -= center.x;
        root.position.z -= center.z;
        root.position.y -= normBox.min.y;

        let frontPrintMesh: THREE.Mesh | null = null;
        let backPrintMesh: THREE.Mesh | null = null;
        const baseMaterials: THREE.MeshPhysicalMaterial[] = [];

        root.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          const lowerName = (mesh.name || '').toLowerCase();
          if (lowerName.includes('print_front') || lowerName === 'print_wrap') {
            mesh.material = makePrintMaterial();
            frontPrintMesh = mesh;
          } else if (lowerName.includes('print_back')) {
            mesh.material = makePrintMaterial();
            backPrintMesh = mesh;
          } else {
            const mat = makeFabricMaterial(colorHex, materialType);
            mesh.material = mat;
            baseMaterials.push(mat);
          }
          mesh.castShadow = !lowerName.includes('print_');
          mesh.receiveShadow = !lowerName.includes('print_');
        });

        return {
          group: root,
          frontPrintMesh,
          backPrintMesh,
          baseMaterials,
          source: 'glb',
          modelPath: manifest.glbPath,
          dispose: () => disposeObjectTree(root),
        };
      }
      missingGlbCache.add(manifest.glbPath);
    } catch {
      missingGlbCache.add(manifest.glbPath);
    }
  }

  // Graceful composite procedural fallback
  const built =
    manifest.kind === 'hoodie'
      ? buildHoodieGroup(colorHex, materialType)
      : manifest.kind === 'tote'
        ? buildToteGroup(colorHex, materialType)
        : manifest.kind === 'mug'
          ? buildMugGroup(colorHex, materialType)
          : buildTeeGroup(colorHex, materialType);

  return {
    ...built,
    source: 'procedural',
    modelPath: manifest.glbPath,
    dispose: () => disposeObjectTree(built.group),
  };
}
