import * as THREE from 'https://esm.sh/three@0.158.0';
import { OrbitControls } from 'https://esm.sh/three@0.158.0/examples/jsm/controls/OrbitControls';
import { CSS2DRenderer, CSS2DObject } from 'https://esm.sh/three@0.158.0/examples/jsm/renderers/CSS2DRenderer';
import { TransformControls } from 'https://esm.sh/three@0.158.0/examples/jsm/controls/TransformControls';
import { GLTFLoader } from 'https://esm.sh/three@0.158.0/examples/jsm/loaders/GLTFLoader';

try {

let products = [];

// Embedded CSV data (fallback for file:// protocol)
const EMBEDDED_CSV_DATA = `brand-name,product-name,L,W,H,mAh
WEKOME,WP‑289,103.0,65.0,19.8,10000
WEKOME,WP‑331,105.0,67.0,19.0,10000
WEKOME,WP‑257,128.5,67.8,17.0,10000
WEKOME,WP‑83,102.0,68.7,12.7,5000
WEKOME,WP‑58,103.0,66.0,9.5,5000
WEKOME,WP‑80,102.0,65.0,11.0,5000
WEKOME,WP‑38,120.1,67.0,22.0,20000
WEKOME,WP‑67,105.0,65.7,15.2,10000`;

// Data source configuration
const DATA_CONFIG = {
  sheetsId: '1ybkqmETU1bS8agLSlLA5-t_jrCpcQv6dfQrJFeP4CNs',
  sheetsRange: 'Sheet1!A:F',
  fallbackCsvUrl: './products.csv'
};

let nextId = 1;

function loadFromEmbeddedCSV(csvText) {
  try {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    
    const data = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const item = {};
      
      headers.forEach((header, index) => {
        const value = values[index];
        if (header === 'L' || header === 'W' || header === 'H' || header === 'mAh') {
          const parsed = parseFloat(value);
          item[header] = isNaN(parsed) || parsed <= 0 ? (header === 'mAh' ? 10000 : (header === 'H' ? 15.0 : (header === 'W' ? 65.0 : 103.0))) : parsed;
        } else if (header === 'brand-name') {
          item.brand = value;
        } else if (header === 'product-name') {
          item.model = value;
        } else if (header !== 'color') {
          item[header] = value;
        }
      });
      
      // Skip items with empty or '-' model names
      if (!item.model || item.model.trim() === '' || item.model.trim() === '-') {
        continue;
      }
      
      item.id = nextId++;
      data.push(item);
    }
    
    return data;
  } catch (error) {
    console.error('Error parsing embedded CSV:', error);
    throw error;
  }
}

async function loadFromCSV(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    
    const csvText = await response.text();
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    
    const data = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const item = {};
      
      headers.forEach((header, index) => {
        const value = values[index];
        if (header === 'L' || header === 'W' || header === 'H' || header === 'mAh') {
          const parsed = parseFloat(value);
          item[header] = isNaN(parsed) || parsed <= 0 ? (header === 'mAh' ? 10000 : (header === 'H' ? 15.0 : (header === 'W' ? 65.0 : 103.0))) : parsed;
        } else if (header === 'brand-name') {
          item.brand = value;
        } else if (header === 'product-name') {
          item.model = value;
        } else if (header !== 'color') {
          item[header] = value;
        }
      });
      
      // Skip items with empty or '-' model names
      if (!item.model || item.model.trim() === '' || item.model.trim() === '-') {
        continue;
      }
      
      item.id = nextId++;
      data.push(item);
    }
    
    return data;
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
      headers: {
        'Accept': 'text/csv,text/plain,*/*'
      }
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Google Sheets error response:', errorText);
      throw new Error(`HTTP ${response.status}: ${response.statusText} - ${errorText}`);
    }
    
    const csvText = await response.text();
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
        } else if (header === 'brand-name' || header === 'Brand' || header === 'brand' || index === 0) {
          item.brand = value;
        } else if (header === 'product-name' || header === 'Product' || header === 'product' || header === 'Model' || header === 'model' || index === 1) {
          item.model = value;
        } else if (header !== 'color') {
          item[header] = value;
        }
      });
      
      // Skip items with empty or '-' model names
      if (!item.model || item.model.trim() === '' || item.model.trim() === '-') {
        continue;
      }
      
      item.id = nextId++;
      data.push(item);
    }
    
    return data;
  } catch (error) {
    console.error('Error loading Google Sheets:', error);
    throw error;
  }
}

