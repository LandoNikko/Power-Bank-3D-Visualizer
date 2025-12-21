import * as THREE from 'https://esm.sh/three@0.158.0';
import { OrbitControls } from 'https://esm.sh/three@0.158.0/examples/jsm/controls/OrbitControls';
import { CSS2DRenderer, CSS2DObject } from 'https://esm.sh/three@0.158.0/examples/jsm/renderers/CSS2DRenderer';
import { TransformControls } from 'https://esm.sh/three@0.158.0/examples/jsm/controls/TransformControls';
import { GLTFLoader } from 'https://esm.sh/three@0.158.0/examples/jsm/loaders/GLTFLoader';

try {

let products = [];

const EMBEDDED_CSV_DATA = `brand-name,product-name,L,W,H,mAh
WEKOME,WP‑289,103.0,65.0,19.8,10000
WEKOME,WP‑331,105.0,67.0,19.0,10000
WEKOME,WP‑257,128.5,67.8,17.0,10000
WEKOME,WP‑83,102.0,68.7,12.7,5000
WEKOME,WP‑58,103.0,66.0,9.5,5000
WEKOME,WP‑80,102.0,65.0,11.0,5000
WEKOME,WP‑38,120.1,67.0,22.0,20000
WEKOME,WP‑67,105.0,65.7,15.2,10000`;

const DATA_CONFIG = {
  sheetsId: '1ybkqmETU1bS8agLSlLA5-t_jrCpcQv6dfQrJFeP4CNs',
  sheetsRange: 'Sheet1!A:F',
  fallbackCsvUrl: './products.csv'
};

let nextId = 1;

function parseCSVData(csvText, isGoogleSheets = false) {
  const lines = csvText.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
  const data = [];
  
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
    const item = {};
    
    headers.forEach((header, index) => {
      const value = values[index];
      if (header === 'L' || header === 'W' || header === 'H' || header === 'mAh') {
        const parsed = parseFloat(value);
        item[header] = isNaN(parsed) || parsed <= 0 ? (header === 'mAh' ? 10000 : (header === 'H' ? 15.0 : (header === 'W' ? 65.0 : 103.0))) : parsed;
      } else if (header === 'brand-name' || header === 'Brand' || header === 'brand' || (isGoogleSheets && index === 0)) {
        item.brand = value;
      } else if (header === 'product-name' || header === 'Product' || header === 'product' || header === 'Model' || header === 'model' || (isGoogleSheets && index === 1)) {
        item.model = value;
      } else if (header !== 'color') {
        item[header] = value;
      }
    });
    
    if (!item.model || item.model.trim() === '' || item.model.trim() === '-') {
      continue;
    }
    
    item.id = nextId++;
    data.push(item);
  }
  
  return data;
}

function loadFromEmbeddedCSV(csvText) {
  try {
    return parseCSVData(csvText);
  } catch (error) {
    console.error('Error parsing embedded CSV:', error);
    throw error;
  }
}

async function loadFromCSV(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    return parseCSVData(await response.text());
  } catch (error) {
    console.error('Error loading CSV:', error);
    throw error;
  }
}

async function loadFromGoogleSheets(sheetId, range = 'Sheet1!A:F') {
  try {
    const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=0`;
    const response = await fetch(csvUrl, {
      method: 'GET',
      headers: { 'Accept': 'text/csv,text/plain,*/*' }
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Google Sheets error response:', errorText);
      throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText}`);
    }
    
    return parseCSVData(await response.text(), true);
  } catch (error) {
    console.error('Error loading Google Sheets:', error);
    throw error;
  }
}

async function loadProductData() {
  let loadedProducts = [];
  let dataSource = 'unknown';
  const isFileProtocol = window.location.protocol === 'file:';
  const hasSheetsId = !isFileProtocol && DATA_CONFIG.sheetsId && DATA_CONFIG.sheetsId.trim() !== '' && DATA_CONFIG.sheetsId !== 'YOUR_GOOGLE_SHEET_ID_HERE';
  
  if (hasSheetsId) {
    try {
      loadedProducts = await loadFromGoogleSheets(DATA_CONFIG.sheetsId, DATA_CONFIG.sheetsRange);
      dataSource = 'Google Sheets';
    } catch (sheetsError) {
      try {
        loadedProducts = await loadFromCSV(DATA_CONFIG.fallbackCsvUrl);
        dataSource = 'CSV (fallback)';
      } catch (csvError) {
        loadedProducts = loadFromEmbeddedCSV(EMBEDDED_CSV_DATA);
        dataSource = 'Embedded CSV (final fallback)';
      }
    }
  } else {
    try {
      loadedProducts = await loadFromCSV(DATA_CONFIG.fallbackCsvUrl);
      dataSource = isFileProtocol ? 'CSV' : 'CSV';
    } catch (csvError) {
      loadedProducts = loadFromEmbeddedCSV(EMBEDDED_CSV_DATA);
      dataSource = 'Embedded CSV';
    }
  }
  
  allDatabaseProducts = [...loadedProducts];
  products = loadedProducts.length > 0 ? [{ ...loadedProducts[0], id: nextId++, color: getNextAvailableColor() }] : [];
  
  if (products.length > 0) {
    nextId = Math.max(...products.map(p => p.id)) + 1;
  }
  
  const badge = getElement('badge') || document.querySelector('.badge');
  if (badge) {
    badge.textContent = `Data loaded from: ${dataSource} (${products.length} products)`;
  }
  
  return products;
}

let scale = 0.05;
let currentModelIndex = 0;
let sortDescending = true;
let currentSortValue = 'H';
let resizeTimeout;
let currentPhoneIndex;

const phonePresets = {
  iphone16: { L: 147.6, W: 71.6, H: 7.8, name: 'iPhone 16', brand: 'Apple standard smartphone' },
  iphone16pro: { L: 149.6, W: 71.5, H: 8.25, name: 'iPhone 16 Pro', brand: 'Apple flagship smartphone' },
  iphone16plus: { L: 160.9, W: 77.8, H: 7.8, name: 'iPhone 16 Plus', brand: 'Apple large smartphone' },
  iphone16promax: { L: 163.0, W: 77.6, H: 8.25, name: 'iPhone 16 Pro Max', brand: 'Apple flagship phablet' },
  galaxys24: { L: 147.0, W: 70.6, H: 7.6, name: 'Galaxy S24', brand: 'Samsung flagship smartphone' },
  galaxys24plus: { L: 158.5, W: 75.9, H: 7.7, name: 'Galaxy S24+', brand: 'Samsung large flagship' },
  galaxys24ultra: { L: 162.3, W: 79.0, H: 8.6, name: 'Galaxy S24 Ultra', brand: 'Samsung premium phablet' },
  pixelpro8: { L: 162.6, W: 76.5, H: 8.8, name: 'Pixel 8 Pro', brand: 'Google flagship smartphone' },
  oneplus12: { L: 164.3, W: 75.8, H: 9.15, name: 'OnePlus 12', brand: 'OnePlus flagship smartphone' },
  generic46: { L: 130.0, W: 63.5, H: 8.2, name: 'Generic 4.6"', brand: 'Compact smartphone' },
  generic48: { L: 133.0, W: 65.0, H: 8.1, name: 'Generic 4.8"', brand: 'Small smartphone' },
  generic50: { L: 136.0, W: 66.5, H: 8.0, name: 'Generic 5.0"', brand: 'Mid-size smartphone' },
  generic52: { L: 139.0, W: 68.0, H: 7.9, name: 'Generic 5.2"', brand: 'Compact flagship' },
  generic54: { L: 142.0, W: 69.5, H: 7.8, name: 'Generic 5.4"', brand: 'Standard smartphone' },
  generic56: { L: 145.0, W: 71.0, H: 7.7, name: 'Generic 5.6"', brand: 'Medium smartphone' },
  generic58: { L: 148.0, W: 72.5, H: 7.6, name: 'Generic 5.8"', brand: 'Popular smartphone size' },
  generic60: { L: 151.0, W: 74.0, H: 7.7, name: 'Generic 6.0"', brand: 'Large smartphone' },
  generic62: { L: 154.0, W: 75.5, H: 7.8, name: 'Generic 6.2"', brand: 'Large smartphone' },
  generic64: { L: 157.0, W: 77.0, H: 7.9, name: 'Generic 6.4"', brand: 'Extra large smartphone' },
  generic66: { L: 160.0, W: 78.5, H: 8.0, name: 'Generic 6.6"', brand: 'Phablet size' },
  generic68: { L: 163.0, W: 80.0, H: 8.2, name: 'Generic 6.8"', brand: 'Large phablet' },
  generic70: { L: 166.0, W: 81.5, H: 8.4, name: 'Generic 7.0"', brand: 'Phone/tablet hybrid' },
  generic72: { L: 169.0, W: 83.0, H: 8.6, name: 'Generic 7.2"', brand: 'Mini tablet size' }
};

