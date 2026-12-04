
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';

// ==========================================
// 1. 场景
// ==========================================
// 1. 获取进度条 DOM 元素
const loadingScreen = document.getElementById('loading-screen');
const progressBar = document.getElementById('progress-bar');
const progressPercent = document.getElementById('progress-percent');

// 2. 创建 LoadingManager (加载管理器)
const manager = new THREE.LoadingManager();

// 3. 监听整体进度
manager.onProgress = (url, itemsLoaded, itemsTotal) => {
  // 计算百分比
  const percent = Math.round((itemsLoaded / itemsTotal) * 100);
  // 更新进度条宽度和文字
  progressBar.style.width = percent + '%';
  progressPercent.innerText = percent + '%';
  console.log(`正在加载: ${url} | 进度: ${percent}%`);
};

// 4. 所有资源加载完毕后的回调
manager.onLoad = () => {
  console.log('所有资源加载完毕！');
  // 隐藏进度条遮罩，开始播放你的开场动画
  loadingScreen.style.display = 'none';
  // 如果你的逻辑里有 playIntroSequence()，在这里调用它
  if (typeof playIntroSequence === 'function') {
    playIntroSequence();
  }
};

// 5. 加载错误的回调
manager.onError = (url) => {
  console.error('资源加载失败:', url);
  progressPercent.innerText = '加载失败，请刷新重试';
};
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9ddca');

const camera = new THREE.PerspectiveCamera(
  38,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

camera.position.set(3.8, 2.7, 5.6);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

document.querySelector('#app').appendChild(renderer.domElement);

// ==========================================
// 2. 桌面
// ==========================================

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({
    color: '#d9c3a5',
    roughness: 0.82,
    metalness: 0
  })
);

floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// ==========================================
// 3. 灯光
// ==========================================

scene.add(
  new THREE.HemisphereLight('#fff1d9', '#826044', 2)
);

const mainLight = new THREE.DirectionalLight('#ffe2b8', 3.2);

mainLight.position.set(-3, 7, 4);
mainLight.castShadow = true;
mainLight.shadow.mapSize.set(1024, 1024);
mainLight.shadow.camera.left = -5;
mainLight.shadow.camera.right = 5;
mainLight.shadow.camera.top = 5;
mainLight.shadow.camera.bottom = -5;
mainLight.shadow.bias = -0.0003;

scene.add(mainLight);

const fillLight = new THREE.PointLight('#fff0d8', 35, 15);
fillLight.position.set(4, 3, -3);
scene.add(fillLight);

// ==========================================
// 4. 相机控制
// ==========================================

const controls = new OrbitControls(
  camera,
  renderer.domElement
);

controls.enableDamping = true;
controls.dampingFactor = 0.06;

// 左键旋转，右键平移
controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;

controls.target.set(0, 0.8, 0);

controls.minDistance = 2;
controls.maxDistance = 11;
controls.maxPolarAngle = Math.PI / 2 - 0.03;

// ==========================================
// 5. 照片资源与对应文字
// ==========================================

const photos = Array.from(
  { length: 8 },
  (_, i) =>
    `${import.meta.env.BASE_URL}photos/photo${String(i + 1).padStart(2, '0')}.jpg`
);
photos.forEach(url => {
    textureLoader.load(url, (texture) => {
        // 图片加载成功后什么都不用做，因为被 manager 接管了，进度条会自动涨
        console.log("预加载照片成功:", url);
    });
});
// 每张照片对应的一句话
// 后续直接修改这里的文字即可

const sentences = [
  'imissu T-T',
  '雨夜车窗很有vibe喔',
  '竹林，很有生气[nodding]',
  '像冬天一样的画面',
  '它在招手呢？^-^',
  '希望你那里的天气一直这么好',
  '很秋天的秋天',
  'rabbits*n'
];

// 创建照片对应的文字显示层
const caption = document.createElement('div');
caption.id = 'memory-caption';
caption.textContent = '';

document.body.appendChild(caption);

let currentPhotoIndex = 0;
let photoTransition = null;
let photoRequestId = 0;
let screenMesh = null;

const textureLoader = new THREE.TextureLoader(manager);

// ==========================================
// 5.1 创建照片展示界面
// ==========================================

const uiStyle = document.createElement('style');