async function loadProductData() {
  
  let loadedProducts = [];
  let dataSource = 'unknown';
  
  const isFileProtocol = window.location.protocol === 'file:';
  
  // Try Google Sheets first
  if (!isFileProtocol && DATA_CONFIG.sheetsId && DATA_CONFIG.sheetsId.trim() !== '' && DATA_CONFIG.sheetsId !== 'YOUR_GOOGLE_SHEET_ID_HERE') {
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
  } else if (isFileProtocol) {
    // Running from file:// - skip Google Sheets due to CORS, try CSV then embedded
    try {
      loadedProducts = await loadFromCSV(DATA_CONFIG.fallbackCsvUrl);
      dataSource = 'CSV';
    } catch (csvError) {
      
      loadedProducts = loadFromEmbeddedCSV(EMBEDDED_CSV_DATA);
      dataSource = 'Embedded CSV';
    }
  } else {
    // No Google Sheets ID configured, try CSV first, then embedded
    try {
      loadedProducts = await loadFromCSV(DATA_CONFIG.fallbackCsvUrl);
      dataSource = 'CSV';
    } catch (csvError) {
      
      loadedProducts = loadFromEmbeddedCSV(EMBEDDED_CSV_DATA);
      dataSource = 'Embedded CSV';
    }
  }
  
  // Store all database products for selection (before filtering)
  allDatabaseProducts = [...loadedProducts];
  if (loadedProducts.length > 0) {
    products = [{ ...loadedProducts[0], id: nextId++, color: getNextAvailableColor() }];
  } else {
    products = [];
  }
  
  // Update nextId for new products
  if (products.length > 0) {
    nextId = Math.max(...products.map(p => p.id)) + 1;
  }
  
  // Update UI to show data source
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

// Phone presets for size comparison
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

// Generate phone dropdown options dynamically from phonePresets
function initializePhoneDropdown() {
  const phoneDropdownOptions = getElement('phoneDropdownOptions');
  if (!phoneDropdownOptions) return;
  
  const fragment = document.createDocumentFragment();
  
  // Add "Add Custom Phone" option first
  const addCustomDiv = document.createElement('div');
  addCustomDiv.setAttribute('data-value', 'add-custom');
  addCustomDiv.className = 'add-custom-phone';
  addCustomDiv.textContent = '+ Add Custom Phone';
  fragment.appendChild(addCustomDiv);
  
  // Generate phone options from phonePresets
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

  hemi = new THREE.HemisphereLight(0xffffff, 0x111313, 0.7);
  scene.add(hemi);
  dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(40, 80, 60);
  scene.add(dir);

  const groundGeo = new THREE.PlaneGeometry(500, 500);
  const groundMat = new THREE.MeshStandardMaterial({ 
    color: getCSSColor('--ground'), 
    metalness: 0.1, roughness: 0.95, side: THREE.DoubleSide 
  });
  ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const gridPrimary = getCSSColor('--grid-primary');
  const gridSecondary = getCSSColor('--grid-secondary');
  grid = new THREE.GridHelper(300, 30, gridPrimary, gridSecondary);
  (Array.isArray(grid.material) ? grid.material : [grid.material]).forEach(m => {
    m.opacity = 0.25;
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
  camera.position.set(-15, 25, 35);
  controls.target.set(0, 8, 0);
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
    
    // Traverse the model to ensure materials are set up correctly
    model.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(mat => {
              mat.side = THREE.DoubleSide;
            });
          } else {
            child.material.side = THREE.DoubleSide;
          }
        }
      }
    });
    
    // Calculate bounding box to understand model size
    const bbox = new THREE.Box3().setFromObject(model);
    const modelSize = new THREE.Vector3();
    bbox.getSize(modelSize);
    
    // Scale banana to approximately 180mm length
    const targetLength = 180; // mm
    const scaleFactorX = (targetLength / modelSize.x) * scale;
    
    // Apply uniform scaling
    model.scale.set(scaleFactorX, scaleFactorX, scaleFactorX);
    
    // Position banana 200mm away on X-axis
    model.position.set(200 * scale, 0, 0);
    
    // Rotate banana to lay horizontally
    model.rotation.z = Math.PI / 2;
    
    bananaGroup = new THREE.Group();
    bananaGroup.add(model);
    
    // Add label
    const bananaLabel = makeLabel('Banana', '180 × 35 × 35 mm (For scale)');
    bananaLabel.position.set(200 * scale, 10 * scale, 0);
    bananaGroup.add(bananaLabel);
    
    scene.add(bananaGroup);
    
    // Handle label visibility
    const toggleLabels = getElement('toggleLabels');
    const labelsVisible = toggleLabels ? toggleLabels.checked : true;
    bananaLabel.visible = labelsVisible;
    bananaLabel.element?.style.setProperty('display', labelsVisible ? 'block' : 'none');
    
  } catch (error) {
    console.error('Failed to load banana model:', error);
  }
}