let currentPhonePreset = 'iphone16pro';
currentPhoneIndex = Object.keys(phonePresets).indexOf(currentPhonePreset);
const phoneData = {
  ...phonePresets[currentPhonePreset],
  color: '#d0d4d8'
};

function initializePhoneDropdown() {
  const phoneDropdownOptions = getElement('phoneDropdownOptions');
  if (!phoneDropdownOptions) return;
  
  const fragment = document.createDocumentFragment();
  const addCustomDiv = document.createElement('div');
  addCustomDiv.setAttribute('data-value', 'add-custom');
  addCustomDiv.className = 'add-custom-phone';
  addCustomDiv.textContent = '+ Add Custom Phone';
  fragment.appendChild(addCustomDiv);
  
  Object.entries(phonePresets).forEach(([key, preset]) => {
    const optionDiv = document.createElement('div');
    optionDiv.setAttribute('data-value', key);
    optionDiv.className = 'phone-dropdown-item';
    
    const modelSpan = document.createElement('span');
    modelSpan.className = 'phone-model';
    modelSpan.textContent = preset.name;
    
    const brandSpan = document.createElement('span');
    brandSpan.className = 'phone-brand';
    brandSpan.textContent = preset.brand;
    
    optionDiv.appendChild(modelSpan);
    optionDiv.appendChild(brandSpan);
    fragment.appendChild(optionDiv);
  });
  
  phoneDropdownOptions.appendChild(fragment);
}

const geometryCache = new Map();
const materialCache = new Map();
const colorCache = new Map();
const domCache = new Map();
const modelCache = new Map();

let scene, webgl, labelRenderer, camera, controls, sceneEl;
let hemi, dir, ground, grid, axes, transformControls;
const gltfLoader = new GLTFLoader();

function getCSSColor(property) {
  if (!colorCache.has(property)) {
    const color = getComputedStyle(document.documentElement).getPropertyValue(property).trim();
    colorCache.set(property, new THREE.Color(color));
  }
  return colorCache.get(property);
}

function initializeThreeJS() {
  scene = new THREE.Scene();

  webgl = new THREE.WebGLRenderer({ antialias: true });
  webgl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  sceneEl = getElement('scene');
  sceneEl.appendChild(webgl.domElement);

  labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.style.position = 'absolute';
  labelRenderer.domElement.style.top = '0';
  labelRenderer.domElement.style.pointerEvents = 'none';
  sceneEl.appendChild(labelRenderer.domElement);

  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
  controls = new OrbitControls(camera, webgl.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 10;
  controls.maxDistance = 100;

  hemi = new THREE.HemisphereLight(0xffffff, 0x0a0c0e, 0.7);
  scene.add(hemi);
  dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(40, 80, 60);
  scene.add(dir);

  const groundGeo = new THREE.PlaneGeometry(300, 300);
  const groundMat = new THREE.MeshBasicMaterial({ 
    color: getCSSColor('--ground'), 
    side: THREE.DoubleSide 
  });
  ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const gridPrimary = getCSSColor('--grid-primary');
  const gridSecondary = getCSSColor('--grid-secondary');
  grid = new THREE.GridHelper(300, 30, gridPrimary, gridSecondary);
  (Array.isArray(grid.material) ? grid.material : [grid.material]).forEach(m => {
    m.opacity = 0.6;
    m.transparent = true;
  });
  scene.add(grid);

  axes = new THREE.AxesHelper(30);
  axes.visible = false;
  scene.add(axes);

  transformControls = new TransformControls(camera, webgl.domElement);
  transformControls.setMode('translate');
  transformControls.setSize(0.8);
  transformControls.visible = false;
  scene.add(transformControls);

  transformControls.addEventListener('dragging-changed', function (event) {
    controls.enabled = !event.value;
  });
}

function resetCamera() {
  camera.position.set(0, 20, 40);
  controls.target.set(0, 0, 0);
  controls.update();
}

function updateGridPosition() {
  const togglePhone = getElement('togglePhone');
  const phoneVisible = togglePhone ? togglePhone.checked : true;
  
  if (phoneVisible) {
    // Offset grid by phone height when phone is visible
    const phoneHeightInScene = phoneData.H * scale;
    const gridOffset = -phoneHeightInScene;
    grid.position.y = gridOffset;
    ground.position.y = gridOffset;
  } else {
    // Reset grid to origin when phone is hidden
    grid.position.y = 0;
    ground.position.y = 0;
  }
}

async function createBanana() {
  try {
    const model = await loadGLTFModel('./Banana-for-scale.glb');
    
    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          materials.forEach(mat => mat.side = THREE.DoubleSide);
        }
      }
    });
    
    const bbox = new THREE.Box3().setFromObject(model);
    const modelSize = new THREE.Vector3();
    bbox.getSize(modelSize);
    const longestDimension = Math.max(modelSize.x, modelSize.y, modelSize.z);
    const scaleFactor = (180 / longestDimension) * scale;
    
    model.scale.set(scaleFactor, scaleFactor, scaleFactor);
    model.position.set(130 * scale, 0, 0);
    model.rotation.z = Math.PI / 2;
    
    bananaGroup = new THREE.Group();
    bananaGroup.add(model);
    
    const bananaLabel = makeLabel('Banana', '180 × 35 × 35 mm (For scale)');
    bananaLabel.position.set(130 * scale, 5 * scale, 0);
    bananaGroup.add(bananaLabel);
    scene.add(bananaGroup);
    
    const toggleLabels = getElement('toggleLabels');
    const labelsVisible = toggleLabels ? toggleLabels.checked : true;
    bananaLabel.visible = labelsVisible;
    bananaLabel.element?.style.setProperty('display', labelsVisible ? 'block' : 'none');
  } catch (error) {
    console.error('Failed to load banana model:', error);
  }
}

let snapPressed = false;

function updateRotationSnap() {
  transformControls.setRotationSnap(snapPressed && transformControls.mode === 'rotate' ? THREE.MathUtils.degToRad(15) : null);
}

function handleKeyDown(e) {
  if ((e.key === 'Shift' || e.key === 'Control') && !snapPressed) {
    snapPressed = true;
    updateRotationSnap();
  }
}

function handleKeyUp(e) {
  if ((e.key === 'Shift' || e.key === 'Control') && snapPressed) {
    snapPressed = false;
    updateRotationSnap();
  }
}

function enableShiftTracking() {
  document.addEventListener('keydown', handleKeyDown);
  document.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', () => {
    snapPressed = false;
    updateRotationSnap();
  });
}

function disableShiftTracking() {
  document.removeEventListener('keydown', handleKeyDown);
  document.removeEventListener('keyup', handleKeyUp);
  snapPressed = false;
}

function makeLabel(text, sub) {
  const div = document.createElement('div');
  div.className = 'label';
  div.innerHTML = text + (sub ? `<span class="small">${sub}</span>` : '');
  return new CSS2DObject(div);
}

