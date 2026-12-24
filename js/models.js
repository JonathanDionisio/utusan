// models.js: loads the house designs from models/houses.glb and prepares them for the game.
// The file holds 6 houses side by side. Each one is split out and merged into a few meshes
// (one per material), so 13 houses cost about 130 draw calls instead of thousands.
// THREE and THREE.GLTFLoader are globals (see the script tags in index.html).

const SKIP = [/_lotto$/, /_VOLUME_INTERNO$/];   // the grass plot, and an invisible helper box inside each house

// glTF colors are stored in linear light. The rest of this game uses plain colors, so convert once.
const toGameMaterial = (original, cache) => {
  if (!cache.has(original)) {
    const color = original.color.clone();
    color.convertLinearToSRGB();
    cache.set(original, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
  }
  return cache.get(original);
};

// Returns a list of designs: { group, box, door }. Returns [] if anything goes wrong,
// and the game then falls back to its simple box houses.
export async function loadHouseDesigns(url) {
  try {
    if (!THREE.GLTFLoader) throw new Error('GLTFLoader script is missing');
    const gltf = await new Promise((ok, fail) => new THREE.GLTFLoader().load(url, ok, undefined, fail));
    const cache = new Map();
    return gltf.scene.children.map(root => buildDesign(root, cache));
  } catch (err) {
    console.warn('House models not loaded, using simple boxes instead:', err);
    return [];
  }
}

function buildDesign(root, cache) {
  root.updateMatrixWorld(true);
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();   // each house gets its own origin
  const buckets = new Map();                                            // original material -> merged vertex data
  let door = { x: 0, topY: 2 };

  root.traverse(o => {
    if (!o.isMesh) return;
    // Bake the mesh's position/rotation into its vertices
    const geo = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(toRoot, o.matrixWorld));
    if (/_porta$/.test(o.name)) {                                       // remember where the front door is
      geo.computeBoundingBox();
      door = { x: (geo.boundingBox.min.x + geo.boundingBox.max.x) / 2, topY: geo.boundingBox.max.y };
    }
    if (SKIP.some(re => re.test(o.name))) return;
    if (!geo.attributes.normal) geo.computeVertexNormals();

    if (!buckets.has(o.material)) buckets.set(o.material, { pos: [], nor: [], idx: [], count: 0 });
    const b = buckets.get(o.material);
    const pos = geo.attributes.position.array, nor = geo.attributes.normal.array, n = pos.length / 3;
    for (let i = 0; i < pos.length; i++) { b.pos.push(pos[i]); b.nor.push(nor[i]); }
    if (geo.index) for (const i of geo.index.array) b.idx.push(i + b.count);
    else for (let i = 0; i < n; i++) b.idx.push(i + b.count);
    b.count += n;
  });

  const group = new THREE.Group();
  buckets.forEach((b, original) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    geo.setIndex(b.idx);
    group.add(new THREE.Mesh(geo, toGameMaterial(original, cache)));
  });
  return { group, box: new THREE.Box3().setFromObject(group), door };
}