uiStyle.textContent = `
  #photo-sentence {
    position: fixed;
    left: 50%;
    top: 8%;
    transform: translateX(-50%);
    z-index: 20;

    color: #65472f;
    font-family: Georgia, "Times New Roman", serif;
    font-size: clamp(21px, 2.5vw, 34px);
    font-style: italic;
    letter-spacing: 2px;
    text-align: center;

    width: 85%;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.7s ease;
    text-shadow: 0 1px 2px rgba(255,255,255,0.3);
  }

  #photo-sentence.visible {
    opacity: 1;
  }

  #photo-controls {
    position: fixed;
    left: 50%;
    bottom: 6%;
    transform: translateX(-50%);
    z-index: 30;

    display: none;
    align-items: center;
    justify-content: center;
    gap: 22px;

    opacity: 0;
    transition: opacity 0.6s ease;
  }

  #photo-controls.visible {
    opacity: 1;
  }

  #photo-controls button {
    min-width: 125px;
    padding: 14px 20px;

    border: 1px solid rgba(112, 76, 49, 0.65);
    border-radius: 3px;

    background: rgba(62, 43, 31, 0.92);
    color: #f1e3ce;

    font-family: Georgia, serif;
    font-size: 12px;
    letter-spacing: 2px;

    cursor: pointer;
    transition: all 0.25s ease;
  }

  #photo-controls button:hover {
    background: #a16d47;
    color: white;
    transform: translateY(-3px);
  }

  #photo-controls button:active {
    transform: translateY(0) scale(0.96);
  }

  #photo-counter {
    min-width: 55px;
    text-align: center;

    color: #654c39;
    font-family: Georgia, serif;
    font-size: 13px;
    letter-spacing: 2px;
  }

  @media (max-width: 600px) {
    #photo-sentence {
      top: 6%;
      font-size: 20px;
    }

    #photo-controls {
      bottom: 5%;
      gap: 9px;
    }

    #photo-controls button {
      min-width: 95px;
      padding: 12px 10px;
      font-size: 10px;
      letter-spacing: 1px;
    }
  }
`;

document.head.appendChild(uiStyle);

// 文字区域
const sentenceElement = document.createElement('div');
sentenceElement.id = 'photo-sentence';
sentenceElement.textContent = '';
document.body.appendChild(sentenceElement);

// 按钮区域
const photoControls = document.createElement('div');
photoControls.id = 'photo-controls';

photoControls.innerHTML = `
  <button id="prev-photo" type="button">
    ← PREVIOUS
  </button>

  <span id="photo-counter">01 / 08</span>

  <button id="next-photo" type="button">
    NEXT →
  </button>
`;

document.body.appendChild(photoControls);

// ==========================================
// 5.2 照片切换函数
// ==========================================

function showPhoto(index) {

  if (!screenMesh) return;

  currentPhotoIndex =
    (index + photos.length) % photos.length;

  // 更新对应照片的文字
  caption.classList.remove('caption-visible');

  // 强制浏览器重新执行淡入动画
  void caption.offsetWidth;

  caption.textContent = sentences[currentPhotoIndex];

  caption.classList.add('caption-visible');

  const requestId = ++photoRequestId;

  // 更新文字
  sentenceElement.textContent =
    sentences[currentPhotoIndex];

  // 文字重新播放淡入效果
  sentenceElement.classList.remove('visible');

  requestAnimationFrame(() => {
    sentenceElement.classList.add('visible');
  });

  // 更新照片序号
  document.querySelector('#photo-counter').textContent =
    `${String(currentPhotoIndex + 1).padStart(2, '0')} / 08`;

  // 加载新照片
  textureLoader.load(
    photos[currentPhotoIndex],

    (texture) => {

      // 防止快速切换时旧请求覆盖新照片
      if (requestId !== photoRequestId) {
        texture.dispose();
        return;
      }

      texture.colorSpace = THREE.SRGBColorSpace;

      texture.anisotropy =
        renderer.capabilities.getMaxAnisotropy();

      // 释放尚未完成的旧过渡纹理
      if (photoTransition && !photoTransition.swapped) {
        photoTransition.texture.dispose();
      }

      // 开始显影动画
      photoTransition = {
        startTime: performance.now(),
        duration: 800,
        texture: texture,
        swapped: false
      };

      screenMesh.material.transparent = true;
      screenMesh.material.opacity = 1;

      console.log(
        '正在显影：',
        photos[currentPhotoIndex]
      );

    },

    undefined,

    (error) => {
      if (requestId === photoRequestId) {
        console.error(
          '照片加载失败：',
          photos[currentPhotoIndex],
          error
        );
      }
    }
  );
}

