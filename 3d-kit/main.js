import * as THREE from './three.module.js';
import { OrbitControls } from './OrbitControls.js';
import { GLTFLoader } from './GLTFLoader.js';

const models = [
  {id:'hero',name:'けんし',description:'冒険ゲームのプレイヤーキャラクター'},
  {id:'slime',name:'スライム',description:'色や形を変えて使えるモンスター'},
  {id:'tree',name:'木',description:'森や草原に置ける木'},
  {id:'rock',name:'岩',description:'道やダンジョンに置ける岩'},
  {id:'coin',name:'コイン',description:'集めるアイテムや報酬'},
  {id:'portal',name:'ワープゲート',description:'次のマップへ進むゲート'},
  {id:'taxi',name:'タクシー',description:'まちのりタクシーの立体モデル'},
  {id:'house',name:'家',description:'村の建物のベース'},
  {id:'chest',name:'宝箱',description:'開けるとアイテムが出る宝箱'},
  {id:'sword',name:'剣',description:'強化していく武器'},
];

const stage = document.getElementById('stage');
const status = document.getElementById('status');
const picker = document.getElementById('modelPicker');
const gallery = document.getElementById('gallery');
const download = document.getElementById('downloadModel');
const description = document.getElementById('modelDescription');
const spinToggle = document.getElementById('spinToggle');

for (const model of models) {
  picker.add(new Option(model.name, model.id));
  const chip = document.createElement('button');
  chip.className = 'chip';
  chip.type = 'button';
  chip.dataset.model = model.id;
  chip.textContent = model.name;
  chip.addEventListener('click', () => selectModel(model.id));
  gallery.append(chip);
}

const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fc9d4');
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
camera.position.set(4.1, 3.1, 5.3);
const renderer = new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
stage.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight('#e8f7ff','#6c7555',2.15));
const sun = new THREE.DirectionalLight('#fff3cf',3.0);
sun.position.set(-4,8,5);
scene.add(sun);
const ground = new THREE.Mesh(new THREE.CircleGeometry(6,48),new THREE.MeshStandardMaterial({color:'#9eae78',roughness:1}));
ground.rotation.x = -Math.PI/2;
ground.position.y = -0.035;
scene.add(ground);
const grid = new THREE.GridHelper(12,24,'#53694e','#71815f');
grid.position.y = -0.02;
grid.material.transparent = true;
grid.material.opacity = 0.23;
scene.add(grid);

const controls = new OrbitControls(camera,renderer.domElement);
controls.target.set(0,0.95,0);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 2.4;
controls.maxDistance = 10;
controls.maxPolarAngle = Math.PI * 0.49;
controls.autoRotate = true;
controls.autoRotateSpeed = 1.15;

const loader = new GLTFLoader();
const displayRoot = new THREE.Group();
scene.add(displayRoot);
let activeModel = null;
let loadToken = 0;

function fit(model) {
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const longest = Math.max(size.x,size.y,size.z) || 1;
  model.scale.setScalar(2.35 / longest);
  const scaled = new THREE.Box3().setFromObject(model);
  const scaledCenter = scaled.getCenter(new THREE.Vector3());
  model.position.x -= scaledCenter.x;
  model.position.z -= scaledCenter.z;
  model.position.y -= scaled.min.y;
  controls.target.set(0,Math.max(.45,(scaled.max.y-scaled.min.y)*.48),0);
}

function selectModel(id) {
  const model = models.find(item => item.id === id) || models[0];
  const token = ++loadToken;
  picker.value = model.id;
  download.href = `./model-${model.id}.glb`;
  download.download = `model-${model.id}.glb`;
  description.textContent = model.description;
  for (const chip of gallery.children) chip.classList.toggle('active',chip.dataset.model === model.id);
  status.textContent = `${model.name} を読み込み中…`;
  loader.load(`./model-${model.id}.glb`,gltf => {
    if (token !== loadToken) return;
    if (activeModel) {
      displayRoot.remove(activeModel);
      activeModel.traverse(node => {
        if (node.geometry) node.geometry.dispose();
        if (node.material) for (const material of (Array.isArray(node.material)?node.material:[node.material])) material.dispose();
      });
    }
    activeModel = gltf.scene;
    fit(activeModel);
    displayRoot.add(activeModel);
    status.textContent = `${model.name} ・ GLB`;
  },undefined,error => {
    if (token === loadToken) status.textContent = `読み込みに失敗: ${error.message}`;
  });
}

picker.addEventListener('change',() => selectModel(picker.value));
spinToggle.addEventListener('click',() => {
  controls.autoRotate = !controls.autoRotate;
  spinToggle.textContent = controls.autoRotate ? '⏸ 回転を止める' : '▶ 自動で回す';
});

function resize() {
  const width = Math.max(1,stage.clientWidth);
  const height = Math.max(1,stage.clientHeight);
  renderer.setSize(width,height,false);
  camera.aspect = width/height;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);
resize();

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene,camera);
}
selectModel('hero');
animate();