// Smart rotation snapping with Shift or Ctrl key
let snapPressed = false;

function updateRotationSnap() {
  if (snapPressed && transformControls.mode === 'rotate') {
    transformControls.setRotationSnap(THREE.MathUtils.degToRad(15)); // 15 degrees
  } else {
    transformControls.setRotationSnap(null); // No snapping
  }
}

// Efficient key tracking - only when transform controls are active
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

// Add listeners only when transform controls are visible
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
  if (preset) {
    currentPhonePreset = presetKey;
    currentPhoneIndex = Object.keys(phonePresets).indexOf(presetKey);
    
    // Clear phoneData and copy all properties from preset
    Object.keys(phoneData).forEach(key => delete phoneData[key]);
    Object.assign(phoneData, preset);
    phoneData.color = '#d0d4d8';
    
    // Update the UI info display
    const phoneInfo = getElement('phoneInfo');
    if (phoneInfo) {
      const phoneName = phoneInfo.querySelector('.phone-name');
      const phoneBrand = phoneInfo.querySelector('.phone-brand');
      const dimensionValues = phoneInfo.querySelectorAll('.dimension-value');
      
      if (phoneName) phoneName.textContent = preset.name;
      if (phoneBrand) phoneBrand.textContent = preset.brand;
      if (dimensionValues.length >= 3) {
        dimensionValues[0].textContent = preset.L;
        dimensionValues[1].textContent = preset.W;
        dimensionValues[2].textContent = preset.H;
      }
      
      // Update phone swatch dimensions dynamically
      updatePhoneSwatch(preset.L, preset.W);
    }
    
    // Rebuild the 3D model if it exists
    if (products.length > 0) {
      buildCurrentModel();
    }
  }
}

// Phone navigation functionality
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

// Store transform state to persist across model changes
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