// ==========================================
// 5.3 按钮事件
// ==========================================

document.querySelector('#prev-photo').addEventListener(
  'click',
  (event) => {

    event.stopPropagation();

    if (!experienceStarted || transitioning) return;

    showPhoto(currentPhotoIndex - 1);

  }
);

document.querySelector('#next-photo').addEventListener(
  'click',
  (event) => {

    event.stopPropagation();

    if (!experienceStarted || transitioning) return;

    showPhoto(currentPhotoIndex + 1);

  }
);

// ==========================================
// 6. 模型和动画变量
// ==========================================

const loader = new GLTFLoader(manager);



let filmModel = null;
let tvGroup = null;
let filmBounds = null;

let experienceStarted = false;
let transitioning = false;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const cameraStartPosition = new THREE.Vector3();
const cameraStartTarget = new THREE.Vector3();

const cameraEndPosition = new THREE.Vector3();
const cameraEndTarget = new THREE.Vector3();

let tvStartY = 0;
let tvEndY = 0;

let transitionStart = 0;


// ==========================================
// 开场动画：For U → 胶卷罐浮现
// ==========================================

let canisterFadeStart = null;
let canisterFadeMaterials = [];
let canisterFadeMeshes = [];

const CANISTER_FADE_DURATION = 1300;

// 开场文字

let hasPlayedIntro = false;
function playIntroSequence() {
  if (hasPlayedIntro || document.getElementById('intro-title')) {
    return;
  }
  hasPlayedIntro = true;
  // 暂时隐藏原来的加载提示


  const introStyle = document.createElement('style');

  introStyle.textContent = `
    #intro-title {
      position: fixed;
      inset: 0;
      z-index: 9999;

      display: flex;
      align-items: center;
      justify-content: center;

      background: #e9ddca;
      color: #65472f;

      font-family: Georgia, "Times New Roman", serif;
      font-size: clamp(38px, 5vw, 64px);
      letter-spacing: 0.16em;
      font-weight: 400;

      pointer-events: none;

      animation: introTitleFade 3.4s ease-in-out forwards;
    }

    @keyframes introTitleFade {
      0% {
        opacity: 0;
      }

      18% {
        opacity: 1;
      }

      58% {
        opacity: 1;
      }

      100% {
        opacity: 0;
      }
    }
  `;

  document.head.appendChild(introStyle);

  const introTitle = document.createElement('div');

  introTitle.id = 'intro-title';
  introTitle.textContent = 'For U';

  document.body.appendChild(introTitle);

  // 文字完全消失后，再显示胶卷罐
  introTitle.addEventListener('animationend', () => {

    introTitle.remove();
    introStyle.remove();

    revealCanister();

  });

}


// 胶卷罐淡入
function revealCanister() {

  if (!filmModel) return;

  canisterFadeMaterials = [];
  canisterFadeMeshes = [];

  const materialSet = new Set();

  filmModel.traverse((child) => {

    if (!child.isMesh) return;

    // 淡入期间暂时关闭阴影
    canisterFadeMeshes.push({
      mesh: child,
      castShadow: child.castShadow
    });

    child.castShadow = false;

    const materials = Array.isArray(child.material)
      ? child.material
      : [child.material];

    materials.forEach((material) => {

      if (!material || materialSet.has(material)) return;

      materialSet.add(material);

      canisterFadeMaterials.push({
        material: material,
        opacity: material.opacity,
        transparent: material.transparent,
        depthWrite: material.depthWrite
      });

      material.transparent = true;
      material.opacity = 0;
      material.depthWrite = false;
      material.needsUpdate = true;

    });

  });

  filmModel.visible = true;

  canisterFadeStart = performance.now();

}


// ==========================================
// 7. 加载胶卷罐
// ==========================================

