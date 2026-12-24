# Classic and Real

[日本語](#日本語) · [Compare on Lighthouse Island](https://yo4e.github.io/LittleL/studio.html?lang=en&render=real)

Both renderers read the same compiled scene, time in seconds and camera. Pause the studio to compare a single moment. Neither renderer adds instructions to the world. Select a generated leaf and the editor selects its parent shape.

- **Classic** is the original renderer. The standalone files in `dist/` continue to use it. Its **Lite** setting disables shadows and water reflections.
- **Real** loads on demand. It reads the same materials and generates details in local coordinates using the world seed and object path. It adds foliage, surface relief, soft shadow filtering, screen-space ambient occlusion, halos and a second underwater view for refraction. The Lite setting also skips occlusion, bloom and the underwater pass.
- **Offline export** uses the current mode. Export from Real to include both renderers. Export from Classic for a single Classic player. A saved `.ll` file remains independent of the renderer.

The [switch](../studio/site/modes.js) releases graphics resources from the previous renderer and keeps the world and editor state. The code stays loaded for later switches. If loading or initializing Real fails, the site uses Classic.

## Use in an application

```js
import {World, Renderer} from './dist/little-l.mjs';
const world = new World(source);
let renderer = new Renderer(canvas);

async function chooseRenderer(real) {
  if (real) await import('./dist/real.js');
  const next = real ? new globalThis.LittleLReal(canvas) : new Renderer(canvas);
  next.lite = renderer.lite;
  renderer.dispose();
  renderer = next;
}
// Keep your existing frame loop, clock and view.
renderer.render(world.scene, seconds, view);
```

The [Real source module](../src/real/renderer.mjs) also exports `RealRenderer` directly. It uses WebGL 2 with no third-party libraries or image downloads. The build checks the **320,000 B** limit against the sum of both distributed JavaScript files, including their licenses and duplicated helpers. The HTML, studio UI, example worlds and browser are separate. Run `node tools/pages.mjs` to reproduce the files.

## Costs and limits

| Uncompressed code | Bytes |
|---|---:|
| Language and Classic | 32,158 |
| Real add-on | 59,661 |
| Both files | 91,819 |
| Both files compressed separately with gzip level 9 | 35,995 |

One local run of `node tools/browser-test.mjs --native --pages --timing` in headless Chrome 159 with Metal, at 1,350 × 854 pixels. Each iteration renders a frame and synchronously reads one pixel. The median uses 15 samples after three warm-ups. The table reports the final frame's nominal allocations in bytes. This excludes startup, shader compilation, display latency and peak usage during a switch.

| Scene | Mode | Median ms | Instance buffers | Shadow | Reflection | Other GPU targets and noise |
|---|---|---:|---:|---:|---:|---:|
| Island · Original | Classic | 2.7 | 29,888 | 1,179,648 | 655,360 | 0 |
| Island · Detailed | Classic | 2.7 | 97,984 | 1,179,648 | 655,360 | 0 |
| Island · Original | Real | 7.4 | 35,212 | 7,077,888 | 4,419,576 | 13,396,212 |
| Island · Detailed | Real | 9.0 | 107,564 | 7,077,888 | 4,419,576 | 13,396,212 |
| Forest | Classic | 8.0 | 197,184 | 1,179,648 | 0 | 0 |
| Forest | Real | 12.2 | 248,748 | 7,077,888 | 0 | 8,976,636 |

[Original](../worlds/harbor.ll) and [Detailed](../worlds/harbor-detailed.ll) use the same daytime camera, seed and lighting. Source text grows from 4,473 B to 8,935 B. At the starting view, the renderer reports 467 and 1,525 instances respectively. The sum of both JS files plus the detailed source is 100,754 B before compression. The public studio also includes the UI and other worlds.

Depth uses the nominal component size (three bytes for D24). Drivers may pad these values. The table excludes driver and browser allocations, the canvas framebuffer, JS objects and other process memory. The studio caps pixel count at 1.8 million for Real and 2.1 million for Classic. The test resolution fits under both caps. Do not infer a frame rate for other devices from this run.

Real is an interpretation of the authored shapes. It approximates indirect light, uses up to six emissive shapes for nearby lighting and computes a procedural sea floor where no underwater shape exists. Large upright matte orbs and rods that cross the water surface from below can acquire a rocky shoreline. The renderer infers foliage from the material and proportions. The extra geometry can change silhouettes, and screen-space effects can show edge artifacts. These details do not create new editable IDs. The forest retains its parent canopy records while the number of leaf triangles falls with distance.

---

## 日本語

[灯台の島で見比べる](https://yo4e.github.io/LittleL/studio.html?lang=ja&render=real)

同じ `.ll` から展開した世界、時刻、カメラを二つの描画器が受け取ります。一時停止すると同じ瞬間で比較できます。切り替えても下書き、選択、編集履歴は残ります。追加した葉を選ぶと、元の親の形を編集できます。

Classic は従来の標準描画です。Real は初めて選んだときに読み込みます。英語版と日本語版は同じ描画コードを使い、外部ライブラリや画像を取り込みません。切り替え時は古い描画器が使っていた GPU リソースを解放します。読み込んだコードは再利用します。Real の読込や初期化が失敗した場合は Classic が使えます。

「HTML」で保存すると、Real からは両方の描画器を含む単体ファイル、Classic からは Classic 専用の単体ファイルができます。編集用の `.ll` はどちらでも共通です。`dist/` の既存 HTML は従来どおり Classic 専用です。

### 何を生成するか

- [表面](../src/real/materials.mjs)は、seed と物体のパスから木目や石の脈を決めます。物体に固定した座標を使い、遠くでちらつく細かな模様を抑えます。
- [枝葉](../src/real/plants.mjs)は、葉の材質と形の比率から対象を選び、画面上の大きさに応じて生成量を変えます。森で遠ざかっても、樹冠の親の情報は保持します。葉ごとの頂点列は保存しません。
- [水と空](../src/real/environment.mjs)は、鏡像と水中の別描画、深さ、波の傾きから反射・屈折・吸収・泡を近似します。水中の形がない所は海底を手続き的に補います。
- [仕上げ](../src/real/finish.mjs)では画面上の奥行きから接触部を暗くし、発光部分のにじみと輪郭の平滑化を加えます。軽量設定では影、反射、水中の追加描画、接触部の陰影、にじみを省きます。

Real は写真の再現を目指す試作です。間接光は近似で、周囲を照らす発光体は最大6個です。水面をまたぐ大きな無光沢の楕円体や柱を地形として扱う場合があります。素材と寸法からの推定により、作者の意図と異なる細部が付いたり、外形が変わったり、画面の端で陰影に乱れが出たりすることがあります。

### 測定条件

上の表は `node tools/pages.mjs` の後、`node tools/browser-test.mjs --native --pages --timing` を実行した1回分です。Chrome 159 のヘッドレス描画、Metal、1,350 × 854 ピクセルで、描画と1ピクセルの同期読み戻しを計測しました。最初の3回を除いた15回の中央値です。シェーダーの初期化、表示までの遅延、切り替え時のピーク、他端末の速度は分かりません。

同じ昼の視点で、通常版から精密版へ切り替えると、世界の記述は 4,473 B から 8,935 B に、描画器が報告するインスタンス数は 467 から 1,525 に増えました。言語と両方の描画器に精密版の記述だけを足すと非圧縮で 100,754 B です。公開スタジオにはさらに操作画面や他の作例が入ります。

容量の上限は配布する JavaScript 2本の非圧縮合計 **320,000 B** です。現状は **91,819 B** です。HTML、操作画面、作例、実行時メモリは別枠です。表の GPU 容量は最後のフレームの公称値で、D24 は1画素3 Bとして数えます。ドライバーのパディング、画面用のバッファ、JavaScript オブジェクトなどは含みません。
