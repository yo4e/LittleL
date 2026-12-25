# Birchwood Post Office · A2 Painterly

[Open the study](https://yo4e.github.io/LittleL/painterly.html?lang=en) or build **Painterly.html** for offline use in a WebGL 2 browser. The original worlds and the studio keep their existing controls. A link on the post office page opens this study.

| Key | World | Rendering |
|---|---|---|
| 1 · Classic | Original grove | Classic |
| 2 · Real | Original grove | Real |
| 3 · Form only | Autumn study | Classic |
| 4 · Painterly | Autumn study | Painterly |

Try **6 → 1 → 3 → 4**, then **7**. The camera stays put across rendering changes. The new recipe changes the modelling, palette, sun and planting. Compare **3 and 4** to isolate the rendering pass. The tree's crown outline also changes slightly in this pass. This study uses a matte `#fff6da` swatch on rods longer than 0.45 m for birch markings. Large `leaf` orbs get softly uneven edges. Individual twigs and leaves live in the source.

- **5, 6, 7** recall the clearing, birch and canopy. Drag to orbit. Scroll to zoom. Shift-drag to pan. Select Walk and use WASD. Drag to look around. Esc leaves Walk. H hides or restores controls.
- **Copy for AI** copies [the guide](STYLE.md), the language reference for the selected UI language and the current A2 source. Nothing is sent. Paste a replacement world via **</>**. The example button fills the editor again. Apply to display it.
- **.ll** downloads the active recipe. Changes live in this tab until reload. The source runs in the standard Classic renderer. Keep this HTML to see the painterly lighting. The byte count covers UTF-8 world text only.

The bench and letter by the door came from a second AI working from the guide, the language reference and the recipe. Its 19-line addition reuses the envelope on the sign. Try removing the final `group waiting` block to see how little of the main silhouette depends on this accent. This is one example of a handoff.

At the study's Post office view, 1350 × 854 and time zero, the standard `Batch.update` reports 427,616 triangles for the original source and 776,458 for the study. The source grew from 11,235 to 12,967 bytes. These triangle counts describe a single geometry batch before additional render passes. They do not measure frame time. The study expands to 6,657 of 8,192 nodes.

From the repository root with Node.js 22 or newer, use the checked-in distributions.

```sh
node studies/painterly/build.mjs
node --test studies/painterly/model.test.mjs
```

The output is `.local/outputs/Painterly/Painterly.html`. The tests check branch and spray attachment on the analytic shapes at three times and repeatable instance data at a fixed time after a round trip. Inspect the rendered silhouettes, shadows and joints in the browser.

---

## 白樺の森の郵便局　A2 Painterly

[公開版を開く](https://yo4e.github.io/LittleL/painterly.html?lang=ja)か、手元で生成した **Painterly.html** を WebGL 2 対応ブラウザで開く。元の森の「Painterly で比較」からも移動できる。

まず **6 → 1 → 3 → 4** で同じ白樺を見比べ、**7** で木の下へ。1 と 2 は元の世界の Classic と Real。3 は新しい世界を Classic で描く「造形のみ」。4 は同じ世界を Painterly で描く。新しい世界には形のほかに配色・日差し・植栽の変更もある。描画だけの差は 3 と 4 を比べる。

- 5 で郵便局に戻る。ドラッグで回転、スクロールでズーム、Shift＋ドラッグで平行移動。「歩く」で WASD とドラッグ、Esc で俯瞰に戻る。H で操作表示を切り替える。
- **AIに渡す** で[造形指針](STYLE.md)・表示言語の文法・編集中の A2 の全文をコピーする。外部への送信は行わない。返ってきた全文は **</>** で貼り付ける。「作例を挿入」→「反映する」で初期の作例に戻せる。
- **.ll** は表示中の世界を保存する。編集内容はこのタブで再読み込みするまで有効。画面のバイト数は世界のテキストだけ。標準版でも形は読める。筆跡と陰影を含めて見るにはこの HTML を使う。
- この試作では長さ 0.45 m 超の `#fff6da matte` の棒に樹皮を描き、大きな `leaf` の楕円体の縁を少し崩す。枝や小さな葉の配置は [autumn.ll](autumn.ll) にある。

入口のベンチと手紙は、造形指針・文法・作例を読んだ別の AI に依頼したもの。末尾の19行で看板の封筒を再利用した。最後の `group waiting` ブロックだけを外すと、全景の輪郭を保ったまま見どころが一つ消える。引き継ぎを試した一例。

今回の「郵便局」の視点、1350 × 854、時刻 0 で、世界記述は元の 11,235 B から 12,967 B に増え、標準の `Batch.update` が返す三角形は 427,616 枚から 776,458 枚に増えた。影などの追加描画を含める前の一回分で、速度は未計測。展開後は上限 8,192 ノードのうち 6,657 ノードを使う。

再生成と検査には上記コマンドを使う。テストは揺れの三時点で数式上の接続と、同じ時刻に近くと遠くを往復したときの描画入力を確認する。描画後の輪郭、陰影、接合部の見え方はブラウザで見て判断する。