loader.load(
  'https://cdn.jsdelivr.net/gh/sobluutavi/film-memory@main/public/models/35mm_film_roll.glb',

  (gltf) => {

    filmModel = gltf.scene;

    filmModel.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    // 调整胶卷罐尺寸
    const box = new THREE.Box3().setFromObject(filmModel);
    const size = box.getSize(new THREE.Vector3());

    const maxDimension = Math.max(
      size.x,
      size.y,
      size.z
    );

    const targetSize = 1.35;

    filmModel.scale.setScalar(
      targetSize / maxDimension
    );

    // 胶片出口朝右
    filmModel.rotation.y = Math.PI;

    // 对齐桌面
    const scaledBox = new THREE.Box3().setFromObject(filmModel);
    const center = scaledBox.getCenter(new THREE.Vector3());

    filmModel.position.x -= center.x;
    filmModel.position.z -= center.z;
    filmModel.position.y -= scaledBox.min.y;

    scene.add(filmModel);

    // 开场动画结束前，胶卷罐保持隐藏
    filmModel.visible = false;

    filmBounds = new THREE.Box3().setFromObject(filmModel);

    // 初始镜头
    controls.target.set(
      0,
      filmBounds.max.y * 0.45,
      0
    );

    camera.position.set(
      3.8,
      filmBounds.max.y * 1.6,
      5.8
    );

    camera.lookAt(controls.target);

    // 播放开场文字动画

    console.log('胶卷罐加载成功');

    loadTelevision();

  },

  undefined,

  (error) => {
    console.error('胶卷罐加载失败：', error);
  }
);

// ==========================================
// 8. 加载观片器
// ==========================================

const TV_ROTATION_Y = -Math.PI / 2;

let tvSize = new THREE.Vector3();

function loadTelevision() {

  loader.load(
    'https://cdn.jsdelivr.net/gh/sobluutavi/film-memory@main/public/models/old_vintage_tv.glb',

    (gltf) => {

      tvGroup = new THREE.Group();

      const tvModel = gltf.scene;

      // 模型自身方向
      tvModel.rotation.y = TV_ROTATION_Y;

      tvGroup.add(tvModel);

      // 整体正面朝向摄像机
      tvGroup.rotation.y = Math.PI;

      // 寻找屏幕
      tvModel.traverse((child) => {

        if (!child.isMesh) return;

        child.castShadow = true;
        child.receiveShadow = true;

        console.log('电视模型部件：', child.name);

        if (
          child.name.toLowerCase().includes('screen')
        ) {

          screenMesh = child;

          // 屏幕材质
          screenMesh.material =
            new THREE.MeshBasicMaterial({
              color: '#ffffff',
              side: THREE.DoubleSide,
              toneMapped: false,
              transparent: true,
              opacity: 1
            });

          console.log('成功找到电视屏幕');

        }

      });

      if (!screenMesh) {
        console.warn(
          '没有找到名称包含 screen 的屏幕 Mesh，请检查模型部件名称'
        );
      }

      // 计算模型尺寸
      const originalBox = new THREE.Box3().setFromObject(tvGroup);

      const originalSize = originalBox.getSize(
        new THREE.Vector3()
      );

      // 观片器高度为胶卷罐的 1.15 倍
      const filmSize = filmBounds.getSize(
        new THREE.Vector3()
      );

      const targetHeight = filmSize.y * 1.15;

      const scale = targetHeight / originalSize.y;

      tvGroup.scale.setScalar(scale);

      // 获取缩放后尺寸
      const scaledBox = new THREE.Box3().setFromObject(tvGroup);

      tvSize = scaledBox.getSize(
        new THREE.Vector3()
      );

      console.log('观片器最终尺寸：', tvSize);

      // 设置位置
      const filmBox = new THREE.Box3().setFromObject(filmModel);

      // 保留原来的间距
      tvGroup.position.x =
        filmBox.max.x + tvSize.x / 2 + 0.425;

      tvGroup.position.z = 0;

      // 底部接触桌面
      const positionedBox = new THREE.Box3().setFromObject(tvGroup);

      tvGroup.position.y -= positionedBox.min.y;

      // 最终落地高度
      tvEndY = tvGroup.position.y;

      // 初始从上方落下
      tvStartY = tvEndY + 4.0;

      tvGroup.position.y = tvStartY;

      tvGroup.visible = false;

      scene.add(tvGroup);

      console.log('观片器加载成功');



    },

    (progress) => {



    },

    (error) => {

      console.error('观片器加载失败：', error);


    }
  );

}

