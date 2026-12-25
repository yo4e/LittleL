# Little L

[Open the demo](https://yo4e.github.io/LittleL/?lang=en) · [Walk through the birches](https://yo4e.github.io/LittleL/?lang=en&render=real&walk=1) · [Compare the island models](https://yo4e.github.io/LittleL/studio.html?lang=en&model=detailed&render=real&view=pier) · [日本語で読む](#日本語)

Little L is a language for describing animated 3D worlds. The language and its Classic renderer fit in a [32,158-byte JavaScript module](dist/little-l.mjs). An optional second renderer, **Real**, adds surface relief, foliage, underwater views and light scattering effects.

**This island fits in [4,473 bytes of text](worlds/harbor.ll).**

We asked an AI to make two changes while the scene was running. Its [833-byte JSON patch](worlds/balloon.json) added a striped hot air balloon and painted the cap of one post on the pier light blue. The scene below takes **5,125 bytes** to describe.

**[Classic](https://yo4e.github.io/LittleL/studio.html?lang=en) · [Real](https://yo4e.github.io/LittleL/studio.html?lang=en&render=real)** · [Birchwood Post Office](https://yo4e.github.io/LittleL/?lang=en) · [Sky Garden](https://yo4e.github.io/LittleL/studio.html?world=garden&lang=en) · [Desert Clock](https://yo4e.github.io/LittleL/studio.html?world=sands&lang=en)

![A striped balloon floats to the left of the lighthouse. One post on the right side of the pier has a light blue cap.](docs/images/flight-en.jpg)

**Word + l = World.** Can an AI use a few simple rules to build a place, then change one detail while you’re looking around?

## Two models, two renderers

[Stand on the pier](https://yo4e.github.io/LittleL/studio.html?lang=en&model=detailed&render=real&view=pier) and pause. Switch between **Original** and **Detailed** to see how another 4,462 bytes change the island. Look for the curved sails, rows of roof tiles and a lifebuoy hanging from the last post. Then switch between **Classic** and **Real** to compare the wood grain and the water around the rocks. Both switches keep the camera and animation time.

| [Original · 4,473 B](https://yo4e.github.io/LittleL/studio.html?lang=en&render=real) | [Detailed · 8,935 B](https://yo4e.github.io/LittleL/studio.html?lang=en&model=detailed&render=real) |
|---|---|
| ![Original island in Real with two simple cottages and sailboats](docs/images/harbor-real-en.jpg) | ![Detailed island in Real with shutters, a lighthouse gallery, sailboat cabins and a stone stairway up from the pier](docs/images/harbor-detailed-en.jpg) |

Both views use Real. The [detailed model](worlds/harbor-detailed.ll) uses the same language and accepts the same balloon and dusk edits as the [original](worlds/harbor.ll). Open **Code** to edit either one. Switching models replaces the source and supports **Undo**. The switch locks while you have a draft and disappears for custom worlds.

The studio loads [real.js](dist/real.js) only when requested. Both renderers and the language together take **91,819 B** uncompressed. The editor, examples and runtime memory are separate. Save **HTML** in Real to get both renderers in one offline file. Save in Classic for a smaller Classic player. [Rendering and measurement notes](docs/real.md)

## Walk through a world

[Follow the path to the post office](https://yo4e.github.io/LittleL/?lang=en&render=real&walk=1) or [walk up the steps from the pier](https://yo4e.github.io/LittleL/studio.html?lang=en&model=detailed&render=real&walk=1). Turn around at the top to see the sailboats from shore.

| Birchwood Post Office | Lighthouse Island |
|---|---|
| ![A path between birch trees leads to the post office and its red mailbox](docs/images/walk-forest-en.jpg) | ![The stone steps and cottages seen at eye level from the pier](docs/images/walk-pier-en.jpg) |

Select **Walk** in any of the four demos. Move with **WASD**, drag to look around and hold **Shift** to walk faster. You can also steer with the arrow keys and look down or up with **Q/E**. On a touchscreen, use the left stick and drag with a second finger. **Orbit** or **Esc** returns to your previous view. You can walk even when animation is paused.

The viewer estimates floors and obstacles from simple shapes. You can climb the steps of the Desert Clock and walk inside the central Sky Garden pavilion. The houses are still closed. The public studio includes walking in saved HTML players. The small offline builds in `dist/` remain unchanged.

## The post office in autumn · Painterly

[Visit the post office in autumn](https://yo4e.github.io/LittleL/painterly.html?lang=en) and select **Canopy**. Follow a branch from the trunk to a few leaves on a twig. The [A2 art guide](studies/painterly/STYLE.md) asks artists and AI to show those connections and group the rest of the foliage into broad patches of colour.

![Golden birches frame the post office. A sealed letter rests on a bench beside the red post box.](docs/images/painterly.jpg)

**Classic** and **Real** show the original grove. **Form only** draws the [new autumn world](studies/painterly/autumn.ll) in Classic. Switch to **Painterly** to see how brush marks, light and softer edges change that same world. The [study](studies/painterly/) runs on its own page. The main demo still opens in Classic.

## Try the studio

Open the [studio](https://yo4e.github.io/LittleL/studio.html?lang=en) in a browser with WebGL 2. The buttons replay saved edits. Everything runs in your tab, and the site never sends your work to an AI service.

The site opens in English on your first visit. Select **日本語** or **English** to switch languages without losing your edits. The browser remembers your choice when local storage is available.

- **Lighthouse Island** — Select **Add balloon**. Look for the ropes and basket, then count three posts along the right side of the pier. Select **Set dusk** to see a fleet appear offshore.
- **[Sky Garden](https://yo4e.github.io/LittleL/studio.html?world=garden&lang=en)** — Choose **Daybreak**. The flowers close and birds cross the sky.
- **[Desert Clock](https://yo4e.github.io/LittleL/studio.html?world=sands&lang=en)** — Choose **Flood the city**. Water fills the desert and an eclipse appears on the astronomical clock.

Drag to orbit, scroll or pinch to zoom, and Shift-drag to pan. Use WASD to move around and Q/E to move down and up. Double-click a shape to change its color.

## Write a world in eight lines

Open **Code**, replace the text in the `.ll` tab with this example, and select **Apply**.

```text
little 1
view 4 3 8 0 1 0
water 0 #267588
ring towers 12 2
  rod column #eed9a3 .2 .12 2
  orb star #ffbe42 .28 .28 .28 at 0 2 0 bob .15 2~5
end
edit towers[2]/star tint #00d9ff
```

Twelve columns rise from the water. Each ball bobs at its own pace, with a period of two to five seconds determined by the seed and its ID. The last line turns the third ball blue. Change `[2]` to `[5]` and watch the color jump to the sixth. [Language reference](docs/language.en.md)

Save your work before closing the tab. **.ll** saves the editable world and **HTML** exports a single file you can open in a browser. You can also save unapplied drafts as `.ll` or `.json`.

## Invite an AI to edit

1. On the island, open **Code** and choose **Copy for AI** to copy the language reference and the current world.
2. Paste them into an AI of your choice and add a request. Try “Paint the cap of the second post on the left side of the pier yellow. Leave everything else as it is.”
3. Review the reply, paste it into **JSON patch**, and select **Apply**. A patch for an outdated revision is rejected. Copy the latest world and try again.

Little L has no built-in AI model. For automated edits from a local program or model, see [live editing](docs/live.md).

## Repaint a mailbox after it disappears

At the **[Birchwood Post Office](https://yo4e.github.io/LittleL/?lang=en)**, choose **Move away**. Once the view settles, select **Paint it blue**, then **Come closer**. The mailbox reappears in the same spot with just its body painted blue.

![A red mailbox and a delivery bicycle outside a small post office among birch trees](docs/images/grove-en.jpg)

Watch the counters in the upper right. This demo drops distant details from the expanded scene but keeps their descriptions and edits. On your return, it rebuilds the mailbox and applies the new color to `mail/post/body`. The studio’s regular `near` rule skips drawing distant parts and retains the allocated arrays. [How the demo works and what the counters measure](docs/distance.md)

## How small is Little L?

Each offline file includes the MIT license. Download any HTML file and open it on its own. The offline studio and post office have Japanese controls. The online demos also include site navigation and a language switcher.

| Offline file | Bytes | Contents |
|---|---:|---|
| [little-l.mjs](dist/little-l.mjs) | 32,158 | Language and renderer, 13,212 B with gzip |
| [real.js](dist/real.js) | 59,661 | Optional renderer loaded alongside the Classic core |
| [flight.html](dist/flight.html) | 41,176 | Lighthouse Island with the balloon |
| [grove.html](dist/grove.html) | 52,633 | Post office and distance controls |
| [index.html](dist/index.html) | 98,212 | Studio with three editable worlds |

The renderer builds surfaces from five basic shapes. The language allows 65,536 bytes of UTF-8 text and 8,192 expanded nodes per world. Each edit revalidates the whole world. The default Classic shadow and water reflection buffers alone need **1,835,008 B** when both are active. Total memory use and peak usage during edits remain unmeasured.

Separate AI sessions wrote Sky Garden and Desert Clock. A third edited the running island. In one trial, the balloon request took about **47 seconds** to get a reply. Sending that reply and detecting the update in the browser took another **199 ms**. The timings include startup and file handoffs. [Experiment notes, screenshots and limitations](docs/evaluation.md)

## Development

Use Node.js 22. No packages to install.

```sh
node tools/build.mjs
npm test
node tools/bench.mjs
node tools/live.mjs worlds/harbor.ll
```

Export one world with `node tools/export.mjs worlds/harbor.ll my-world.html`. The exporter refuses to overwrite existing files. To run the optional Chrome tests, use `node tools/browser-test.mjs --timing --native`. Omit `--native` for software rendering. Set `CHROME_BIN` to specify a Chrome executable.

The offline build reads `src/`, `studio/`, `docs/language.md`, `worlds/` and `LICENSE`. The language is experimental. Run the examples and regression tests after grammar changes.

| Resources | What you’ll find |
|---|---|
| [Language reference](docs/language.en.md) | Shapes, transforms, materials, repetition, motion, individual edits and versioned patches |
| [Examples](worlds/) | Editable `.ll` worlds and `.json` patches |
| [Source](src/) · [Module](dist/little-l.mjs) | Parsing, expansion, transforms, WebGL 2 and GLSL. The module exports `World`, `compile`, `limits` and `Renderer`. |
| [Architecture](docs/architecture.md) · [Live editing](docs/live.md) | Embedding the renderer and sending updates from another program |
| [Distance](docs/distance.md) · [Evaluation](docs/evaluation.md) | Rebuilding distant objects, AI trials, timings and memory accounting |
| [Demo site](docs/pages.md) | Build, test and update GitHub Pages |
| [Research questions](docs/context.md) | Connections to 4der and Petite Tomatoes and how the projects measure size |
| [Literature](docs/literature.md) · [Related systems](docs/systems.md) | Earlier work, comparisons with other engines and languages, and small experiments |

The research notes and developer guides are in Japanese.

## License

[MIT License](LICENSE) · Copyright (c) 2026 Yoshie Yamada

Keep the copyright and license notice when redistributing Little L or its bundled examples. The module, bundled HTML files and HTML exported by the studio or CLI include the full license. You choose the terms for your own original worlds. An editable `.ll` file contains only the world description.

---

## 日本語

[体験サイトを開く](https://yo4e.github.io/LittleL/?lang=ja) · [白樺の森を歩く](https://yo4e.github.io/LittleL/?lang=ja&render=real&walk=1) · [English](#little-l)

Little L は、動く 3D 世界を記述する言語です。言語と標準の描画エンジン Classic が [32,158 バイトの JavaScript モジュール](dist/little-l.mjs)に収まります。もう一つの描画エンジン **Real** を選ぶと、素材の凹凸や枝葉、水中の景色、光のにじみが加わります。

**この島は、[4,473バイトの文章](worlds/harbor.ll)でできています。**

そこに、AI が書いた [833 B の差分](worlds/balloon.json)を反映しました。空には縦縞の気球が浮かび、桟橋の杭は一本だけ、てっぺんが水色に。下の景色を描くための文章は、これで **5,125 B** です。

**[灯台の島で試す（Classic）](https://yo4e.github.io/LittleL/studio.html?lang=ja) · [Real](https://yo4e.github.io/LittleL/studio.html?lang=ja&render=real)**　·　[白樺の森の郵便局](https://yo4e.github.io/LittleL/?lang=ja)　·　[空中庭園](https://yo4e.github.io/LittleL/studio.html?world=garden&lang=ja)　·　[砂漠の時計](https://yo4e.github.io/LittleL/studio.html?world=sands&lang=ja)

![灯台の左上に浮かぶ縦縞の気球。桟橋の右側に並ぶ杭は一本だけ先が水色](docs/images/flight-ja.jpg)

**Word に小さな l を一文字足すと World になる。** AI は、わずかな規則から世界を組み立て、私たちがそこを歩き回っている間に、狙ったところだけを書き換えられるでしょうか。

### 造形も描画も、二通りずつ

[桟橋の前で一時停止して](https://yo4e.github.io/LittleL/studio.html?lang=ja&model=detailed&render=real&view=pier)、**通常** と **精密** を切り替えてみてください。世界の記述を 4,462 B 増やすと、ヨットの帆がふくらみ、屋根に瓦が並び、手前の杭に浮き輪が掛かります。次に **Classic** と **Real** を切り替えると、桟橋の板の木目や、岩の周りの水の透明感を見比べられます。どちらを切り替えても視点とアニメーションの時刻を保ちます。

| [通常 · 4,473 B](https://yo4e.github.io/LittleL/studio.html?lang=ja&render=real) | [精密 · 8,935 B](https://yo4e.github.io/LittleL/studio.html?lang=ja&model=detailed&render=real) |
|---|---|
| ![通常の島。二軒の家とヨットが見える](docs/images/harbor-real-ja.jpg) | ![精密な島。窓の鎧戸、灯台の回廊、船室、桟橋から続く石段が見える](docs/images/harbor-detailed-ja.jpg) |

両方とも Real で描いた島です。[精密版](worlds/harbor-detailed.ll)は[通常版](worlds/harbor.ll)と同じ文法で書かれ、気球と夕暮れの差分も共通です。「コード」でどちらも編集できます。造形の切り替えは世界の文章を書き換える操作で、「元に戻す」が使えます。下書きがある間は切り替えが無効になり、独自の世界にはボタンが出ません。

[real.js](dist/real.js) は Real を選んだときに読み込みます。言語と両方の描画エンジンを合わせて非圧縮 **91,819 B**。エディター、作例、実行時のメモリは別です。「HTML」で保存すると、Real では両方の描画エンジンが入った単体ファイル、Classic では小さな Classic 専用プレイヤーができます。[描画の仕組みと測定条件](docs/real.md#日本語)

### ワールドを歩く

[白樺の小道を郵便局まで歩く](https://yo4e.github.io/LittleL/?lang=ja&render=real&walk=1)か、[桟橋から石段を上がってみてください](https://yo4e.github.io/LittleL/studio.html?lang=ja&model=detailed&render=real&walk=1)。上で振り返ると、岸からヨットが見えます。

| 白樺の森の郵便局 | 灯台の島 |
|---|---|
| ![白樺の小道の先に郵便局と赤いポストが見える](docs/images/walk-forest-ja.jpg) | ![桟橋に立って見た石段と家](docs/images/walk-pier-ja.jpg) |

4つの作例で **「歩く」** を選べます。**WASD** で移動し、ドラッグで見回します。**Shift** を押しながら移動すると早歩きです。矢印キーの上下で前後に移動、左右で旋回、**Q・E** で下と上を見られます。スマホでは左のスティックで移動し、別の指で見回します。**「俯瞰」か Esc** で元の視点に戻れます。アニメーションを止めたままでも歩けます。

足場や障害物は基本図形から推定します。砂漠の時計では階段を上がれます。空中庭園の歩行範囲は中央の東屋で、島の家はまだ中に入れません。公開サイトから保存する HTML でも歩けます。`dist/` の小さなオフライン版は従来どおりです。

### 秋の郵便局を描く試作　Painterly

[秋の郵便局](https://yo4e.github.io/LittleL/painterly.html?lang=ja)で「木の下」を選び、白い幹から枝をたどって、小枝についた数枚の葉を探してみてください。枝と葉のつながりまで描き、残りの葉は大きな色のまとまりで見せる。これが作者と AI で共有する [A2 の造形指針](studies/painterly/STYLE.md)です。

![金色の白樺が郵便局を囲む。赤いポストの隣のベンチに封をした手紙が置いてある](docs/images/painterly.jpg)

**Classic** と **Real** では元の森を、「造形のみ」では[新しい秋の森](studies/painterly/autumn.ll)を Classic で描きます。そこから **Painterly** に切り替えると、同じ秋の森で筆跡や光、輪郭の柔らかさを見比べられます。[この試作](studies/painterly/)は専用ページで開きます。体験サイトの初期表示は従来どおり Classic です。

### スタジオで遊ぶ

WebGL 2 対応のブラウザで[スタジオ](https://yo4e.github.io/LittleL/studio.html?lang=ja)を開けば、すぐに試せます。作例のボタンは保存済みの変更を再生します。編集は手元のブラウザにだけ反映され、サイトから AI サービスに自動で送信されることはありません。

体験サイトの初期表示は英語です。この日本語版のリンクからは日本語で開きます。画面上の「日本語」または「English」で、編集途中でも表示を切り替えられます。ブラウザのローカルストレージが使えるときは、次回も選んだ言語で開きます。

- **灯台の島**で「気球を呼ぶ」を押して、気球のかごとロープ、それから桟橋の右側で3本目の杭を探してみてください。「夕暮れにする」を押すと、沖に船団が現れます。
- **[空中庭園](https://yo4e.github.io/LittleL/studio.html?world=garden&lang=ja)**で「夜を明かす」と、花が閉じて鳥が空を渡ります。
- **[砂漠の時計](https://yo4e.github.io/LittleL/studio.html?world=sands&lang=ja)**で「水の都にする」を押すと、砂漠に水が満ち、天文時計が食を迎えます。

ドラッグで周回、ホイールかピンチでズーム、Shift＋ドラッグで平行移動。WASD で前後左右に、Q・E で上下に移動できます。形をダブルクリックすると、その一つだけ色を変えられます。

### 8行で世界を書く

「コード」を開き、「世界 .ll」の中身を次の8行に置き換えて「反映する」を押してください。

```text
little 1
view 4 3 8 0 1 0
water 0 #267588
ring towers 12 2
  rod column #eed9a3 .2 .12 2
  orb star #ffbe42 .28 .28 .28 at 0 2 0 bob .15 2~5
end
edit towers[2]/star tint #00d9ff
```

水面に12本の柱が輪になって立ち、てっぺんの玉がそれぞれの速さで上下します。周期は2〜5秒の範囲で、乱数の種と個々の ID から決まります。最後の行は3本目の玉だけを青くする指示です。`[2]` を `[5]` に変えると、青が6本目に移ります。[言語仕様を読む](docs/language.md)

タブを閉じると編集内容は消えます。「.ll」で編集用の文章を、「HTML」で一つの世界をそのまま再生できるファイルを保存できます。反映前の入力も `.ll` や `.json` の下書きとして残せます。

### AI と一緒に作る

1. 灯台の島で「コード」→「AIに渡す」を押すと、言語仕様と現在の世界をコピーできます。
2. 好きな AI に貼り付けて、たとえば「桟橋の左側、2本目の杭の先だけを黄色にして。ほかはそのままで」と頼んでみてください。
3. 返ってきた JSON を確認し、「差分 JSON」に貼り付けて「反映する」を押します。古い版への変更は受け付けないので、途中で世界が変わったときは新しい状態をコピーし直してください。

Little L に自然言語を解釈するモデルは入っていません。ローカルの AI やプログラムから自動で書き換える手順は[ライブ編集](docs/live.md)にまとめました。

### 見えなくなったポストを青くする

**[白樺の森の郵便局](https://yo4e.github.io/LittleL/?lang=ja)**で「遠ざかる」を押し、景色が落ち着いたら「ポストを青く」→「近くに戻る」と進んでください。同じ場所に、胴体だけが青くなったポストが現れます。

![白樺に囲まれた郵便局の前に、赤いポストと配達用の自転車](docs/images/grove-ja.jpg)

右上の数字にも注目してください。森の実験では、遠くの部品を描画用のデータから外しても、元の文章と変更の指示を残します。近づくとポストを組み立て直し、同じ `mail/post/body` に新しい色を塗ります。スタジオの通常の `near` は遠くの部品の描画を省き、確保した配列は保持します。[遠近の仕組みと測定結果](docs/distance.md)

### どこまで小さくできたか

各ファイルのサイズは MIT ライセンスの全文を含むオフライン版の値です。HTML は一つずつダウンロードして、そのままブラウザで開けます。オフライン版のスタジオと郵便局の操作画面は日本語です。体験サイトにはページ間の移動と言語切り替えの機能が加わります。

| オフライン版 | バイト数 | 内容 |
|---|---:|---|
| [little-l.mjs](dist/little-l.mjs) | 32,158 | 記述言語と描画エンジン。gzip で 13,212 B |
| [real.js](dist/real.js) | 59,661 | 必要に応じて追加で読み込む高精細描画エンジン |
| [flight.html](dist/flight.html) | 41,176 | 気球が浮かぶ灯台の島 |
| [grove.html](dist/grove.html) | 52,633 | 森の郵便局と遠近の操作画面 |
| [index.html](dist/index.html) | 98,212 | 三つの世界を編集できるスタジオ |

描画には5種類の基本形を使います。一つの世界は UTF-8 で 65,536 B、展開後は 8,192 ノードが上限です。小さな変更でも世界全体を検証します。Classic の標準設定で影と水面反射の両方を使うと、そのバッファだけで **1,835,008 B** が必要です。端末の総メモリ消費や更新時のピークは未計測です。

空中庭園と砂漠の時計は別々の AI セッションが書きました。もう一つのセッションで、動いている灯台の島に気球を追加しました。試験1回の記録では、依頼を用意してから応答を受け取るまで**約47秒**、その応答を送ってブラウザで反映を確認するまで **199 ms**。起動やファイルの受け渡しを含む値です。[実験記録と画像、検証の限界](docs/evaluation.md)

### 開発する

Node.js 22 を使用します。依存パッケージはありません。

```sh
node tools/build.mjs
npm test
node tools/bench.mjs
node tools/live.mjs worlds/harbor.ll
```

単体で配れる HTML を作るには `node tools/export.mjs worlds/harbor.ll my-world.html` を実行します。既存ファイルは上書きしません。任意のブラウザ試験には Chrome を用意し、`node tools/browser-test.mjs --timing --native` を実行します。`--native` を外すとソフトウェア描画になります。実行ファイルのパスは `CHROME_BIN` で指定できます。

オフライン版は `src/`、`studio/`、`docs/language.md`、`worlds/`、`LICENSE` から生成します。試作段階のため、文法の変更時は作例と回帰試験を実行してください。

| 資料 | 内容 |
|---|---|
| [言語仕様](docs/language.md) | 形、座標、材質、反復、動き、個別の変更、版付き差分 |
| [作例](worlds/) | 編集用の `.ll` と変更用の `.json` |
| [ソース](src/)・[配布モジュール](dist/little-l.mjs) | 解析・展開、姿勢計算、WebGL 2、GLSL。公開する機能は `World`、`compile`、`limits`、`Renderer` |
| [組み込みと構成](docs/architecture.md)・[ライブ編集](docs/live.md) | 最小の使用例、処理の流れ、外部プログラムから変更する手順 |
| [遠近と再生成](docs/distance.md)・[実験記録](docs/evaluation.md) | 遠方の部品の破棄と復元、AI の応答、速度とメモリの測定 |
| [体験サイト](docs/pages.md) | GitHub Pages 版の生成、動作確認、更新方法 |
| [研究課題](docs/context.md) | 4der の構想、Petite Tomatoes と共通する部分、別々に測る項目 |
| [論文調査](docs/literature.md)・[既存システム](docs/systems.md) | 先行研究、ほかのエンジンや言語との比較と小実験 |

### ライセンス

[MIT License](LICENSE) · Copyright (c) 2026 Yoshie Yamada

Little L のコードや同梱の作例を再配布するときは、著作権表示とライセンス文を残してください。配布モジュールと各 HTML、スタジオや CLI で書き出した単体 HTML には、エンジンのライセンス全文が入ります。

自分で書いた世界の利用条件は自分で決められます。編集用の `.ll` ファイルには世界の記述だけが入ります。