async function buildCurrentModel() {
  if (currentGroup) {
    // Save current transform state before clearing
    persistentTransform.position.x = currentGroup.position.x;
    persistentTransform.position.y = currentGroup.position.y;
    persistentTransform.position.z = currentGroup.position.z;
    persistentTransform.rotation.x = currentGroup.rotation.x;
    persistentTransform.rotation.y = currentGroup.rotation.y;
    persistentTransform.rotation.z = currentGroup.rotation.z;
    persistentTransform.scale.x = currentGroup.scale.x;
    persistentTransform.scale.y = currentGroup.scale.y;
    persistentTransform.scale.z = currentGroup.scale.z;
    
    currentGroup.children.forEach(child => {
      if (child.isCSS2DObject && child.element) {
        child.element.remove();
      }
      if (child.geometry && !geometryCache.has(child.userData?.geometryKey)) {
        child.geometry.dispose();
      }
      if (child.material && !materialCache.has(child.userData?.materialKey)) {
        if (Array.isArray(child.material)) {
          child.material.forEach(mat => mat.dispose());
        } else {
          child.material.dispose();
        }
      }
    });
    scene.remove(currentGroup);
  }
  
  if (phoneGroup) {
    phoneGroup.children.forEach(child => {
      if (child.isCSS2DObject && child.element) {
        child.element.remove();
      }
    });
    scene.remove(phoneGroup);
  }

  if (bananaGroup) {
    bananaGroup.children.forEach(child => {
      if (child.isCSS2DObject && child.element) {
        child.element.remove();
      }
    });
    scene.remove(bananaGroup);
  }

  if (products.length === 0 || currentModelIndex >= products.length) {
    currentGroup = null;
    phoneGroup = null;
    bananaGroup = null;
    return;
  }

  const p = products[currentModelIndex];
  
  const phoneHeight = phoneData.H * scale;
  phoneGroup = new THREE.Group();

  // Box geometry for phones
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
  phoneLabel.position.set(0, -phoneHeight - 2, 0);
  phoneGroup.add(phoneLabel);

  scene.add(phoneGroup);
  const togglePhone = getElement('togglePhone');
  phoneGroup.visible = togglePhone ? togglePhone.checked : true;

  // Update grid position to offset by phone height
  updateGridPosition();

  // Create banana if enabled
  const toggleBanana = getElement('toggleBanana');
  if (toggleBanana && toggleBanana.checked) {
    await createBanana();
  }

  const height = p.H * scale;
  const geomKey = `powerbank_${p.W}_${p.H}_${p.L}`;
  const geom = getOrCreateGeometry(geomKey, () => {
    // Validate product dimensions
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

  currentGroup = new THREE.Group();
  currentGroup.add(mesh);

  const label = makeLabel(p.model, `${p.L.toFixed(1)} × ${p.W.toFixed(1)} × ${p.H.toFixed(1)} mm (L×W×H)`);
  label.position.set(0, height + 2, 0);
  currentGroup.add(label);
  const toggleLabels = getElement('toggleLabels');
  const labelsVisible = toggleLabels ? toggleLabels.checked : true;
  label.visible = labelsVisible;
  phoneLabel.visible = labelsVisible;
  label.element?.style.setProperty('display', labelsVisible ? 'block' : 'none');
  phoneLabel.element?.style.setProperty('display', labelsVisible ? 'block' : 'none');

  // Restore persistent transform state
  currentGroup.position.set(persistentTransform.position.x, persistentTransform.position.y, persistentTransform.position.z);
  currentGroup.rotation.set(persistentTransform.rotation.x, persistentTransform.rotation.y, persistentTransform.rotation.z);
  currentGroup.scale.set(persistentTransform.scale.x, persistentTransform.scale.y, persistentTransform.scale.z);
  scene.add(currentGroup);
  
  const toggleTransform = getElement('toggleTransform');
  if (toggleTransform && toggleTransform.checked) {
    transformControls.attach(currentGroup);
    transformControls.visible = true;
    enableShiftTracking();
  }
  
  renderLegend();
}

function getSortedProducts() {
  return [...products].sort((a, b) => {
    const aVal = a[currentSortValue];
    const bVal = b[currentSortValue];
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return sortDescending ? bVal - aVal : aVal - bVal;
    }
    return sortDescending ? 
      String(bVal).localeCompare(String(aVal)) : 
      String(aVal).localeCompare(String(bVal));
  });
}

function getSortedDatabaseProducts() {
  return [...allDatabaseProducts].sort((a, b) => {
    const aVal = a[currentSortValue];
    const bVal = b[currentSortValue];
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return sortDescending ? bVal - aVal : aVal - bVal;
    }
    return sortDescending ? 
      String(bVal).localeCompare(String(aVal)) : 
      String(aVal).localeCompare(String(bVal));
  });
}

function nextModel() {
  if (allDatabaseProducts.length === 0) return;
  
  // Get sorted database products according to current sort settings
  const sortedDatabaseProducts = getSortedDatabaseProducts();
  
  // Find current product in sorted database
  const currentProduct = products.length > 0 ? products[currentModelIndex] : null;
  if (!currentProduct) return;
  
  const currentDbIndex = sortedDatabaseProducts.findIndex(p => 
    p.brand === currentProduct.brand && 
    p.model === currentProduct.model &&
    Math.abs(p.L - currentProduct.L) < 0.01 &&
    Math.abs(p.W - currentProduct.W) < 0.01 &&
    Math.abs(p.H - currentProduct.H) < 0.01
  );
  
  const nextDbIndex = (currentDbIndex + 1) % sortedDatabaseProducts.length;
  const nextProduct = sortedDatabaseProducts[nextDbIndex];
  
  // Replace current product with next one
  products[currentModelIndex] = { ...nextProduct, id: nextId++, color: getNextAvailableColor() };
  buildCurrentModel();
  renderLegend();
}