function getElement(id) {
  if (!domCache.has(id)) {
    const element = document.getElementById(id);
    if (element) domCache.set(id, element);
    return element;
  }
  return domCache.get(id);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function updatePhoneSwatch(length, width) {
  const phoneSwatch = getElement('phoneSwatch') || document.querySelector('.phone-swatch');
  if (phoneSwatch && length && width) {
    const aspectRatio = length / width;
    const calculatedHeight = clamp(16 * aspectRatio, 12, 32);
    phoneSwatch.style.height = `${calculatedHeight}px`;
  }
}

function updatePhoneData(presetKey) {
  const preset = phonePresets[presetKey];
  if (!preset) return;
  
  currentPhonePreset = presetKey;
  currentPhoneIndex = Object.keys(phonePresets).indexOf(presetKey);
  Object.keys(phoneData).forEach(key => delete phoneData[key]);
  Object.assign(phoneData, preset);
  phoneData.color = '#d0d4d8';
  
  const phoneInfo = getElement('phoneInfo');
  if (phoneInfo) {
    const phoneName = phoneInfo.querySelector('.phone-name');
    const phoneBrand = phoneInfo.querySelector('.phone-brand');
    const dimensionValues = phoneInfo.querySelectorAll('.dimension-value');
    
    if (phoneName) phoneName.textContent = preset.name;
    if (phoneBrand) phoneBrand.textContent = preset.brand;
    if (dimensionValues.length >= 3) {
      dimensionValues[0].textContent = `${preset.L}mm`;
      dimensionValues[1].textContent = `${preset.W}mm`;
      dimensionValues[2].textContent = `${preset.H}mm`;
    }
    updatePhoneSwatch(preset.L, preset.W);
  }
  
  if (products.length > 0) {
    buildCurrentModel();
  }
}

function nextPhone() {
  const phoneKeys = Object.keys(phonePresets);
  currentPhoneIndex = (currentPhoneIndex + 1) % phoneKeys.length;
  updatePhoneData(phoneKeys[currentPhoneIndex]);
}

function prevPhone() {
  const phoneKeys = Object.keys(phonePresets);
  currentPhoneIndex = (currentPhoneIndex - 1 + phoneKeys.length) % phoneKeys.length;
  updatePhoneData(phoneKeys[currentPhoneIndex]);
}

let currentGroup = null;
let phoneGroup = null;
let bananaGroup = null;
let persistentTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 }
};

function getOrCreateGeometry(key, createFn) {
  if (!geometryCache.has(key)) {
    geometryCache.set(key, createFn());
  }
  return geometryCache.get(key);
}

function getOrCreateMaterial(key, createFn) {
  if (!materialCache.has(key)) {
    materialCache.set(key, createFn());
  }
  return materialCache.get(key);
}

async function loadGLTFModel(path) {
  if (modelCache.has(path)) {
    return modelCache.get(path).clone();
  }
  
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      path,
      (gltf) => {
        modelCache.set(path, gltf.scene);
        resolve(gltf.scene.clone());
      },
      undefined,
      (error) => {
        console.error('Error loading GLTF model:', error);
        reject(error);
      }
    );
  });
}

function clearGeometryCache() {
  geometryCache.forEach(geometry => {
    if (geometry && typeof geometry.dispose === 'function') {
      geometry.dispose();
    }
  });
  geometryCache.clear();
}

function clearMaterialCache() {
  materialCache.forEach(material => {
    if (material && typeof material.dispose === 'function') {
      material.dispose();
    }
  });
  materialCache.clear();
}

function cleanup() {
  updateProductTimeout.forEach(timeout => clearTimeout(timeout));
  updateProductTimeout.clear();
  clearTimeout(resizeTimeout);
  deletingProducts.clear();
  
  clearGeometryCache();
  clearMaterialCache();
  colorCache.clear();
  domCache.clear();
  
  if (webgl) {
    webgl.dispose();
    webgl.forceContextLoss();
  }
  
  labelRenderer?.domElement?.remove?.();
  
  // Clean up groups
  currentGroup = null;
  phoneGroup = null;
  bananaGroup = null;
  
  scene.clear();
}

window.addEventListener('beforeunload', cleanup, { passive: true });

function cleanupGroup(group) {
  if (!group) return;
  group.children.forEach(child => {
    if (child.isCSS2DObject && child.element) {
      child.element.remove();
    }
    if (child.geometry && !geometryCache.has(child.userData?.geometryKey)) {
      child.geometry.dispose();
    }
    if (child.material && !materialCache.has(child.userData?.materialKey)) {
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach(mat => mat.dispose());
    }
  });
  scene.remove(group);
}

function updateLabelVisibility(group, visible) {
  if (!group) return;
  const displayValue = visible ? 'block' : 'none';
  group.children.forEach(c => {
    if (c.isCSS2DObject) {
      c.visible = visible;
      if (c.element) c.element.style.display = displayValue;
    }
  });
}

async function buildCurrentModel() {
  try {
    if (products.length === 0) {
      if (currentGroup) {
        cleanupGroup(currentGroup);
        currentGroup = null;
      }
      cleanupGroup(phoneGroup);
      phoneGroup = null;
      const bananaWasVisible = bananaGroup?.visible ?? false;
      cleanupGroup(bananaGroup);
      bananaGroup = null;
      return;
    }
    
    currentModelIndex = clamp(currentModelIndex, 0, products.length - 1);
    
    if (currentGroup) {
      persistentTransform.position = { ...currentGroup.position };
      persistentTransform.rotation = { ...currentGroup.rotation };
      persistentTransform.scale = { ...currentGroup.scale };
      cleanupGroup(currentGroup);
      currentGroup = null;
    }
    
    cleanupGroup(phoneGroup);
    phoneGroup = null;
    const bananaWasVisible = bananaGroup?.visible ?? false;
    cleanupGroup(bananaGroup);
    bananaGroup = null;

    if (products.length === 0 || currentModelIndex >= products.length) {
      currentModelIndex = 0;
      if (products.length === 0) {
        return;
      }
    }

    const p = products[currentModelIndex];
    if (!p) {
      return;
    }
  const phoneHeight = phoneData.H * scale;
  phoneGroup = new THREE.Group();

  const phoneGeomKey = `phone_${phoneData.W}_${phoneData.H}_${phoneData.L}`;
  const phoneGeom = getOrCreateGeometry(phoneGeomKey, () => {
    const w = isNaN(phoneData.W) || phoneData.W <= 0 ? 71.5 : phoneData.W;
    const h = isNaN(phoneData.H) || phoneData.H <= 0 ? 8.25 : phoneData.H;
    const l = isNaN(phoneData.L) || phoneData.L <= 0 ? 149.6 : phoneData.L;
    return new THREE.BoxGeometry(w, h, l);
  });
  
  const phoneMatKey = `phone_${phoneData.color}`;
  const phoneMat = getOrCreateMaterial(phoneMatKey, () => new THREE.MeshStandardMaterial({ 
    color: new THREE.Color(phoneData.color || '#d0d4d8'), 
    roughness: 0.1, 
    metalness: 0.8 
  }));
  
  const phoneMesh = new THREE.Mesh(phoneGeom, phoneMat);
  phoneMesh.userData = { geometryKey: phoneGeomKey, materialKey: phoneMatKey };
  phoneMesh.scale.setScalar(scale);
  phoneMesh.position.y = -phoneHeight / 2;
  phoneGroup.add(phoneMesh);

  const phoneLabel = makeLabel(phoneData.name || 'Phone Reference', `${phoneData.L.toFixed(1)} × ${phoneData.W.toFixed(1)} × ${phoneData.H.toFixed(1)} mm`);
  phoneLabel.position.set(0, -phoneHeight - 0.5, 0);
  phoneGroup.add(phoneLabel);
  scene.add(phoneGroup);
  
  const togglePhone = getElement('togglePhone');
  phoneGroup.visible = togglePhone ? togglePhone.checked : true;
  updateGridPosition();

  const toggleBanana = getElement('toggleBanana');
  if (toggleBanana?.checked) {
    try {
      await createBanana();
      if (bananaGroup && !bananaWasVisible) {
        bananaGroup.visible = false;
      }
    } catch (bananaError) {
      // Banana creation failed, continue without it
    }
  }

  if (!p || currentModelIndex >= products.length) {
    return;
  }

  const height = p.H * scale;
  const geomKey = `powerbank_${p.W}_${p.H}_${p.L}`;
  const geom = getOrCreateGeometry(geomKey, () => {
    const w = isNaN(p.W) || p.W <= 0 ? 65.0 : p.W;
    const h = isNaN(p.H) || p.H <= 0 ? 15.0 : p.H;
    const l = isNaN(p.L) || p.L <= 0 ? 103.0 : p.L;
    return new THREE.BoxGeometry(w, h, l);
  });
  
  const matKey = `powerbank_${p.color}`;
  const mat = getOrCreateMaterial(matKey, () => new THREE.MeshStandardMaterial({ 
    color: new THREE.Color(p.color), 
    roughness: 0.35, 
    metalness: 0.2 
  }));
  
  const mesh = new THREE.Mesh(geom, mat);
  mesh.userData = { geometryKey: geomKey, materialKey: matKey };
  mesh.scale.setScalar(scale);
  mesh.position.y = height / 2;
  mesh.visible = true;

  currentGroup = new THREE.Group();
  currentGroup.add(mesh);
  currentGroup.visible = true;

  const label = makeLabel(p.model, `${p.L.toFixed(1)} × ${p.W.toFixed(1)} × ${p.H.toFixed(1)} mm (L×W×H)`);
  label.position.set(0, height + 0.5, 0);
  label.visible = true;
  currentGroup.add(label);
  
  const toggleLabels = getElement('toggleLabels');
  const labelsVisible = toggleLabels ? toggleLabels.checked : true;
  updateLabelVisibility(currentGroup, labelsVisible);
  updateLabelVisibility(phoneGroup, labelsVisible);

  const posX = isNaN(persistentTransform.position.x) ? 0 : persistentTransform.position.x;
  const posY = isNaN(persistentTransform.position.y) ? 0 : persistentTransform.position.y;
  const posZ = isNaN(persistentTransform.position.z) ? 0 : persistentTransform.position.z;
  const rotX = isNaN(persistentTransform.rotation.x) ? 0 : persistentTransform.rotation.x;
  const rotY = isNaN(persistentTransform.rotation.y) ? 0 : persistentTransform.rotation.y;
  const rotZ = isNaN(persistentTransform.rotation.z) ? 0 : persistentTransform.rotation.z;
  const scaleX = isNaN(persistentTransform.scale.x) || persistentTransform.scale.x === 0 ? 1 : persistentTransform.scale.x;
  const scaleY = isNaN(persistentTransform.scale.y) || persistentTransform.scale.y === 0 ? 1 : persistentTransform.scale.y;
  const scaleZ = isNaN(persistentTransform.scale.z) || persistentTransform.scale.z === 0 ? 1 : persistentTransform.scale.z;
  
  currentGroup.position.set(posX, posY, posZ);
  currentGroup.rotation.set(rotX, rotY, rotZ);
  currentGroup.scale.set(scaleX, scaleY, scaleZ);
  
  scene.add(currentGroup);
  
  if (!scene.children.includes(currentGroup)) {
    scene.add(currentGroup);
  }
  
  const toggleTransform = getElement('toggleTransform');
  const toggleRotate = getElement('toggleRotate');
  if (currentGroup) {
    if (toggleTransform?.checked) {
      transformControls.attach(currentGroup);
      transformControls.setMode('translate');
      transformControls.visible = true;
      enableShiftTracking();
    } else if (toggleRotate?.checked) {
      transformControls.attach(currentGroup);
      transformControls.setMode('rotate');
      transformControls.visible = true;
      enableShiftTracking();
    }
  }
  
  renderLegend();
  } catch (error) {
    if (products.length > 0 && currentModelIndex < products.length) {
      const p = products[currentModelIndex];
      if (p && !currentGroup) {
        const height = p.H * scale;
        const geom = getOrCreateGeometry(`powerbank_${p.W}_${p.H}_${p.L}`, () => {
          const w = isNaN(p.W) || p.W <= 0 ? 65.0 : p.W;
          const h = isNaN(p.H) || p.H <= 0 ? 15.0 : p.H;
          const l = isNaN(p.L) || p.L <= 0 ? 103.0 : p.L;
          return new THREE.BoxGeometry(w, h, l);
        });
        const mat = getOrCreateMaterial(`powerbank_${p.color}`, () => new THREE.MeshStandardMaterial({ 
          color: new THREE.Color(p.color), 
          roughness: 0.35, 
          metalness: 0.2 
        }));
        const mesh = new THREE.Mesh(geom, mat);
        mesh.scale.setScalar(scale);
        mesh.position.y = height / 2;
        currentGroup = new THREE.Group();
        currentGroup.add(mesh);
        scene.add(currentGroup);
      }
    }
  }
}

