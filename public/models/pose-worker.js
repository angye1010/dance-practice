// 每個來源獨立的背景執行緒，避免兩個串流共用追蹤狀態。
// 僅允許從本站取得模型和 WASM，不傳送第三方統計資料。
const localFetch = self.fetch.bind(self);
self.fetch = (input, options) => {
  const url = new URL(input.url || input, self.location.href);
  if (url.origin !== self.location.origin) return Promise.resolve(new Response(null, { status: 204 }));
  return localFetch(input, options);
};

let detector, multi, tile;
function detectRegion(image, x, width) {
  let input = image;
  if (width !== image.width) {
    tile ??= new OffscreenCanvas(width, image.height);
    if (tile.width !== width || tile.height !== image.height) {
      tile.width = width;
      tile.height = image.height;
    }
    tile.getContext('2d').drawImage(image, x, 0, width, image.height, 0, 0, width, image.height);
    input = tile;
  }
  const result = multi ? detector.detect(input) : detector.detectForVideo(input, performance.now());
  const people = result.landmarks.map((landmarks, i) => ({
    landmarks: landmarks.map(p => ({ ...p, x: (p.x * width + x) / image.width, z: p.z * width / image.width })),
    worldLandmarks: result.worldLandmarks[i],
    score: landmarks.reduce((sum, point) => sum + (point.visibility ?? 0), 0) / landmarks.length,
  }));
  result.close();
  return people;
}
self.onmessage = async ({ data }) => {
  try {
    if (data.model) {
      const { FilesetResolver, PoseLandmarker } = await import('./vision_bundle.mjs');
      const files = await FilesetResolver.forVisionTasks(new URL('wasm', self.location.href).href, true);
      multi = data.count > 1;
      detector = await PoseLandmarker.createFromOptions(files, {
        baseOptions: {
          modelAssetPath: new URL('pose_landmarker_' + data.model + '.task', self.location.href).href,
          delegate: data.delegate,
        },
        runningMode: multi ? 'IMAGE' : 'VIDEO', numPoses: data.count,
        minPoseDetectionConfidence: data.count > 1 ? .32 : .5, minPosePresenceConfidence: .5,
      });
      self.postMessage({ ready: true });
      return;
    }
    const { image } = data;
    const people = [];
    // 寬景多人同框容易被合併。用重疊直幅辨識後，將座標投影回原圖。
    if (multi && image.width > image.height * 1.25) {
      const width = Math.round(image.width * .43);
      for (const center of [.215, .5, .785]) {
        const x = Math.round(center * image.width - width / 2);
        people.push(...detectRegion(image, x, width));
      }
    }
    if (people.length < 2) people.push(...detectRegion(image, 0, image.width));
    // 同一舞者可能被相鄰偵測框重複命中，保留可見度較高的一組。
    people.sort((a, b) => b.score - a.score);
    const unique = [];
    for (const person of people) {
      const duplicate = unique.some(other => {
        // 以鼻尖與肩膀中心比對，降低舞動中手腳位置變化的影響。
        const a = person.landmarks, b = other.landmarks;
        const distance = (dx, dy) => Math.hypot(dx * image.width / image.height, dy);
        const heads = distance(a[0].x - b[0].x, a[0].y - b[0].y);
        const shoulders = distance(a[11].x + a[12].x - b[11].x - b[12].x,
          a[11].y + a[12].y - b[11].y - b[12].y) / 2;
        return heads < .06 || (heads < .14 && shoulders < .075);
      });
      if (!duplicate) unique.push(person);
    }
    self.postMessage({ time: data.time, people: unique.slice(0, 8) });
  } catch (error) {
    self.postMessage({ error: String(error) });
  } finally {
    data.image?.close();
  }
};