// ==========================================
// 9. 点击胶卷罐，进入观片模式
// ==========================================

function startExperience() {

  if (experienceStarted || !tvGroup) return;

  experienceStarted = true;
  transitioning = true;

  transitionStart = performance.now();

  // 停止相机旋转
  controls.enabled = false;

  // 显示观片器
  tvGroup.visible = true;

  // 隐藏展示文字和按钮
  sentenceElement.classList.remove('visible');
  photoControls.classList.remove('visible');

  // 计算最终画面中心
  const filmBox = new THREE.Box3().setFromObject(filmModel);
  const filmCenter = filmBox.getCenter(new THREE.Vector3());

  const tvBox = new THREE.Box3().setFromObject(tvGroup);

  // 电视落地后的中心
  const tvCenter = tvBox.getCenter(new THREE.Vector3());

  tvCenter.y -= tvStartY - tvEndY;

  const tvFinalTop =
    tvBox.max.y - (tvStartY - tvEndY);

  const target = new THREE.Vector3(
    (filmCenter.x + tvCenter.x) / 2,
    Math.max(filmBox.max.y, tvFinalTop) * 0.52,
    0
  );

  // 相机动画起点
  cameraStartPosition.copy(camera.position);
  cameraStartTarget.copy(controls.target);

  // 镜头推进
  cameraEndPosition.set(
    target.x,
    target.y + 0.35,
    4.5
  );

  cameraEndTarget.copy(target);

  // 第一张照片
  showPhoto(0);

  console.log('进入观片模式');

}

// ==========================================
// 10. 鼠标点击与观片器拖动
// ==========================================

let pointerStartX = 0;
let pointerStartY = 0;
let pointerDown = false;

// 记录是否从观片器上开始拖动
let dragStartedOnTV = false;

renderer.domElement.addEventListener(
  'pointerdown',
  (event) => {

    if (event.button !== 0) return;

    pointerStartX = event.clientX;
    pointerStartY = event.clientY;

    pointerDown = true;
    dragStartedOnTV = false;

    // 只有进入观片模式后才检测观片器
    if (
      experienceStarted &&
      !transitioning &&
      tvGroup
    ) {

      pointer.x =
        (event.clientX / window.innerWidth) * 2 - 1;

      pointer.y =
        -(event.clientY / window.innerHeight) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);

      if (!tvGroup) return;
      const hits = raycaster.intersectObject(
        tvGroup,
        true
      );

      if (hits.length > 0) {
        dragStartedOnTV = true;
      }

    }

  }
);

renderer.domElement.addEventListener(
  'pointerup',
  (event) => {

    if (!pointerDown) return;

    pointerDown = false;

    const dx = event.clientX - pointerStartX;
    const dy = event.clientY - pointerStartY;

    // ------------------------------
    // 进入观片模式
    // ------------------------------

    if (experienceStarted && !transitioning) {

      // 不允许拖动胶卷罐或桌面切换照片
      if (!dragStartedOnTV) return;

      // 左右拖动观片器
      if (
        Math.abs(dx) > 35 &&
        Math.abs(dx) > Math.abs(dy)
      ) {

        if (dx < 0) {
          showPhoto(currentPhotoIndex + 1);
        } else {
          showPhoto(currentPhotoIndex - 1);
        }

        return;

      }

      // 点击观片器屏幕切换下一张
      if (
        Math.abs(dx) < 8 &&
        Math.abs(dy) < 8 &&
        screenMesh
      ) {

        pointer.x =
          (event.clientX / window.innerWidth) * 2 - 1;

        pointer.y =
          -(event.clientY / window.innerHeight) * 2 + 1;

        raycaster.setFromCamera(pointer, camera);

        if (!screenMesh) return;
        const hits = raycaster.intersectObject(
          screenMesh,
          false
        );

        if (hits.length > 0) {
          showPhoto(currentPhotoIndex + 1);
        }

      }

      return;

    }

    // ------------------------------
    // 初始状态：点击胶卷罐
    // ------------------------------

    if (!experienceStarted && !transitioning) {

      // 排除旋转拖动
      if (
        Math.abs(dx) > 5 ||
        Math.abs(dy) > 5
      ) return;

      pointer.x =
        (event.clientX / window.innerWidth) * 2 - 1;

      pointer.y =
        -(event.clientY / window.innerHeight) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);

      if (!filmModel) return;

      const hits = raycaster.intersectObject(
        filmModel,
        true
      );

      if (hits.length > 0) {
        startExperience();
      }

    }

  }
);