function sortProducts(productList) {
  return [...productList].sort((a, b) => {
    const aVal = a[currentSortValue];
    const bVal = b[currentSortValue];
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return sortDescending ? aVal - bVal : bVal - aVal;
    }
    return sortDescending ? 
      String(aVal).localeCompare(String(bVal)) : 
      String(bVal).localeCompare(String(aVal));
  });
}

function getSortedProducts() {
  return sortProducts(products);
}

function getSortedDatabaseProducts() {
  return sortProducts(allDatabaseProducts);
}

function productsMatch(p1, p2) {
  return p1.brand === p2.brand && 
    p1.model === p2.model &&
    Math.abs(p1.L - p2.L) < 0.01 &&
    Math.abs(p1.W - p2.W) < 0.01 &&
    Math.abs(p1.H - p2.H) < 0.01;
}

function navigateModel(direction) {
  if (allDatabaseProducts.length === 0) return;
  const currentProduct = products[currentModelIndex];
  if (!currentProduct) return;
  
  let sortedDatabaseProducts = getSortedDatabaseProducts();
  
  if (currentTab === 'pinned') {
    sortedDatabaseProducts = sortedDatabaseProducts.filter(p => pinnedProducts.has(p.id));
    if (sortedDatabaseProducts.length === 0) return;
  }
  
  const currentDbIndex = sortedDatabaseProducts.findIndex(p => productsMatch(p, currentProduct));
  if (currentDbIndex === -1) return;
  
  const newIndex = direction === 'next' 
    ? (currentDbIndex + 1) % sortedDatabaseProducts.length
    : (currentDbIndex - 1 + sortedDatabaseProducts.length) % sortedDatabaseProducts.length;
  const newProduct = sortedDatabaseProducts[newIndex];
  
  products[currentModelIndex] = { ...newProduct, id: nextId++, color: getNextAvailableColor() };
  buildCurrentModel();
  renderLegend();
}

function nextModel() {
  navigateModel('next');
}

function prevModel() {
  navigateModel('prev');
}

function resetModelPosition() {
  if (currentGroup) {
    currentGroup.position.set(0, 0, 0);
    currentGroup.rotation.set(0, 0, 0);
    currentGroup.scale.set(1, 1, 1);
    persistentTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 }
    };
  }
}

const colorPalette = [
  '#7aa2ff', '#9bdb6a', '#ffb86b', '#ffa9d5', '#ffd166', 
  '#8be9fd', '#caa2ff', '#5eead4', '#ff9999', '#99ff99',
  '#9999ff', '#ffcc99', '#ff99cc', '#99ffcc', '#cc99ff'
];

function assignColorsToProducts(productList) {
  productList.forEach((product, index) => {
    product.color = colorPalette[index % colorPalette.length];
  });
}

const getNextAvailableColor = () => {
  const usedColors = new Set(products.map(p => p.color));
  return colorPalette.find(color => !usedColors.has(color)) || colorPalette[products.length % colorPalette.length];
};

let allDatabaseProducts = [];

function addFromDatabase(productId) {
  const selectedProduct = allDatabaseProducts.find(p => p.id === productId);
  
  if (!selectedProduct) {
    return;
  }
  
   const existingProductIndex = products.findIndex(legendProduct => 
     legendProduct.brand === selectedProduct.brand && 
     legendProduct.model === selectedProduct.model &&
     Math.abs(legendProduct.L - selectedProduct.L) < 0.01 &&
     Math.abs(legendProduct.W - selectedProduct.W) < 0.01 &&
     Math.abs(legendProduct.H - selectedProduct.H) < 0.01
   );
   
   if (existingProductIndex !== -1) {
     products.splice(existingProductIndex, 1);
     
     if (existingProductIndex <= currentModelIndex && currentModelIndex > 0) {
       currentModelIndex--;
     } else if (currentModelIndex >= products.length) {
       currentModelIndex = Math.max(0, products.length - 1);
     }
     
     assignColorsToProducts(products);
   } else {
     const newProduct = { ...selectedProduct, id: nextId++, color: getNextAvailableColor() };
  products.push(newProduct);
   }
   
   if (products.length === 0) {
     currentModelIndex = 0;
     // Only clear scene if webgl canvas doesn't exist
     const sceneEl = getElement('scene');
     if (sceneEl && !sceneEl.querySelector('canvas')) {
       sceneEl.innerHTML = '<div style="color: #5eead4; padding: 20px; text-align: center;"><h3>No Products Selected</h3><p>Use the dropdown to add power banks from the database.</p></div>';
     }
  } else {
     currentModelIndex = clamp(currentModelIndex, 0, products.length - 1);
     buildCurrentModel();
  }
   
   renderLegend();
}

