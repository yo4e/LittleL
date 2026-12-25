# Little L とプチトマト形態文法の研究課題

Little L で確かめたいのは、**小さな共通エンジンを固定したまま、AI が短い記述だけで新しい物を作り、動いている世界の一部をすぐに変えられるか**。題材が増えたときに、どこにどれだけの記述と処理が増えるのかを調べる。

## 公開資料から分かること

[4der の構想](https://github.com/yo4e/4der/blob/bb296ac6c671a9a39a75bfa0baee627efdd6ab67/docs/VISION.md#L3-L21)には、人と AI が一緒に過ごせる個人の場所が描かれている。景色が変わっても昨日の出来事や持ち物が残り、[AI が不在でも世界は続く](https://github.com/yo4e/4der/blob/bb296ac6c671a9a39a75bfa0baee627efdd6ab67/README.md#L36-L47)。この時点では[構想段階](https://github.com/yo4e/4der/blob/bb296ac6c671a9a39a75bfa0baee627efdd6ab67/README.md#L56-L60)にある。

[Petite Tomatoes の目標](https://github.com/yo4e/PetiteTomatoes/blob/9a7a88f536928263b5bae9a44be3ef27579aec58/NORTH_STAR.md#L11-L31)にも、AI による未知の形の追加とその場での編集が含まれる。[PTSG 0.2](https://github.com/yo4e/PetiteTomatoes/blob/9a7a88f536928263b5bae9a44be3ef27579aec58/PTSG.md#L7-L49) は、メタボールと三角形による共通表現、作り手をまたぐ造形品質、観察者ごとの細部の選び方を定める設計草案。物の表示名に依存しない描画や、[固定 ID・版・種による局所編集と再現](https://github.com/yo4e/PetiteTomatoes/blob/9a7a88f536928263b5bae9a44be3ef27579aec58/PTSG.md#L74-L87)も既に提案されている。これらだけで Little L 独自の成果とは言えない。

[旧版の標本 T1](https://github.com/yo4e/PetiteTomatoes/blob/9a7a88f536928263b5bae9a44be3ef27579aec58/ptsg/checks.md#L7-L17) では、二つの実装が同じ誤った形まで再現した。再現性と造形の正しさは別に評価する。[視覚・聴覚を各 500,000 B に収める条件](https://github.com/yo4e/PetiteTomatoes/blob/9a7a88f536928263b5bae9a44be3ef27579aec58/BUDGET.md#L11-L21) は Petite Tomatoes の目標であり、Little L のプログラムのファイルサイズとは測る対象が違う。

## Little L での検証案

1. **汎用性**　エンジンを固定してから、例にない形を AI に注文する。例えば[二つの膨らみを穴のある膜で結ぶ課題](https://github.com/yo4e/PetiteTomatoes/blob/9a7a88f536928263b5bae9a44be3ef27579aec58/ptsg/unnamed.md#L5-L26)で、左右の接合と穴の貫通を別々に判定する。専用コードを追加した場合は、その量と理由を残す。
2. **小ささ**　エンジン本体、作例、編集差分の UTF-8 バイト数を分け、図形を列挙した場合と比較する。反復を短く書けても、展開後の図形数や作業メモリは増えうる。
3. **応答性**　AI への注文から記述の到着まで、受理から変更が映った最初のフレームまでを別々に測る。保存済み入力の再生で測れるのは後者だけ。初回の受理率と修正回数も残す。
4. **継続性**　片方の形だけを編集し、不正な次の編集を与え、保存・再読込する。直前の成功した編集と周囲の形が保たれるかを照合する。

## 2026年12月25日：Petite Tomatoes との役割分担

両プロジェクトは、同じ目標を競うものではなく、異なる層の問いを扱う。

- **Little L** は、人間や AI が短い記述から世界を作り、対話中に即時に変更できることを追う。記述・配布データの軽さ、読み書きの容易さ、生成と編集の応答性を優先する。写実性を主目的にはしない。
- **[Petite Tomatoes](https://github.com/yo4e/PetiteTomatoes)** は、現実世界に迫る造形品質を、観察距離に応じた生成・破棄と小さな保持量の中で実現するライブラリを目指す。造形手法をメタキューブ等に固定せず、メタボール、三角形、筒状メッシュ、シェーダーなど対象に合う手法を選ぶ。作り手や AI ごとの作風は残し、品質水準を共有する。

将来、Little L の世界記述から Petite Tomatoes の造形機能を呼び出す連携は考えられる。ただし、共通 API、統合方式、実装計画はまだ決めていない。両者の責務と評価指標を混同しない。

Petite Tomatoes 側の詳細な研究方針は [RESEARCH_DIRECTION_2026-12-25.md](https://github.com/yo4e/PetiteTomatoes/blob/main/RESEARCH_DIRECTION_2026-12-25.md) を参照。