function prevModel() {
  if (allDatabaseProducts.length === 0) return;
  
  // Get sorted database products according to current sort settings
  const sortedDatabaseProducts = getSortedDatabaseProducts();
  
  // Find current product in sorted database
  const currentProduct = products.length > 0 ? products[currentModelIndex] : null;
  if (!currentProduct) return;
  
  const currentDbIndex = sortedDatabaseProducts.findIndex(p => 
    p.brand === currentProduct.brand && 
    p.model === currentProduct.model &&
    Math.abs(p.L - currentProduct.L) < 0.01 &&
    Math.abs(p.W - currentProduct.W) < 0.01 &&
    Math.abs(p.H - currentProduct.H) < 0.01
  );
  
  const prevDbIndex = (currentDbIndex - 1 + sortedDatabaseProducts.length) % sortedDatabaseProducts.length;
  const prevProduct = sortedDatabaseProducts[prevDbIndex];
  
  // Replace current product with previous one
  products[currentModelIndex] = { ...prevProduct, id: nextId++, color: getNextAvailableColor() };
  buildCurrentModel();
  renderLegend();
}

function resetModelPosition() {
  if (currentGroup) {
    currentGroup.position.set(0, 0, 0);
    currentGroup.rotation.set(0, 0, 0);
    currentGroup.scale.set(1, 1, 1);
    
    // Reset persistent transform state
    persistentTransform.position.x = 0;
    persistentTransform.position.y = 0;
    persistentTransform.position.z = 0;
    persistentTransform.rotation.x = 0;
    persistentTransform.rotation.y = 0;
    persistentTransform.rotation.z = 0;
    persistentTransform.scale.x = 1;
    persistentTransform.scale.y = 1;
    persistentTransform.scale.z = 1;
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
     const sceneEl = getElement('scene');
     sceneEl.innerHTML = '<div style="color: #7aa2ff; padding: 20px; text-align: center;"><h3>No Products Selected</h3><p>Use the dropdown to add power banks from the database.</p></div>';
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

// Tab switching functionality
function switchTab(tabName) {
  currentTab = tabName;
  
  // Update tab buttons
  document.querySelectorAll('.legend-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.tab === tabName);
  });
  
  // Update tab content
  document.querySelectorAll('.legend-tab-content').forEach(content => {
    content.classList.toggle('active', content.id === `legend-${tabName}`);
    content.style.display = content.id === `legend-${tabName}` ? 'block' : 'none';
  });
}

  // Add tab click listeners
  document.querySelectorAll('.legend-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      switchTab(tab.dataset.tab);
    });
  });