const updateProductTimeout = new Map();
window.updateProduct = function(id, field, value) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  
  if (field !== 'model' && field !== 'brand' && (!value || isNaN(value) || value <= 0)) {
    renderLegend();
    return;
  }
  
  product[field] = value;
  
  clearTimeout(updateProductTimeout.get(id));
  updateProductTimeout.set(id, setTimeout(() => {
  buildCurrentModel();
    updateProductTimeout.delete(id);
  }, 150));
};

const deletingProducts = new Set();
window.deletePowerBank = function(id) {
  if (deletingProducts.has(id)) return;
  deletingProducts.add(id);
  
  try {
  if (confirm('Are you sure you want to delete this power bank?')) {
    const deletedIndex = products.findIndex(p => p.id === id);
      if (deletedIndex === -1) return;
    
      products.splice(deletedIndex, 1);
      
    if (deletedIndex <= currentModelIndex && currentModelIndex > 0) {
      currentModelIndex--;
    } else if (currentModelIndex >= products.length) {
        currentModelIndex = Math.max(0, products.length - 1);
    }
    
    if (products.length > 0) {
        assignColorsToProducts(products);
      buildCurrentModel();
      } else {
        if (currentGroup) {
          scene.remove(currentGroup);
          currentGroup = null;
        }
        renderLegend();
      }
    }
  } finally {
    deletingProducts.delete(id);
  }
};

let legendAll, legendPinned;
let pinnedProducts = new Set(); // Track pinned product IDs
let currentTab = 'all';

function switchTab(tabName) {
  currentTab = tabName;
  
  // Update tab buttons
  document.querySelectorAll('.legend-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.tab === tabName);
  });
  
  // Update tab content
  document.querySelectorAll('.legend-tab-content').forEach(content => {
    content.classList.toggle('active', content.id === `legend-${tabName}`);
    content.style.display = content.id === `legend-${tabName}` ? 'grid' : 'none';
  });
}

  // Add tab click listeners
  document.querySelectorAll('.legend-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      switchTab(tab.dataset.tab);
    });
  });

function togglePin(productId) {
  if (pinnedProducts.has(productId)) {
    pinnedProducts.delete(productId);
  } else {
    pinnedProducts.add(productId);
  }
  renderLegend();
  if (products.length > 0 && currentModelIndex < products.length && !currentGroup) {
    buildCurrentModel();
  }
}

function renderLegend() {
  // Initialize legend elements if not already done
  if (!legendAll) legendAll = getElement('legend-all');
  if (!legendPinned) legendPinned = getElement('legend-pinned');
  
  const allFragment = document.createDocumentFragment();
  const pinnedFragment = document.createDocumentFragment();
  
  if (legendAll) legendAll.textContent = '';
  if (legendPinned) legendPinned.textContent = '';
  
  if (allDatabaseProducts.length > 0) {
    const sortedDatabaseProducts = getSortedDatabaseProducts();
    const currentProduct = products[currentModelIndex] || null;
    
    sortedDatabaseProducts.forEach(p => {
      const isPinned = pinnedProducts.has(p.id);
      const isCurrentProduct = currentProduct && productsMatch(p, currentProduct);
      
      const li = document.createElement('li');
      li.className = 'legend-item';
      li.dataset.productId = p.id;
      if (isPinned) li.classList.add('pinned');
      if (isCurrentProduct) li.classList.add('selected');
      
      li.innerHTML = `
        <div class="legend-item-content">
          <div class="legend-item-main">
            <span class="legend-item-model">${p.model}</span>
            <span class="legend-item-brand">${p.brand}</span>
          </div>
          <div class="legend-item-actions">
            <div class="legend-separator"></div>
            <div class="legend-pin"><i class="${isPinned ? 'ri-star-fill' : 'ri-star-line'}"></i></div>
        </div>
        </div>
        <div class="legend-item-details">
        <div class="dimensions">
            <div class="dimension-row">
              <span class="dimension-label">L:</span>
              <span class="dimension-value">${p.L}mm</span>
            </div>
            <div class="dimension-row">
              <span class="dimension-label">W:</span>
              <span class="dimension-value">${p.W}mm</span>
            </div>
            <div class="dimension-row">
              <span class="dimension-label">H:</span>
              <span class="dimension-value">${p.H}mm</span>
            </div>
          </div>
        </div>
      `;
      allFragment.appendChild(li);
    });
  }
  
  if (products.length === 0 && allDatabaseProducts.length > 0) {
    const emptyMessage = document.createElement('div');
    emptyMessage.className = 'empty-state';
    emptyMessage.innerHTML = `
      <div style="text-align: center; padding: 20px; color: var(--muted);">
        <div style="font-size: 24px; margin-bottom: 8px;">📦</div>
        <div>No power banks in scene</div>
        <div style="font-size: 10px; margin-top: 4px;">Click on power banks above to add them</div>
      </div>
    `;
    allFragment.appendChild(emptyMessage);
  }
  
  if (pinnedProducts.size > 0) {
    const sortedPinnedProducts = sortProducts(allDatabaseProducts.filter(p => pinnedProducts.has(p.id)));
    const currentProduct = products[currentModelIndex] || null;
    
    sortedPinnedProducts.forEach(p => {
      const isCurrentProduct = currentProduct && productsMatch(p, currentProduct);
      const li = document.createElement('li');
      li.className = 'legend-item pinned';
      li.dataset.productId = p.id;
      if (isCurrentProduct) li.classList.add('selected');
      
      li.innerHTML = `
          <div class="legend-item-content">
            <div class="legend-item-main">
              <span class="legend-item-model">${p.model}</span>
              <span class="legend-item-brand">${p.brand}</span>
            </div>
            <div class="legend-item-actions">
              <div class="legend-separator"></div>
              <div class="legend-pin"><i class="ri-star-fill"></i></div>
          </div>
          </div>
          <div class="legend-item-details">
          <div class="dimensions">
              <div class="dimension-row">
                <span class="dimension-label">L:</span>
                <span class="dimension-value">${p.L}mm</span>
              </div>
              <div class="dimension-row">
                <span class="dimension-label">W:</span>
                <span class="dimension-value">${p.W}mm</span>
              </div>
              <div class="dimension-row">
                <span class="dimension-label">H:</span>
                <span class="dimension-value">${p.H}mm</span>
              </div>
            </div>
          </div>
        `;
      pinnedFragment.appendChild(li);
    });
  } else {
    const emptyPinnedMessage = document.createElement('div');
    emptyPinnedMessage.className = 'empty-state';
    emptyPinnedMessage.innerHTML = `
      <div style="text-align: center; padding: 20px; color: var(--muted);">
        <div style="font-size: 24px; margin-bottom: 8px;"><i class="ri-star-line"></i></div>
        <div>No pinned products</div>
        <div style="font-size: 10px; margin-top: 4px;">Pin items from the "All" tab to save them here</div>
      </div>
    `;
    pinnedFragment.appendChild(emptyPinnedMessage);
  }
    
  if (legendAll) {
    legendAll.appendChild(allFragment);
    if (legendAll.classList.contains('active')) {
      legendAll.style.display = 'grid';
    }
  }
  if (legendPinned) {
    legendPinned.appendChild(pinnedFragment);
  }
  
  setupLegendEventDelegation();
}

function handleLegendItemClick(e, container) {
  const legendItem = e.target.closest('.legend-item');
  if (!legendItem) return;
  
  if (e.target.closest('.legend-pin')) {
    e.stopPropagation();
    const productId = parseInt(legendItem.dataset.productId);
    if (!isNaN(productId)) togglePin(productId);
    return;
  }
  
  const productId = parseInt(legendItem.dataset.productId);
  if (isNaN(productId)) return;
  
  const selectedProduct = allDatabaseProducts.find(p => p.id === productId);
  if (!selectedProduct) return;
  
  const existingIndex = products.findIndex(p => productsMatch(p, selectedProduct));
  
  if (existingIndex !== -1) {
    currentModelIndex = existingIndex;
  } else {
    const newProduct = { ...selectedProduct, id: nextId++, color: getNextAvailableColor() };
    products.push(newProduct);
    currentModelIndex = products.length - 1;
    assignColorsToProducts(products);
  }
  
  buildCurrentModel();
}