renderer.domElement.addEventListener(
  'pointercancel',
  () => {
    pointerDown = false;
    dragStartedOnTV = false;
  }
);

renderer.domElement.addEventListener(
  'contextmenu',
  (event) => event.preventDefault()
);

// ==========================================
// 11. 动画循环
// ==========================================

function animate() {

  requestAnimationFrame(animate);

  // ------------------------------
  // 镜头推进 + 观片器下落
  // ------------------------------

  if (transitioning) {

    const elapsed =
      performance.now() - transitionStart;

    const duration = 1900;

    const t = Math.min(
      elapsed / duration,
      1
    );

    // 镜头缓动
    const ease = 1 - Math.pow(1 - t, 3);

    camera.position.lerpVectors(
      cameraStartPosition,
      cameraEndPosition,
      ease
    );

    const target = new THREE.Vector3().lerpVectors(
      cameraStartTarget,
      cameraEndTarget,
      ease
    );

    camera.lookAt(target);

    // 观片器从上方落下
    const dropT = Math.min(
      elapsed / 1250,
      1
    );

    const dropEase = 1 - Math.pow(1 - dropT, 3);

    tvGroup.position.y = THREE.MathUtils.lerp(
      tvStartY,
      tvEndY,
      dropEase
    );

    // 动画完成
    if (t >= 1) {

      transitioning = false;

      camera.position.copy(cameraEndPosition);
      camera.lookAt(cameraEndTarget);

      // 显示文字与按钮
      photoControls.style.display = 'flex';

      requestAnimationFrame(() => {
        photoControls.classList.add('visible');
        sentenceElement.classList.add('visible');
      });

      console.log('观片器就位');

    }

  } else if (!experienceStarted) {

    controls.update();

  }

  // ------------------------------
  // 照片淡出、切换、显影
  // ------------------------------

  if (photoTransition && screenMesh) {

    const mat = screenMesh.material;

    const elapsed =
      performance.now() - photoTransition.startTime;

    const progress = Math.min(
      elapsed / photoTransition.duration,
      1
    );

    // 前半段：旧照片淡出
    if (progress < 0.5) {

      mat.opacity = 1 - progress * 2;

    }

    // 后半段：新照片显影
    else {

      if (!photoTransition.swapped) {

        const oldTexture = mat.map;

        mat.map = photoTransition.texture;
        mat.needsUpdate = true;

        if (oldTexture) {
          oldTexture.dispose();
        }

        photoTransition.swapped = true;

      }

      mat.opacity = (progress - 0.5) * 2;

    }

    // 动画结束
    if (progress >= 1) {

      mat.opacity = 1;
      mat.transparent = false;

      photoTransition = null;

    }

  }


  // ------------------------------
  // 胶卷罐淡入动画
  // ------------------------------

  if (canisterFadeStart !== null) {

    const elapsed =
      performance.now() - canisterFadeStart;

    const progress = Math.min(
      elapsed / CANISTER_FADE_DURATION,
      1
    );

    // 缓出效果
    const ease = 1 - Math.pow(1 - progress, 3);

    // 逐渐恢复材质透明度
    canisterFadeMaterials.forEach((item) => {

      item.material.opacity =
        item.opacity * ease;

    });

    // 淡入结束，恢复模型原始材质设置
    if (progress >= 1) {

      canisterFadeMaterials.forEach((item) => {

        item.material.opacity = item.opacity;
        item.material.transparent = item.transparent;
        item.material.depthWrite = item.depthWrite;
        item.material.needsUpdate = true;

      });

      // 恢复原来的投影
      canisterFadeMeshes.forEach((item) => {

        item.mesh.castShadow = item.castShadow;

      });

      canisterFadeMaterials = [];
      canisterFadeMeshes = [];

      canisterFadeStart = null;

    }

  }

  renderer.render(scene, camera);

}

animate();

// ==========================================
// 12. 窗口自适应
// ==========================================

window.addEventListener('resize', () => {

  camera.aspect =
    window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
  );

});