// Toggle pin status
function togglePin(productId) {
  if (pinnedProducts.has(productId)) {
    pinnedProducts.delete(productId);
  } else {
    pinnedProducts.add(productId);
  }
  renderLegend();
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
    
    const selectedOriginalIds = new Set(
      products.map(legendProduct => {
        const originalProduct = allDatabaseProducts.find(dbProduct => 
          dbProduct.brand === legendProduct.brand && 
          dbProduct.model === legendProduct.model &&
          Math.abs(dbProduct.L - legendProduct.L) < 0.01 &&
          Math.abs(dbProduct.W - legendProduct.W) < 0.01 &&
          Math.abs(dbProduct.H - legendProduct.H) < 0.01
        );
        return originalProduct?.id;
      }).filter(Boolean)
    );
    
    
    // Sort all database products according to current sort settings
    const sortedDatabaseProducts = [...allDatabaseProducts].sort((a, b) => {
      const aVal = a[currentSortValue];
      const bVal = b[currentSortValue];
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDescending ? bVal - aVal : aVal - bVal;
      }
      return sortDescending ? 
        String(bVal).localeCompare(String(aVal)) : 
        String(aVal).localeCompare(String(bVal));
    });
    
    // Add all available database products as individual legend-items
    sortedDatabaseProducts.forEach(p => {
      const isPinned = pinnedProducts.has(p.id);
      
      // Check if this is the current active product
      const currentProduct = products.length > 0 ? products[currentModelIndex] : null;
      const isCurrentProduct = currentProduct && 
        currentProduct.brand === p.brand && 
        currentProduct.model === p.model &&
        Math.abs(currentProduct.L - p.L) < 0.01 &&
        Math.abs(currentProduct.W - p.W) < 0.01 &&
        Math.abs(currentProduct.H - p.H) < 0.01;
      
      const li = document.createElement('li');
      li.className = 'legend-item';
      li.dataset.productId = p.id;
      
      // Add classes for styling
      if (isPinned) {
        li.classList.add('pinned');
      }
      if (isCurrentProduct) {
        li.classList.add('selected');
      }
      
      // Simple view (similar to phone-dropdown-item)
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
  
  // Sort and render products in "All" tab
  let sortedProducts = [...products];
  
    sortedProducts.sort((a, b) => {
    const aVal = a[currentSortValue];
    const bVal = b[currentSortValue];
    if (typeof aVal === 'number' && typeof bVal === 'number') {
      return sortDescending ? bVal - aVal : aVal - bVal;
    }
    return sortDescending ? 
      String(bVal).localeCompare(String(aVal)) : 
      String(aVal).localeCompare(String(bVal));
  });
  
  // Add empty state message if no products in scene
  if (sortedProducts.length === 0 && allDatabaseProducts.length > 0) {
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
  
  // Add pinned products to the pinned tab
  if (pinnedProducts.size > 0) {
    // Sort pinned products according to current sort settings
    const sortedPinnedProducts = [...allDatabaseProducts]
      .filter(p => pinnedProducts.has(p.id))
      .sort((a, b) => {
        const aVal = a[currentSortValue];
        const bVal = b[currentSortValue];
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          return sortDescending ? bVal - aVal : aVal - bVal;
        }
        return sortDescending ? 
          String(bVal).localeCompare(String(aVal)) : 
          String(aVal).localeCompare(String(bVal));
      });
    
    sortedPinnedProducts.forEach(p => {
      // Check if this is the current active product
      const currentProduct = products.length > 0 ? products[currentModelIndex] : null;
      const isCurrentProduct = currentProduct && 
        currentProduct.brand === p.brand && 
        currentProduct.model === p.model &&
        Math.abs(currentProduct.L - p.L) < 0.01 &&
        Math.abs(currentProduct.W - p.W) < 0.01 &&
        Math.abs(currentProduct.H - p.H) < 0.01;
      
      const li = document.createElement('li');
      li.className = 'legend-item pinned';
      li.dataset.productId = p.id;
      
      if (isCurrentProduct) {
        li.classList.add('selected');
      }
        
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
        <div>No pinned power banks</div>
        <div style="font-size: 10px; margin-top: 4px;">Pin items from the "All" tab to save them here</div>
      </div>
    `;
    pinnedFragment.appendChild(emptyPinnedMessage);
  }
    
  if (legendAll) legendAll.appendChild(allFragment);
  if (legendPinned) legendPinned.appendChild(pinnedFragment);
  
  // Set up delegated event listeners (only once)
  setupLegendEventDelegation();
}

// Event delegation for legend items (optimized - single listener per container)
let legendEventDelegationSetup = false;
function setupLegendEventDelegation() {
  if (legendEventDelegationSetup) return;
  legendEventDelegationSetup = true;
  
  // Delegated click handler for legend items in "All" tab
  if (legendAll) {
    legendAll.addEventListener('click', (e) => {
      const legendItem = e.target.closest('.legend-item');
      if (!legendItem) return;
      
      // Handle pin toggle
      if (e.target.closest('.legend-pin')) {
        e.stopPropagation();
        const productId = parseInt(legendItem.dataset.productId);
        if (!isNaN(productId)) {
          togglePin(productId);
        }
        return;
      }
      
      // Handle item selection
      if (!legendItem.classList.contains('selected')) {
        legendAll.querySelectorAll('.legend-item.selected').forEach(item => {
          item.classList.remove('selected');
        });
        legendItem.classList.add('selected');
      }
    }, { passive: true });
  }
  
  // Delegated click handler for legend items in "Pinned" tab
  if (legendPinned) {
    legendPinned.addEventListener('click', (e) => {
      const legendItem = e.target.closest('.legend-item');
      if (!legendItem) return;
      
      // Handle pin toggle
      if (e.target.closest('.legend-pin')) {
        e.stopPropagation();
        const productId = parseInt(legendItem.dataset.productId);
        if (!isNaN(productId)) {
          togglePin(productId);
        }
        return;
      }
      
      // Handle item selection
      if (!legendItem.classList.contains('selected')) {
        legendPinned.querySelectorAll('.legend-item.selected').forEach(item => {
          item.classList.remove('selected');
        });
        legendItem.classList.add('selected');
      }
    }, { passive: true });
  }
}


function syncInitialStates() {
  const scaleInput = getElement('scale');
  const scaleVal = getElement('scaleVal');
  scale = parseFloat(scaleInput.value);
  scaleVal.textContent = scale.toFixed(3);
  
  const gridVisible = getElement('toggleGrid').checked;
  grid.visible = gridVisible;
  ground.visible = gridVisible;
  axes.visible = getElement('toggleAxes').checked;
  
  // Initialize grid position based on phone height
  updateGridPosition();
  
  // Initialize phone swatch with current preset
  const currentPreset = phonePresets[currentPhonePreset];
  if (currentPreset) {
    updatePhoneSwatch(currentPreset.L, currentPreset.W);
  }
}

async function initializeApp() {
  // Initialize Three.js first
  initializeThreeJS();
  
  // Initialize phone dropdown
  initializePhoneDropdown();
  
  try {
    sceneEl.innerHTML = '<div style="color: #7aa2ff; padding: 20px; text-align: center;"><h3>Loading Products...</h3><p>Trying Google Sheets first, CSV fallback if needed...</p></div>';
    
    await loadProductData();
    
    sceneEl.innerHTML = '';
    sceneEl.appendChild(webgl.domElement);
    sceneEl.appendChild(labelRenderer.domElement);
    
syncInitialStates();
    renderLegend();
    if (products.length > 0) {
buildCurrentModel();
    } else {
      sceneEl.innerHTML = '<div style="color: #7aa2ff; padding: 20px; text-align: center;"><h3>Ready to Start</h3><p>Use the dropdown above to add power banks from the database.</p></div>';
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
  
  // Initialize event listeners after everything is set up
  initializeEventListeners();
}

// Wait for DOM to be ready before initializing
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
      transformControls.setMode('translate');
      updateRotationSnap();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      transformControls.setMode('rotate');
      updateRotationSnap();
    } else if (e.key === 's' || e.key === 'S') {
      e.preventDefault();
      transformControls.setMode('scale');
      updateRotationSnap();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      const toggleTransform = getElement('toggleTransform');
      if (toggleTransform) toggleTransform.checked = false;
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
scaleInput.addEventListener('input', () => {
  const newScale = parseFloat(scaleInput.value);
  scaleVal.textContent = newScale.toFixed(3);
  
  clearTimeout(scaleUpdateTimeout);
  scaleUpdateTimeout = setTimeout(() => {
    scale = newScale;
  buildCurrentModel();
  }, 100);
});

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

const toggleAxes = getElement('toggleAxes');
if (toggleAxes) {
  toggleAxes.addEventListener('change', (e) => {
    axes.visible = e.target.checked;
  }, { passive: true });
}

const toggleTransform = getElement('toggleTransform');
if (toggleTransform) {
  toggleTransform.addEventListener('change', (e) => {
    if (e.target.checked && currentGroup) {
      transformControls.attach(currentGroup);
      transformControls.visible = true;
      enableShiftTracking();
    } else {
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
    const displayValue = visible ? 'block' : 'none';
    
    if (currentGroup) {
      currentGroup.children.forEach(c => {
        if (c.isCSS2DObject) {
          c.visible = visible;
          if (c.element) {
            c.element.style.display = displayValue;
          }
        }
      });
    }
    if (phoneGroup) {
      phoneGroup.children.forEach(c => {
        if (c.isCSS2DObject) {
          c.visible = visible;
          if (c.element) {
            c.element.style.display = displayValue;
          }
        }
      });
    }
    if (bananaGroup) {
      bananaGroup.children.forEach(c => {
        if (c.isCSS2DObject) {
          c.visible = visible;
          if (c.element) {
            c.element.style.display = displayValue;
          }
        }
      });
    }
  }, { passive: true });
}

const toggleBanana = getElement('toggleBanana');
if (toggleBanana) {
  toggleBanana.addEventListener('change', (e) => {
    if (e.target.checked) {
      // Create banana if it doesn't exist
      if (!bananaGroup) {
        createBanana();
      } else {
        bananaGroup.visible = true;
      }
    } else {
      // Hide banana
      if (bananaGroup) {
        bananaGroup.visible = false;
      }
    }
  }, { passive: true });
}

  // Sort functionality
  const sortBySelected = getElement('sortBy');
  const sortOptions = getElement('sortOptions');

  if (sortBySelected && sortOptions) {
    // Sort options are now activated by hover (CSS), just handle the selection
    sortOptions.addEventListener('click', (e) => {
      const clickedOption = e.target.closest('div[data-value]');
      const value = clickedOption?.dataset.value;
      
      if (value) {
        // If clicking the same dimension, toggle the sort order
        if (currentSortValue === value) {
          sortDescending = !sortDescending;
        } else {
          // If clicking a different dimension, switch to it with descending order
          currentSortValue = value;
          sortDescending = true;
          
          // Remove previous selected class and add to new option
          sortOptions.querySelector('.selected')?.classList.remove('selected');
          clickedOption.classList.add('selected');
        }
        
        // Update all arrow displays
        const allOptions = sortOptions.querySelectorAll('div[data-value]');
        allOptions.forEach(option => {
          const optionValue = option.dataset.value;
          const arrowSpan = option.querySelector('span:last-child');
          if (arrowSpan) {
            if (optionValue === currentSortValue) {
              arrowSpan.textContent = sortDescending ? '↓' : '↑';
      } else {
              arrowSpan.textContent = '↓'; // Default to descending for non-selected
            }
          }
        });
        
        // Update displayed text
        const labelSpan = clickedOption.querySelector('span:first-child');
        const arrowSpan = clickedOption.querySelector('span:last-child');
        if (labelSpan && arrowSpan) {
          sortBySelected.textContent = `${labelSpan.textContent} ${arrowSpan.textContent}`;
        }
        
      renderLegend();
      }
    }, { passive: true });
  }

// Phone selector dropdown functionality  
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
  }, { passive: true });
}

// Custom phone functionality
let customPhoneCounter = 1;

function showCustomPhoneModal() {
  const modal = getElement('customPhoneModal');
  if (modal) {
    modal.style.display = 'block';
    // Focus the first input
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
    // Clear form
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

  // Add to phonePresets
  phonePresets[customKey] = customPhone;

  // Add to dropdown
  const phoneDropdownOptions = getElement('phoneDropdownOptions');
  if (phoneDropdownOptions) {
    // Add after the "Add Custom Phone" option (first child)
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

  // Select the new custom phone
  currentPhoneIndex = Object.keys(phonePresets).indexOf(customKey);
  updatePhoneData(customKey);

  return customKey;
}

// Modal event listeners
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
  // Close modal when clicking overlay
  customPhoneModal.addEventListener('click', (e) => {
    if (e.target === customPhoneModal || e.target.classList.contains('modal-overlay')) {
      hideCustomPhoneModal();
    }
  });

  // Close modal on Escape key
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

// Phone navigation event listeners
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
  
  // Set styles more efficiently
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
  // Start the animation loop
  webgl.setAnimationLoop(() => {
    controls.update();
    webgl.render(scene, camera);
    labelRenderer.render(scene, camera);
  });
}

} catch (error) {
  if (sceneEl) {
    sceneEl.innerHTML = '<div style="color: #ff6b6b; padding: 20px; text-align: center;"><h3>Error Loading 3D Scene</h3><p>Please refresh the page to try again.</p></div>';
  }
}