let legendEventDelegationSetup = false;
function setupLegendEventDelegation() {
  if (legendEventDelegationSetup) return;
  legendEventDelegationSetup = true;
  
  if (legendAll) {
    legendAll.addEventListener('click', (e) => handleLegendItemClick(e, legendAll), { passive: true });
  }
  if (legendPinned) {
    legendPinned.addEventListener('click', (e) => handleLegendItemClick(e, legendPinned), { passive: true });
  }
}


function syncInitialStates() {
  const scaleInput = getElement('scale');
  const scaleVal = getElement('scaleVal');
  scale = parseFloat(scaleInput.value);
  scaleVal.textContent = scale.toFixed(3);
  
  // Update slider fill for Chromium
  if (scaleInput) {
    const min = parseFloat(scaleInput.min) || 0.03;
    const max = parseFloat(scaleInput.max) || 0.12;
    const value = parseFloat(scaleInput.value) || min;
    const percentage = ((value - min) / (max - min)) * 100;
    scaleInput.style.setProperty('--slider-fill', `${percentage}%`);
  }
  
  const gridVisible = getElement('toggleGrid').checked;
  grid.visible = gridVisible;
  ground.visible = gridVisible;
  
  updateGridPosition();
  
  const currentPreset = phonePresets[currentPhonePreset];
  if (currentPreset) {
    updatePhoneSwatch(currentPreset.L, currentPreset.W);
  }
}

async function initializeApp() {
  initializeThreeJS();
  initializePhoneDropdown();
  
  try {
    sceneEl.innerHTML = '<div style="color: #5eead4; padding: 20px; text-align: center;"><h3>Loading Products...</h3><p>Trying Google Sheets first, CSV fallback if needed...</p></div>';
    await loadProductData();
    sceneEl.innerHTML = '';
    sceneEl.appendChild(webgl.domElement);
    sceneEl.appendChild(labelRenderer.domElement);
    syncInitialStates();
    renderLegend();
    if (products.length > 0) {
      await buildCurrentModel();
    } else {
      sceneEl.innerHTML = '<div style="color: #5eead4; padding: 20px; text-align: center;"><h3>Ready to Start</h3><p>Use the dropdown above to add power banks from the database.</p></div>';
    }
  } catch (error) {
    const emergencyData = [
      { id: 1, brand: 'WEKOME', model: 'WP‑289', L: 103.0, W: 65.0, H: 19.8 },
      { id: 2, brand: 'WEKOME', model: 'WP‑331', L: 105.0, W: 67.0, H: 19.0 },
      { id: 3, brand: 'WEKOME', model: 'WP‑257', L: 128.5, W: 67.8, H: 17.0 }
    ];
    nextId = 4;
    allDatabaseProducts = [...emergencyData];
    products = emergencyData.length > 0 ? [{ ...emergencyData[0], id: nextId++, color: getNextAvailableColor() }] : [];
    sceneEl.innerHTML = '';
    sceneEl.appendChild(webgl.domElement);
    sceneEl.appendChild(labelRenderer.domElement);
    syncInitialStates();
    buildCurrentModel();
    const badge = getElement('badge') || document.querySelector('.badge');
    if (badge) {
      badge.textContent = `⚠️ Using emergency fallback data (${products.length} products)`;
      badge.style.color = '#ffd166';
    }
  }
  
  initializeEventListeners();
  setupPhoneDropdownToggle();
  setupCustomDropdownToggle();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}

function initializeEventListeners() {
  const prevBtn = getElement('prevModel');
  const nextBtn = getElement('nextModel');
  if (prevBtn) prevBtn.addEventListener('click', prevModel, { passive: true });
  if (nextBtn) nextBtn.addEventListener('click', nextModel, { passive: true });

  const sidebarToggle = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  
  function updateToggleText(isOpen) {
    const toggleText = sidebarToggle?.querySelector('.sidebar-toggle-text');
    if (toggleText) {
      toggleText.textContent = isOpen ? 'Hide Panel' : 'Show Panel';
    }
  }
  
  function toggleSidebar(e) {
    if (e) {
      e.stopPropagation();
    }
    if (sidebar) {
      const isActive = sidebar.classList.toggle('active');
      document.body.style.overflow = isActive ? 'hidden' : '';
      updateToggleText(isActive);
    }
  }
  
  function closeSidebar(e) {
    if (e) {
      e.stopPropagation();
    }
    if (sidebar) {
      sidebar.classList.remove('active');
      document.body.style.overflow = '';
      updateToggleText(false);
    }
  }
  
  if (sidebarToggle) {
    sidebarToggle.addEventListener('click', toggleSidebar, { passive: true });
  }
  
  function setupHeaderClickHandler() {
    const header = document.querySelector('header');
    if (header && window.innerWidth <= 960) {
      header.addEventListener('click', (e) => {
        if (sidebar?.classList.contains('active') && 
            !e.target.closest('.github-button') && 
            !e.target.closest('.logo-clickable') &&
            !e.target.closest('.header-text')) {
          closeSidebar(e);
        }
      }, { passive: true });
    }
  }
  
  setupHeaderClickHandler();
  
  window.addEventListener('resize', () => {
    if (window.innerWidth > 960) {
      closeSidebar();
    } else {
      setupHeaderClickHandler();
    }
  }, { passive: true });
  
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sidebar?.classList.contains('active')) {
      closeSidebar();
    }
  }, { passive: true });
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    prevModel();
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    nextModel();
  } else if (transformControls.visible) {
    if (e.key === 't' || e.key === 'T' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      const toggleTransform = getElement('toggleTransform');
      const toggleRotate = getElement('toggleRotate');
      if (toggleTransform && currentGroup) {
        toggleTransform.checked = true;
        if (toggleRotate) toggleRotate.checked = false;
        transformControls.attach(currentGroup);
        transformControls.setMode('translate');
        transformControls.visible = true;
        enableShiftTracking();
      } else {
        transformControls.setMode('translate');
      }
      updateRotationSnap();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      const toggleRotate = getElement('toggleRotate');
      const toggleTransform = getElement('toggleTransform');
      if (toggleRotate && currentGroup) {
        toggleRotate.checked = true;
        if (toggleTransform) toggleTransform.checked = false;
        transformControls.attach(currentGroup);
        transformControls.setMode('rotate');
        transformControls.visible = true;
        enableShiftTracking();
      } else {
        transformControls.setMode('rotate');
      }
      updateRotationSnap();
    } else if (e.key === 's' || e.key === 'S') {
      e.preventDefault();
      transformControls.setMode('scale');
      updateRotationSnap();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      const toggleTransform = getElement('toggleTransform');
      const toggleRotate = getElement('toggleRotate');
      if (toggleTransform) toggleTransform.checked = false;
      if (toggleRotate) toggleRotate.checked = false;
      transformControls.detach();
      transformControls.visible = false;
      disableShiftTracking();
    } else if (e.key === 'g' || e.key === 'G') {
      e.preventDefault();
      resetModelPosition();
    }
  }
});

const scaleInput = getElement('scale');
const scaleVal = getElement('scaleVal');
let scaleUpdateTimeout;

function updateSliderFill() {
  if (!scaleInput) return;
  const min = parseFloat(scaleInput.min) || 0.03;
  const max = parseFloat(scaleInput.max) || 0.12;
  const value = parseFloat(scaleInput.value) || min;
  const percentage = ((value - min) / (max - min)) * 100;
  scaleInput.style.setProperty('--slider-fill', `${percentage}%`);
}

scaleInput.addEventListener('input', () => {
  const newScale = parseFloat(scaleInput.value);
  scaleVal.textContent = newScale.toFixed(3);
  updateSliderFill();
  
  clearTimeout(scaleUpdateTimeout);
  scaleUpdateTimeout = setTimeout(() => {
    scale = newScale;
  buildCurrentModel();
  }, 100);
});

if (scaleInput) {
  updateSliderFill();
}

