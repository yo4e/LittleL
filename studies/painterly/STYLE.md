# Little L · A2 Painterly

**Readable from across the clearing. Believable when you stand underneath.** Use A2 as a direction for the whole world. The palette, season and subject can change.

## A scale for the artist or AI

| Abstraction | What to draw | A birch |
|---|---|---|
| A3 · Classic | A silhouette and a few bold signs. | A pale trunk and a simple gold crown. |
| **A2 · Painterly** | **Show how the large forms connect. Group small features into patches of colour.** | A tapering trunk, forks, open sky between layered crowns and a few leaves on a twig. |
| A1 · Observational | A close study of a particular specimen, including material and growth patterns. | Characteristic bark, leaf edges, veins and translucency. Outside this study. |

Higher numbers mean more abstraction. These are art directions. They are comments in a Little L 1 file. The existing Real renderer is a comparison option, independent of this scale.

## Drawing at A2

1. Start with one dominant silhouette. Find two to four supporting forms and a single family of small accents per motif. Treat these counts as a starting point. If removing a detail barely changes how the object reads, leave it out.
2. Follow the support. A twig starts inside a fork. Its tip enters a cluster. A few individual leaves share a stem and pivot with it. Leave an opening between boughs. Keep the outer contour soft. Avoid spikes, evenly scattered leaf stamps and loose parts.
3. Use the same reasoning everywhere. Give a house a roof overhang, a recessed doorway and one readable sign. On a sailboat, run the sail along a mast seated in the hull. Omit roof grain, tiny lettering, individual planks and rope fibres.
4. Choose a warm light, cooler shadow and a quieter distance. Give each viewing distance one focal point. The post box draws the eye from the path. A letter on a bench may reward a closer look without competing with it. Use a few broad values per mass. Paint marks follow the form. Save fine contrast for the accents.
5. In `.ll` use `def` and `use` for connected parts. Keep IDs and seed stable across revisions. Vary angles and spacing within a small range. Group motion at the joint. Use `near` on optional details only. It skips drawing and does not free the compiled nodes. In this study `leaf` is a material. Write each visible spray explicitly.

## Three checks before handing back a world

- **Post office · 5**. At thumbnail size the red post box and envelope lead the eye. Tree crowns frame the roof.
- **Birch · 6**. Trace a pale trunk through a fork into two masses. Look for sky between branches. Repeat in Form only with Classic shading.
- **Canopy · 7**. Orbit and play the wind. The small leaves stay on their twig. The underside still has a clear shape. Walk away and return. Removing the small accents should leave the same tree.

Fix the silhouette or the joint first if a check fails. For another subject choose equivalent wide, walking and underside views. State which checks were actually performed.

**AI handoff** — Follow the user's requested change at A2. Return a complete valid Little L 1 file unless a patch was requested. Preserve unrelated IDs, camera, seed and edits. Prefer the smallest change that supports the idea. Check the expanded node count as well as UTF-8 bytes. If the compiler is available use `new World(source).scene.nodes.length`. Label estimates. The illustration pass belongs to this viewer. `Painterly` and `A2` are not new language keywords.

---

# Little L の造形指針　A2 Painterly

**遠くからはひと目で分かり、下から見上げても、どうつながっているかが分かる。** 季節や色を変えても、世界全体で同じ程度に省略する。

| 抽象度 | 描くところ | 白樺なら |
|---|---|---|
| A3　Classic | 大きな輪郭と、特徴を示す数個の形。 | 白い幹と金色の樹冠。 |
| **A2　Painterly** | **大きな形のつながりまで。細部は色のまとまりにする。** | 先細りの幹、枝分かれ、空が透ける葉の重なり。小枝には数枚の葉。 |
| A1　観察画 | 特定の個体の育ち方や材質まで。今回の範囲外。 | 樹皮のめくれ、葉の鋸歯や葉脈、透け方。 |

数字が大きいほど抽象的。これは作者とAIの間で共有する目安で、ファイルにはコメントで残す。既存の Real は描画方式の比較用。A1 に相当するという意味はない。

## A2 で形を作る

1. 一つのモチーフごとに、主な輪郭を一つ、それを説明する形を二〜四つ、小さな見どころを一種類から始める。数は目安。外しても何を描いたかが変わらない細部は省く。
2. 支えをたどる。枝の分かれ目から小枝を伸ばし、先端を葉の塊に入れる。数枚の葉には軸を通し、一緒に揺らす。枝と枝の間は空を残し、輪郭は柔らかく。球の表面に等間隔の突起を並べたり、空中に部品を浮かせたりしない。
3. ほかの物にも同じ基準を使う。家は軒、入口の奥行き、ひと目で読める看板まで。ヨットは船体に立つマストと、それに沿う帆まで。屋根の粒子、細かい文字、板一枚ずつの継ぎ目、ロープの繊維は省く。
4. 日なたは暖かく、影は少し涼しく、遠景は淡く。見る距離ごとに主役を一つ決める。遠くからは赤いポスト、近づくとベンチに置かれた一通の手紙に気づく、という具合にする。大きな面は数段の明暗で描き、筆跡は形に沿わせる。細かい明暗差は見どころに絞る。
5. `.ll` では `def` と `use` でまとまりを作る。修正時は ID と seed を保つ。角度や間隔を狭い範囲で変え、揺れの支点を接合部に置く。`near` は省略してもよい部分だけに使う。描画を省いても展開済みノードは残る。この試作の `leaf` は材質。見せたい葉の房は形として書く。

## 完成前に三つの距離で見る

- **郵便局・5**　縮小しても赤いポストと封筒に目が行く。木が屋根を縁取っている。
- **白樺・6**　白い幹から二股の枝を通って葉の塊まで目で追える。枝の間に空が見える。「造形のみ」の光でも確かめる。
- **木の下・7**　回り込んで風を動かす。小さな葉が枝から離れず、下からも形が読める。歩いて離れ、戻ってみる。細かな葉を省いても同じ木に見える。

迷ったらまず輪郭と接合部を直す。別の題材でも全景、歩く高さ、裏側を選ぶ。実際に確認できた範囲を伝える。

**AIへ**　指定の変更を A2 で行う。差分の指定がなければ Little L 1 として読める全文を返す。関係のない ID・視点・seed・既存の edit を保ち、目的に必要な部分だけを変える。UTF-8 のバイト数と展開後のノード数を確認する。コンパイラが使える場合は `new World(source).scene.nodes.length` で数え、概算は概算と明記する。絵画調の光と筆跡は専用ビューアが描く。`Painterly` や `A2` を言語の命令として追加しない。
