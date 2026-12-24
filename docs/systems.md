# Little L が借りられる仕組みと、比較に使える既存システム

2026年12月25日（日本時間）に確認した開発者・標準化団体の一次資料と、独立した小規模実験をまとめた。年は各節で示した発表・版・資料の年。導入案や評価案は Little L への提案であり、各製品の実測値や今回の実装済み機能とは区別する。

**最初に比べたいのは、同じ世界を何度も編集する総費用。** 短い規則があれば大量の物体を置ける。難しいのは、そのうち一つを AI が変更した後、視点を動かしてもその変更と周囲の形が両方残ることだ。生成・編集・描画のどこでデータが増えるかを分けて調べる。

## 1. AI が書くものを決める

### Structure Synth / EisenScript

Mikael Hvidtfeldt Christensen の[言語設計の説明（2007年）](https://blog.hvidtfeldts.net/index.php/2007/07/structuring-structure-synthesis/)と[リファレンス（2010年更新）](https://structuresynth.sourceforge.net/reference.php)が、短い規則で3D形状を作る直接の先例。再帰、同名規則の重み付き選択、深さ・生成数の上限、seed、規則の呼び出し枝ごとの乱数列を備える。

- **採用候補**　上限付き反復と、個体や枝ごとの独立した乱数列。親の安定した ID・枝の役割・子の ID・生成器の版から乱数の初期値を定める。木の追加で他の木が変わる、遠方の枝を省くと手前の枝も変わる、といった挙動を試験する。
- **注意点**　100回の反復を3段重ねると末端は100万個になる。入力バイト数に加え、展開前に総生成数・深さ・作業量を見積もり、規定値を超える命令を止める。上限を AI が自由に引き上げられないようホスト側でも制約する。

### A-Frame

A-Frame の[1.7.0（2025年）](https://github.com/aframevr/aframe/releases/tag/v1.7.0)では、[エンティティとコンポーネントの組み合わせ](https://aframe.io/docs/1.7.0/introduction/entity-component-system.html)で物体を記述できる。[エンティティ API](https://aframe.io/docs/1.7.0/core/entity.html)では材質の色だけを変更したり、未指定の属性をリセットしたりできる。

- **採用候補**　形、配置、材質を別々に指せるようにする。部分変更時に省略した値が残るかを明記し、物体全体の置き換えと区別する。
- **比較**　同じ球・柱・配置を使って1個の色変更を各方式で行い、変更に必要な入力長、作り直した形状数、反映時間を測る。一枚の葉ごとに DOM ノードを置く設計は前提にしない。

### OpenUSD

Pixar は[2016年に USD を公開](https://openusd.org/release/press_opensource_release.html)した。[OpenUSD の概要](https://openusd.org/release/intro.html)では、元資産と上書き情報を合成するレイヤー、必要時に読み込み・解放できる payload、名前空間の変更で上書き先を失う問題を説明している。

- **採用候補**　生成規則と、観測後に加えた変更を別に保存する。近景キャッシュを破棄しても、伐採した木の ID と削除の記録は残す。表示名や配列の順序を対象の識別子にすると、改名や挿入で対象を取り違える。
- **費用**　変更の履歴は膨らむ。復元用の完全な状態を定期的に保存し、以降の差分だけを再生する案を、履歴の総量と復元時間で評価する。

### JSON Patch

P. Bryan・M. Nottingham 編、[IETF RFC 6902（2013年）第3〜5節](https://datatracker.ietf.org/doc/html/rfc6902#section-3)。操作列を順に適用し、`test` で現在値を検査できる。第5節の原子性の説明は HTTP PATCH に関するもの。ローカルで順に代入するだけでは巻き戻しは起こらない。

- **採用候補**　差分の対象版を先に検査する。候補状態で全件の参照・型・上限を調べ、成功時だけ一括で表示に反映する。規格を一部参考にした独自形式なら RFC 互換を名乗らない。
- **試験**　2件目だけ不正な編集、同じ差分の再送、古い版への遅着で、編集中の世界が壊れないかを確認する。検査中の旧状態と候補状態の同居もピーク容量に含める。

## 2. 形と値を別々に更新する

### Shader Park

Torin Blankensmith・Peter Whidden による [Shader Park の資料（著作権表示は2023年）](https://docs.shaderpark.com/)と[実装](https://github.com/shader-park/shader-park-core)。JavaScript の短い記述から対話的な2D・3Dシェーダーを作る。[input()](https://docs.shaderpark.com/references-js/input/input) は内部で uniform を生成し、値の変更時にシェーダーを再コンパイルせずに済む。

- **採用候補**　色、時刻、風の強さなどの変更は既存シェーダーのパラメーターに送る。形状の演算を追加したときと、値だけ変えたときとで、コンパイル回数と停止時間を分けて測る。
- **境界**　自由な JavaScript の実行は今回の比較に必要ない。AI が選ぶ命令や関数を列挙し、型と範囲を検証してから固定の描画処理に渡す。

### glTF 2.0 と EXT_mesh_gpu_instancing

Khronos Group は[glTF 2.0 を2017年に公開](https://www.khronos.org/news/press/khronos-releases-gltf-2.0-specification)。その上の[インスタンシング拡張](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Vendor/EXT_mesh_gpu_instancing/README.md)では、同じメッシュを共有し、位置・回転・スケールを個体ごとに渡せる。公式の実装上の注意は、まとめて描くと視野外の個体を落としづらくなる点にも触れている。

- **容量の基準**　3成分の位置、4成分の回転、3成分のスケールを全て32ビット浮動小数で保持する例は、1個あたり40 B、1,024個で40,960 B。位置だけなら12,288 B。これは属性だけの算術例で、拡張の必須容量ではない。メッシュ、材質、索引、ヘッダーや CPU への複製は別に数える。
- **比較**　同じ森を個別描画、全体を一括描画、区画ごとの一括描画で比較する。森の端から外を向くケースを入れ、描画呼び出し数と実際に送った個体数を併記する。

## 3. 「極小」の単位を揃える

### OGL

Nathan Gordon の小型 WebGL ライブラリ。作者の[コミット履歴](https://github.com/oframe/ogl/commits)では 1.0.11 が2025年1月27日。[README の容量表](https://github.com/oframe/ogl#readme)は縮小・圧縮後のダウンロード量の概算を Core 8kb、Math 6kb、Extras 15kb、計29kb と表記する。単位は原表記で、同ページの Math 本文には8kbという記載もある。

- **比較**　ライブラリの公称値から勝敗を決めない。実際に使う機能を同じ条件で組み込み、使用しないコードを除いた後の未圧縮 B と gzip B を測る。Little L 側も解析器、描画器、シェーダー、操作画面、例題を含む範囲を明示する。

### DR1V3N WILD / js13kGames

Frank Force の[2024年の制作記録とソース](https://github.com/KilledByAPixel/Drive13K)には、手続き的に作る木・岩・風景と、競技版と GitHub 版の機能差が記載されている。[大会の2026年規則](https://js13kgames.com/rules)は、通常枠のコードとアセットの ZIP に13,312 Bという上限を置く。これは競技規則の例で、2024年作品の実測値ではない。

- **比較**　単一の作品に必要なプログラムと、異種の世界を共通の処理で扱えるプログラムを分ける。森、街、抽象彫刻を追加するたびに、共通コードが何 B 増えたかを調べる。ZIP のサイズから実行中のメモリ量は推測できない。

## 4. AI と描画の間に何を渡すか

### MCP for Blender

[ahujasid のコミュニティ実装](https://github.com/ahujasid/mcp-for-blender)は Blender 内のアドオンと Python サーバーを接続し、AI によるオブジェクトの生成・編集・削除と複数視点からの確認を扱う。[旧名 blender-mcp の配布履歴](https://pypi.org/project/blender-mcp/#history)には2025年の公開版があり、2026年に名称変更が案内された。

- **採用候補**　AI に結果を返す。現在の版、変更した ID、展開数、容量、失敗箇所を小さな応答にまとめる。位置関係や見た目が判断できない場合だけ画像を添える。ホストの汎用コード実行は不要。
- **比較**　修正のための往復回数と、画像を含む総送受信量を測る。接続プログラムだけの重さ、Blender 本体、AI モデルの費用は区別する。

### World Labs の Marble / World API

[2026年1月の公式発表](https://worldlabs.ai/blog/announcing-the-world-api)は、テキスト・画像・動画から探索可能な3D世界を生成する API を紹介した。[同年3月の設計論「3D as code」](https://worldlabs.ai/blog/3d-as-code)は、生成モデルが構造を提案し、再現性の重要な処理を外部エンジンに任せる構成も論じている。Marble の出力例には Gaussian splat やメッシュがある。ここでは発表当時の設計を参照し、サービスの現時点の提供状況や生成性能は評価していない。

- **比較**　「AI が世界を作る」「生成と実行を分ける」という発想には先例がある。Little L では、短い規則・局所変更・視点移動後の一致を同時に保つ費用を測りたい。生成された3D資産を読み込む方式とも、初回生成の待ち時間、受信量、特定の1本だけを編集する手間を揃えて比較する。

## 小実験　1,024本の柱の高さを変更する

Little L の描画実測とは独立した、記述形式の比較。32×32の格子に高さ1の柱を置き、先頭から n 本だけ高さ2にする。版7から版8への変更を3通りで表し、展開結果が一致することを確認した。

- **全件**　全 ID の位置と高さを列挙した完全な状態。
- **規則＋例外**　格子と標準の高さを指定し、異なる高さだけを ID で保存した完全な状態。ID の付け方と座標の計算は受信側で既知とする。
- **差分**　版7が手元にある場合の JSON Patch。版の検査と更新も含む。

各セルは **UTF-8 の B ／ 個別に gzip 圧縮した B**。Node.js 22.23.4、zlib 1.3.1-e00f703、圧縮レベル9で測定。圧縮器の版によって値は変わり得る。

| n | 全件 | 規則＋例外 | 差分 |
|---:|---:|---:|---:|
| 1 | 28,989 ／ 3,368 | 61 ／ 74 | 128 ／ 90 |
| 32 | 28,989 ／ 3,362 | 300 ／ 139 | 1,638 ／ 173 |
| 512 | 28,989 ／ 3,360 | 4,552 ／ 1,083 | 25,570 ／ 1,381 |
| 1,024 | 28,989 ／ 3,367 | 9,184 ／ 2,138 | 51,194 ／ 2,714 |

1本の変更では、既存の版に対する差分より規則で書き直した完全な状態のほうが短かった。全件変更のときは、未圧縮では差分が全件列挙より長く、gzip 後には順が逆転した。さらに、全件を高さ2にする場合は標準値を2にして例外を空にできる。本表ではあえて標準値を固定した。

**設計への示唆**　「常に差分」と決める前に、規則そのものの変更、例外の追加、完全再送のうち、実際の回線・受信側で安いものを選ぶ。完全な状態を送っても、安定 ID があれば描画器は変更箇所だけを差し替えられる。格子と連続 ID は圧縮に有利であり、自然形状やランダムな対象選択への一般化は未検証。共通の生成器、モデルへの入力、展開後のメモリ、フレーム時間は表に含まない。

<details>
<summary>再現用コード（Node.js で .mjs として実行）</summary>

```js
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
function bytes(data) {
  const src = Buffer.from(JSON.stringify(data))
  return [src.length, gzipSync(src,{level:9}).length]
}
const field = height => Object.fromEntries(Array.from({length:1024},
  (_,i) => ['p'+i,{x:i%32,z:i>>5,h:height(i)}]))
for (const n of [1,32,512,1024]) {
  const nodes = field(i => i<n ? 2 : 1)
  const overrides = {}, ops = [{op:'test',path:'/rev',value:7}]
  for (let i=0; i<n; i++) {
    overrides['p'+i] = 2
    ops.push({op:'replace',path:'/nodes/p'+i+'/h',value:2})
  }
  ops.push({op:'replace',path:'/rev',value:8})
  const recipe = {rev:8,grid:{nx:32,nz:32,h:1},overrides}
  const base = {rev:7,nodes:field(() => 1)}
  for (const {op,path,value} of ops) {
    if (op==='test') assert.equal(base.rev,value)
    else if (path==='/rev') base.rev=value
    else base.nodes[path.split('/')[2]].h=value
  }
  assert.deepEqual(base,{rev:8,nodes})
  assert.deepEqual(nodes,field(i => overrides['p'+i] ?? recipe.grid.h))
  console.log(n,bytes(base),bytes(recipe),bytes(ops))
}
```

検証部分はこの例が生成する3種類の操作だけを扱う。汎用 JSON Patch 評価器として外部入力に使うことは想定していない。

</details>

## 次に実機で測る最小セット

| 問い | 実験 | 記録するもの |
|---|---|---|
| 小さいか | 同じビルドで空の世界、森、街、彫刻を切り替える | 共通コード、追加規則、差分の未圧縮 B と圧縮 B。CPU・GPU の保持量と更新時ピークは別列 |
| すぐ反映されるか | 保存済みの同じ変更を100回送り、次にモデルを接続して同じ課題を繰り返す | 入力開始→命令受領、受領→反映フレーム、フレーム時間の中央値・95パーセンタイル。実際に表示した時刻と描画命令の送出時刻を区別 |
| 連続性はあるか | 1本の木を削除し、遠ざかって別の木を追加して戻る | 編集内容の維持、未変更 ID の形状一致率、同じ端末での同視点画像差。別端末では形状と画素の一致を分ける |
| AI が扱えるか | 同じモデル・入力上限で局所編集を複数回試す | 文法の受理率、対象の正しさ、巻き添え変更数、失敗時の旧状態の維持、再試行回数、入力と出力のトークン数 |

実験ごとにシーン、seed、生成器の版、画面解像度、端末、ブラウザを固定する。初回コンパイルを含む値と、初期化後の値を分ける。モデルを接続しない再生試験から、自然言語入力への応答速度を推定しない。