const resetBtn = getElement('reset');
if (resetBtn) resetBtn.addEventListener('click', resetCamera, { passive: true });

const reloadDataBtn = getElement('reloadData');
if (reloadDataBtn) {
  reloadDataBtn.addEventListener('click', async () => {
    await initializeApp();
  }, { passive: true });
}


const toggleGrid = getElement('toggleGrid');
if (toggleGrid) {
  toggleGrid.addEventListener('change', (e) => {
    const visible = e.target.checked;
    grid.visible = visible;
    ground.visible = visible;
  }, { passive: true });
}

const toggleTransform = getElement('toggleTransform');
if (toggleTransform) {
  toggleTransform.addEventListener('change', (e) => {
    if (e.target.checked && currentGroup) {
      const toggleRotate = getElement('toggleRotate');
      if (toggleRotate) toggleRotate.checked = false;
      transformControls.attach(currentGroup);
      transformControls.setMode('translate');
      transformControls.visible = true;
      enableShiftTracking();
    } else if (!getElement('toggleRotate')?.checked) {
      transformControls.detach();
      transformControls.visible = false;
      disableShiftTracking();
    }
  }, { passive: true });
}

const toggleRotate = getElement('toggleRotate');
if (toggleRotate) {
  toggleRotate.addEventListener('change', (e) => {
    if (e.target.checked && currentGroup) {
      const toggleTransform = getElement('toggleTransform');
      if (toggleTransform) toggleTransform.checked = false;
      transformControls.attach(currentGroup);
      transformControls.setMode('rotate');
      transformControls.visible = true;
      enableShiftTracking();
    } else if (!getElement('toggleTransform')?.checked) {
      transformControls.detach();
      transformControls.visible = false;
      disableShiftTracking();
    }
  }, { passive: true });
}

const togglePhone = getElement('togglePhone');
if (togglePhone) {
  togglePhone.addEventListener('change', (e) => {
    const isChecked = e.target.checked;
    
    // Toggle 3D phone visibility
    if (phoneGroup) {
      phoneGroup.visible = isChecked;
    }
    
    // Update grid position based on phone visibility
    updateGridPosition();
    
    // Toggle panel collapse
    const sizeReferencePanel = getElement('sizeReferencePanel') || document.querySelector('.panel.size-reference');
    if (sizeReferencePanel) {
      if (isChecked) {
        sizeReferencePanel.classList.remove('collapsed');
      } else {
        sizeReferencePanel.classList.add('collapsed');
      }
    }
  }, { passive: true });
}

const toggleLabels = getElement('toggleLabels');
if (toggleLabels) {
  toggleLabels.addEventListener('change', (e) => {
    const visible = e.target.checked;
    updateLabelVisibility(currentGroup, visible);
    updateLabelVisibility(phoneGroup, visible);
    if (bananaGroup?.visible) {
      updateLabelVisibility(bananaGroup, visible);
    }
  }, { passive: true });
}

const toggleBanana = getElement('toggleBanana');
if (toggleBanana) {
  toggleBanana.addEventListener('change', async (e) => {
    if (e.target.checked) {
      if (!bananaGroup) {
        await createBanana();
      } else {
        bananaGroup.visible = true;
        const toggleLabels = getElement('toggleLabels');
        updateLabelVisibility(bananaGroup, toggleLabels ? toggleLabels.checked : true);
      }
    } else {
      if (bananaGroup) {
        bananaGroup.visible = false;
        updateLabelVisibility(bananaGroup, false);
      }
    }
  }, { passive: true });
}

  const sortBySelected = getElement('sortBy');
  const sortOptions = getElement('sortOptions');

  if (sortBySelected && sortOptions) {
    sortOptions.addEventListener('click', (e) => {
      const clickedOption = e.target.closest('div[data-value]');
      const value = clickedOption?.dataset.value;
      
      if (value) {
        if (currentSortValue === value) {
          sortDescending = !sortDescending;
        } else {
          currentSortValue = value;
          sortDescending = true;
          sortOptions.querySelector('.selected')?.classList.remove('selected');
          clickedOption.classList.add('selected');
        }
        
        const allOptions = sortOptions.querySelectorAll('div[data-value]');
        allOptions.forEach(option => {
          const arrowSpan = option.querySelector('span:last-child');
          if (arrowSpan) {
            arrowSpan.textContent = option.dataset.value === currentSortValue 
              ? (sortDescending ? '↓' : '↑') 
              : '↓';
          }
        });
        
        const labelSpan = clickedOption.querySelector('span:first-child');
        const arrowSpan = clickedOption.querySelector('span:last-child');
        if (labelSpan && arrowSpan) {
          const selectedText = sortBySelected.querySelector('.dropdown-selected-text');
          if (selectedText) {
            selectedText.textContent = `${labelSpan.textContent} ${arrowSpan.textContent}`;
          } else {
            sortBySelected.textContent = `${labelSpan.textContent} ${arrowSpan.textContent}`;
          }
        }
        
        renderLegend();
        
        // Close dropdown on mobile after selection
        const customDropdown = sortOptions.closest('.custom-dropdown');
        if (customDropdown && window.matchMedia('(max-width: 60rem)').matches) {
          customDropdown.classList.remove('active');
        }
      }
    }, { passive: true });
  }

const phoneDropdownOptions = getElement('phoneDropdownOptions');

if (phoneDropdownOptions) {
  phoneDropdownOptions.addEventListener('click', (e) => {
    const clickedOption = e.target.closest('div[data-value]');
    const value = clickedOption?.dataset.value;
    if (value === 'add-custom') {
      showCustomPhoneModal();
    } else if (value && value !== currentPhonePreset) {
      updatePhoneData(value);
    }
    // Close dropdown on mobile after selection
    const container = document.querySelector('.phone-dropdown-container');
    if (container && window.matchMedia('(max-width: 60rem)').matches) {
      container.classList.remove('active');
    }
  }, { passive: true });
}

function setupPhoneDropdownToggle() {
  const container = document.querySelector('.phone-dropdown-container');
  if (!container) return;
  
  const phoneDropdown = container.querySelector('.phone-dropdown') || container.querySelector('#phoneInfo');
  if (!phoneDropdown) return;
  
  // Remove old handlers if they exist
  if (phoneDropdown._mobileToggleHandler) {
    phoneDropdown.removeEventListener('click', phoneDropdown._mobileToggleHandler);
    phoneDropdown.removeEventListener('touchend', phoneDropdown._mobileToggleHandler);
  }
  
  const toggleHandler = (e) => {
    // Only handle on mobile
    if (!window.matchMedia('(max-width: 60rem)').matches) return;
    
    e.stopPropagation();
    e.preventDefault();
    e.stopImmediatePropagation();
    
    // Close all other dropdowns first
    document.querySelectorAll('.phone-dropdown-container.active, .custom-dropdown.active').forEach(el => {
      if (el !== container) el.classList.remove('active');
    });
    
    // Toggle this dropdown
    const wasActive = container.classList.contains('active');
    container.classList.toggle('active');
    
    // Force a reflow to ensure the class change takes effect
    void container.offsetHeight;
  };
  
    phoneDropdown._mobileToggleHandler = toggleHandler;
    phoneDropdown.addEventListener('touchend', toggleHandler, { passive: false, capture: true });
    phoneDropdown.addEventListener('click', toggleHandler, { passive: false, capture: true });
}

let phoneClickOutsideHandler = null;
if (!phoneClickOutsideHandler) {
  phoneClickOutsideHandler = (e) => {
    if (window.matchMedia('(max-width: 60rem)').matches) {
      const container = document.querySelector('.phone-dropdown-container');
      if (!container) return;
      
      const phoneDropdown = container.querySelector('.phone-dropdown') || container.querySelector('#phoneInfo');
      const phoneOptions = container.querySelector('.phone-dropdown-options');
      
      // Don't close if clicking on the dropdown trigger or options
      if (phoneDropdown && (phoneDropdown.contains(e.target) || phoneDropdown === e.target)) {
        return; // Let the toggle handler handle it
      }
      
      if (phoneOptions && phoneOptions.contains(e.target)) {
        return; // Don't close when clicking options
      }
      
      // Close if clicking outside
      if (container.classList.contains('active')) {
        container.classList.remove('active');
      }
    }
  };
  // Use capture: false and delay to let toggle handler run first
  setTimeout(() => {
    document.addEventListener('click', phoneClickOutsideHandler, { passive: true, capture: false });
  }, 0);
}

function setupCustomDropdownToggle() {
  const customDropdowns = document.querySelectorAll('.custom-dropdown');
  customDropdowns.forEach(dropdown => {
    const dropdownSelected = dropdown.querySelector('.dropdown-selected');
    if (!dropdownSelected) return;
    
    // Remove old handlers if they exist
    if (dropdownSelected._mobileToggleHandler) {
      dropdownSelected.removeEventListener('click', dropdownSelected._mobileToggleHandler);
      dropdownSelected.removeEventListener('touchend', dropdownSelected._mobileToggleHandler);
    }
    
    const toggleHandler = (e) => {
      // Only handle on mobile
      if (!window.matchMedia('(max-width: 60rem)').matches) return;
      
      e.stopPropagation();
      e.preventDefault();
      e.stopImmediatePropagation();
      
      // Close all other dropdowns first
      document.querySelectorAll('.phone-dropdown-container.active, .custom-dropdown.active').forEach(el => {
        if (el !== dropdown) el.classList.remove('active');
      });
      
      // Toggle this dropdown
      dropdown.classList.toggle('active');
      
      // Force a reflow to ensure the class change takes effect
      void dropdown.offsetHeight;
    };
    
    dropdownSelected._mobileToggleHandler = toggleHandler;
    dropdownSelected.addEventListener('touchend', toggleHandler, { passive: false, capture: true });
    dropdownSelected.addEventListener('click', toggleHandler, { passive: false, capture: true });
  });
  
  // Close dropdown when clicking outside on mobile
  let customClickOutsideHandler = null;
  if (!customClickOutsideHandler) {
    customClickOutsideHandler = (e) => {
      if (window.matchMedia('(max-width: 60rem)').matches) {
        const customDropdowns = document.querySelectorAll('.custom-dropdown');
        customDropdowns.forEach(dropdown => {
          const dropdownSelected = dropdown.querySelector('.dropdown-selected');
          const dropdownOptions = dropdown.querySelector('.dropdown-options');
          
          // Don't close if clicking on the dropdown trigger or options
          if (dropdownSelected && (dropdownSelected.contains(e.target) || dropdownSelected === e.target)) {
            return; // Let the toggle handler handle it
          }
          
          if (dropdownOptions && dropdownOptions.contains(e.target)) {
            return; // Don't close when clicking options
          }
          
          // Close if clicking outside
          if (dropdown.classList.contains('active')) {
            dropdown.classList.remove('active');
          }
        });
      }
    };
    // Use capture: false and delay to let toggle handler run first
    setTimeout(() => {
      document.addEventListener('click', customClickOutsideHandler, { passive: true, capture: false });
    }, 0);
  }
}

setupCustomDropdownToggle();

let customPhoneCounter = 1;

function showCustomPhoneModal() {
  const modal = getElement('customPhoneModal');
  if (modal) {
    modal.style.display = 'block';
    const firstInput = modal.querySelector('input');
    if (firstInput) {
      setTimeout(() => firstInput.focus(), 100);
    }
  }
}

function hideCustomPhoneModal() {
  const modal = getElement('customPhoneModal');
  if (modal) {
    modal.style.display = 'none';
    const form = getElement('customPhoneForm');
    if (form) form.reset();
  }
}

function addCustomPhone(name, L, W, H) {
  const customKey = `custom_${customPhoneCounter++}`;
  const customPhone = {
    L: isNaN(parseFloat(L)) || parseFloat(L) <= 0 ? 150.0 : parseFloat(L),
    W: isNaN(parseFloat(W)) || parseFloat(W) <= 0 ? 75.0 : parseFloat(W),
    H: isNaN(parseFloat(H)) || parseFloat(H) <= 0 ? 8.0 : parseFloat(H),
    name: name,
    brand: 'Custom device'
  };

  phonePresets[customKey] = customPhone;

  const phoneDropdownOptions = getElement('phoneDropdownOptions');
  if (phoneDropdownOptions) {
    const addCustomOption = phoneDropdownOptions.querySelector('.add-custom-phone');
    if (addCustomOption) {
      const customOption = document.createElement('div');
      customOption.setAttribute('data-value', customKey);
      customOption.classList.add('phone-dropdown-item', 'custom-phone-option');
      
      const modelSpan = document.createElement('span');
      modelSpan.classList.add('phone-model');
      modelSpan.textContent = name;
      
      const brandSpan = document.createElement('span');
      brandSpan.classList.add('phone-brand');
      brandSpan.textContent = 'Custom';
      
      customOption.appendChild(modelSpan);
      customOption.appendChild(brandSpan);
      addCustomOption.parentNode.insertBefore(customOption, addCustomOption.nextSibling);
    }
  }

  currentPhoneIndex = Object.keys(phonePresets).indexOf(customKey);
  updatePhoneData(customKey);
  return customKey;
}

const customPhoneModal = getElement('customPhoneModal');
const closeCustomPhoneModal = getElement('closeCustomPhoneModal');
const cancelCustomPhone = getElement('cancelCustomPhone');
const customPhoneForm = getElement('customPhoneForm');

if (closeCustomPhoneModal) {
  closeCustomPhoneModal.addEventListener('click', hideCustomPhoneModal);
}

if (cancelCustomPhone) {
  cancelCustomPhone.addEventListener('click', hideCustomPhoneModal);
}

if (customPhoneModal) {
  customPhoneModal.addEventListener('click', (e) => {
    if (e.target === customPhoneModal || e.target.classList.contains('modal-overlay')) {
      hideCustomPhoneModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && customPhoneModal.style.display === 'block') {
      hideCustomPhoneModal();
    }
  });
}

if (customPhoneForm) {
  customPhoneForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = getElement('customPhoneName').value.trim();
    const L = getElement('customPhoneL').value;
    const W = getElement('customPhoneW').value;
    const H = getElement('customPhoneH').value;

    if (name && L && W && H) {
      addCustomPhone(name, L, W, H);
      hideCustomPhoneModal();
    }
  });
}

const prevPhoneBtn = getElement('prevPhone');
const nextPhoneBtn = getElement('nextPhone');
if (prevPhoneBtn) prevPhoneBtn.addEventListener('click', prevPhone, { passive: true });
if (nextPhoneBtn) nextPhoneBtn.addEventListener('click', nextPhone, { passive: true });

function sizeToContainer() {
  const containerRect = sceneEl.getBoundingClientRect();
  const w = containerRect.width || sceneEl.clientWidth || 300;
  const h = containerRect.height || sceneEl.clientHeight || 200;
  
  webgl.setSize(w, h, false);
  webgl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  labelRenderer.setSize(w, h);
  
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  
  const commonStyles = { width: '100%', height: '100%' };
  Object.assign(webgl.domElement.style, commonStyles, { display: 'block' });
  Object.assign(labelRenderer.domElement.style, commonStyles);
}

requestAnimationFrame(() => {
  sizeToContainer();
  resetCamera();
});

const debouncedSizeToContainer = () => {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(sizeToContainer, 16);
};

window.addEventListener('resize', debouncedSizeToContainer, { passive: true });
window.addEventListener('orientationchange', debouncedSizeToContainer, { passive: true });
if (window.ResizeObserver) {
  const resizeObserver = new ResizeObserver((entries) => {
    if (entries.length > 0 && entries[0].target === sceneEl) {
      debouncedSizeToContainer();
    }
  });
  resizeObserver.observe(sceneEl);
}

try {
const zoomMediaQuery = window.matchMedia('(min-resolution: 1dppx)');
  const listener = zoomMediaQuery.addEventListener || zoomMediaQuery.addListener;
  if (listener) {
    listener.call(zoomMediaQuery, 'change', debouncedSizeToContainer);
  }
} catch (error) {
  // Silently handle media query errors
}

webgl.setAnimationLoop(() => {
  controls.update();
  webgl.render(scene, camera);
  labelRenderer.render(scene, camera);
});

} catch (error) {
  if (sceneEl) {
    sceneEl.innerHTML = '<div style="color: #ff6b6b; padding: 20px; text-align: center;"><h3>Error Loading 3D Scene</h3><p>Please refresh the page to try again.</p></div>';
  }
}
