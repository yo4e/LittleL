# Little L の先行研究と比較実験

調査日 2026-12-25（日本時間）。AI による 3D 世界の部分編集、形状の記述、必要な範囲だけを描く技術から、設計判断に関わる 12 件を選んだ。数値は各著者の実験結果。題材、機器、時間の起点が異なるため、論文間の性能順位には使えない。以下の Little L 向けの案は検証課題であり、現時点の実装や測定結果を表すものではない。

**結論**　言葉で動作中の世界を変える仕組み、短い手続きで形を作る言語、局所編集、視点に応じた生成にはそれぞれ先例がある。Little L で検証する価値があるのは、**共通の描画器を小さく保ったまま、例にない形を作れ、後の指示でその一部だけを変えられる範囲**だ。今回の調査から、この組み合わせが世界初だとは判断できない。

## 先に押さえたい三つの区別

| 問い | 先例から分かること | Little L で分けて記録するもの |
|---|---|---|
| 記述が正しければ編集も成功か | HDSL では文法上は両方式とも全件成功でも、巻き添えになった物体数に差があった。 | 構文、意図した変更、指定外の変更、失敗後の状態 |
| 「リアルタイム」は何の時間か | Proc3D の記述生成は秒単位、Incremental3D のグラフからメッシュへの変換はミリ秒単位。測っている工程が異なる。 | 指示から差分到着まで、検証と展開、描画命令の送出、表示を確認できるまで、連続描画中のフレーム時間 |
| 小さな記述ならメモリも小さいか | Kuth らの樹木データは 51 KiB。草なども含む処理全体の一時領域は同じ実験で 1.5 GiB に達した。 | 実行コード、世界記述、差分、展開後の CPU・GPU 常駐、更新時の一時領域とピーク |

## 1　言葉から世界を作り、動かしながら直す

### 1.1　部分編集をどう評価するか

Letian Li, Chao Shen, Shuzhao Xie, Chenghao Gu, ZhengXiao He, Yu Meng, Xin Yang, Wenyuan Jiang, Zhi Wang（2026）[HDSL: A Hierarchical Domain-Specific Language for Structured 3D Indoor Scene Generation and Localized Editing with LLM Agents](https://aclanthology.org/2026.aacl-long.247/), IJCNLP–AACL。[論文の表 4](https://aclanthology.org/2026.aacl-long.247.pdf)

親からの相対座標で部屋、領域、家具などを階層化し、指示に関係する部分木を検索して書き換え、元の場面と統合する。室内の同じ 30 件の指示で、部分編集と全面書き換えの文法妥当率はともに 100%。一方、編集あたりの対象外削除は 0.17 件と 1.33 件、実行時間は 50.5 秒と 158.4 秒だった。外部の 3D 素材の検索や配置の調整も行う仕組みで、入力直後の画面更新を測った数値ではない。

**設計への示唆**　対象 ID と変更前の版を明示し、局所編集と世界全体の再出力で、指定外の削除・移動・色の変更を別々に数える。親を動かせば子の世界座標も変わるので、編集対象にどの子孫を含めるかは試験前に決めておく。

### 1.2　生成させる記述はどの程度短くできるか

Fadlullah Raji, Stefano Petrangeli, Matheus Gadelha, Yu Shen, Uttaran Bhattacharya, Gang Wu（2026）[Proc3D: Procedural 3D Generation and Parametric Editing of 3D Shapes with Large Language Models](https://arxiv.org/abs/2601.12234), arXiv プレプリント。[論文の表 1](https://arxiv.org/pdf/2601.12234)

一個の物体を、操作と編集可能なパラメータを持つグラフで表す。著者の比較では、この形式でコンパイル成功率 89%、平均 702 トークン、生成時間 9 秒。生成済みの形のパラメータを動かす操作と、モデルに初めから形を生成させる処理には別のコストがある。

**設計への示唆**　同じ物体について、幾何の列挙と反復を使う記述の両方を生成させる。出力のバイト数とトークン数、初回の受理率、手直し回数、展開後の図形数を測る。命令名の短縮でモデルの誤りが増える可能性も調べる。

### 1.3　動作中の世界に指示を出す

Fernanda De La Torre, Cathy Mengying Fang, Han Huang, Andrzej Banburski-Fahey, Judith Amores Fernandez, Jaron Lanier（2024）[LLMR: Real-time Prompting of Interactive Worlds using Large Language Models](https://doi.org/10.1145/3613904.3642579), CHI。[著者の実演](https://llm4mr.github.io/)・[本文](https://arxiv.org/abs/2309.12276)

Unity 上で、場面の把握、計画、C# コード生成、検査と修正を分担させ、既存の物体や挙動を対話で変更した。強力なゲームエンジンの機能を呼び出せることが表現力を支えている。

**設計への示唆**　最初はモデルに渡す情報を対象周辺の要約、使える命令、直前のエラーに絞り、許可した操作だけを解釈する。任意コードの実行は見送る。命令が足りず表現できなかった要求も、失敗例として保存する。

### 1.4　シーンの意味をどこまで持つか

Yunzhi Zhang, Zizhang Li, Matt Zhou, Shangzhe Wu, Jiajun Wu（2025）[The Scene Language: Representing Scenes with Programs, Words, and Embeddings](https://openaccess.thecvf.com/content/CVPR2025/papers/Zhang_The_Scene_Language_Representing_Scenes_with_Programs_Words_and_Embeddings_CVPR_2025_paper.pdf), CVPR。[著者ページ](https://ai.stanford.edu/~yzzhang/projects/scene-language/)

構成をプログラム、意味を単語、外見の特徴を埋め込みで表し、自然言語による構成の変更や外観の転用を示した。実装では言語モデルに補助関数を使う Python を出力させる。

**設計への示唆**　安定した ID、編集者が読む短い名前、形を組み立てる規則を分ける。名前だけ変えても幾何が変化しないことを検査する。埋め込みや外部モデルを使う場合、推論側と描画側のどちらが何を保持するかを明記する。

### 1.5　部分を加えるときの時間を測る

Penggang Gao, Yonas Teodros Tefera, Darwin G. Caldwell, Nikhil Deshpande（2026）[Incremental3D: Real-time Incremental 3D Scene Generation with Scene Graphs](https://openreview.net/pdf?id=am8Zv3R8GW), TMLR、§5.1・表 1。

挿入する物体の局所特徴とシーン全体の文脈を学習モデルに渡し、既存部分を維持して形と配置を求める。全条件をまとめた平均は 0.026 秒、約 38 Hz。計測区間は 3D シーングラフからメッシュまでで、自然言語の解釈や表示待ちは含まない。

**設計への示唆**　小さな差分を送信しても内部では毎回全体を展開している可能性がある。再計算したノード数と GPU への送信バイト数を計測し、全件再構築と比べる。挿入、移動、削除、共有定義の変更を別ケースにする。

### 1.6　文法違反を減らす

Saibo Geng, Martin Josifoski, Maxime Peyrard, Robert West（2023）[Grammar-Constrained Decoding for Structured NLP Tasks without Finetuning](https://aclanthology.org/2023.emnlp-main.674/), EMNLP。

出力可能な文字列の構造を形式文法で定義し、入力に応じて許す候補も変える。情報抽出、固有表現の曖昧性解消、構文解析で検証した手法であり、3D の造形品質を評価した研究ではない。

**設計への示唆**　生成側が対応する場合は有効な ID や操作を候補に絞る。読み手も独立に、未定義参照、循環、非有限値、反復の入れ子による展開量超過を検査する。候補を検証してから一括反映し、一部だけ適用された状態を残さない。

## 2　小さな規則から多様な形を得る

### 2.1　形を接続する言語

R. Kenny Jones, Theresa Barton, Xianghao Xu, Kai Wang, Ellen Jiang, Paul Guerrero, Niloy J. Mitra, Daniel Ritchie（2020）[ShapeAssembly: Learning to Generate Programs for 3D Shape Structure Synthesis](https://doi.org/10.1145/3414685.3417812), ACM TOG。[著者版](https://rkjones4.github.io/pdf/shapeAssembly.pdf)

直方体の部品、その接続、対称配置から階層構造を組み立てるプログラムを学習する。全体の構造を変えながら部品のつながりを保てる。表面の材質や広域の世界を扱う用途とは粒度が違う。

**設計への示唆**　脚の長さを変えても座面と脚が接するかを、絶対座標の列挙と親に対する相対配置で比較する。相対座標だけで不足する例を集めてから接続命令を増やす。

### 2.2　局所座標、分割、反復

Pascal Müller, Peter Wonka, Simon Haegler, Andreas Ulmer, Luc Van Gool（2006）[Procedural Modeling of Buildings](https://doi.org/10.1145/1141911.1141931), ACM TOG。[著者版](https://www.peterwonka.net/Publications/pdfs/2006.SG.Mueller.ProceduralModelingOfBuildings.final.pdf)

CGA shape は建物の領域を細分し、一定幅の窓などを繰り返す。周囲との関係を参照する規則を使い、開口部が別の壁にふさがれるような配置も扱う。

**設計への示唆**　まず親の座標系に対する変換、部品の再利用、回数に上限のある反復を試す。窓、橋の欄干、未知の植物を同じ操作で記述し、幅や個数を変えたときの隙間と重なりを測る。建築だけに通用する規則は作例として持つ。

## 3　小さな記述と小さな実行時メモリを両立させる

### 3.1　木の入力データと GPU の一時領域

Bastian Kuth, Max Oberberger, Carsten Faber, Pirmin Pfeifer, Seyedmasih Tabaei, Dominik Baumeister, Quirin Meyer（2025）[Real-Time GPU Tree Generation](https://doi.org/10.2312/hpg.20251168), High-Performance Graphics。[著者版の図 1・表 2 とメモリ評価](https://gpuopen.com/download/Real-Time_GPU_Tree_Generation.pdf)

樹種のパラメータと配置から、GPU の Work Graphs とメッシュノードでそのフレームに必要な形を作る。20 種・1,200 本の樹木や低木の永続的な形状入力は約 51 KiB。静的メッシュ換算の 34.8 GiB は理論値。草、他のアセット、デバッグ処理も含む Work Graph 全体は、試験環境で一時的に 1.5 GiB の作業領域を必要とした。これは木だけの実測常駐量ではなく、機器やドライバーでも変わる。

**設計への示唆**　各枝の乱数を親の種と枝の識別子から決める。見えない枝を省いた場合と全部生成した場合の共通部分を比べる。特定の GPU 機能への移植は、実行環境と作業領域を測れるまで保留する。

### 3.2　不要な幾何を生成前に省く

Markus Steinberger, Michael Kenzel, Bernhard Kainz, Peter Wonka, Dieter Schmalstieg（2014）[On-the-fly Generation and Rendering of Infinite Cities on the GPU](https://peterwonka.net/Publications/pdfs/2014.EG.Steinberger.ParallelRendering.pdf), Eurographics。

都市の形状文法の展開と描画を組み合わせ、視野や遮蔽に基づいて不要な規則の評価を飛ばす。距離に応じて詳細度を調整し、前フレームの展開結果も利用する。

**設計への示唆**　反復全体の範囲を安価に見積もれる場合に、視野外のまとまりを展開前に省く。範囲を保証できない場合は描画を残す。全展開後に省く実装と比較し、形状数、時間、画面端の欠落を確認する。影や反射に必要な物体には別の判定が要る。

### 3.3　Web での反復構造の利用

Wallas H.S. Santos, Emilio Vital Brazil, Alberto Raposo（2023）[ShapeGraMM: On the fly procedural generation of massive models for real-time visualization](https://research.ibm.com/publications/shapegramm-on-the-fly-procedural-generation-of-massive-models-for-real-time-visualization), Computers & Graphics。確認範囲は IBM Research の著者情報と抄録。

CGA を拡張し、カメラからの可視性で生成を続けるか決める。実在の産業用 CAD の繰り返しを利用し、Web 環境で 1,100 万個を超える物体を含むモデルを対話的に表示したと報告している。全物体が同時に見えるという意味ではない。実行コードの容量は抄録から確認できない。

**設計への示唆**　同じ形の反復だけでなく、個体差のある反復、全て異なる形で同数の物体を置く場合を測る。共通化の効果が乏しい場面でも描画器の負荷を抑えられるかを調べる。

### 3.4　見えなくなった直後に捨てる費用

Carlúcio S. Cordeiro, Luiz Chaimowicz（2008）[Parallel Lazy Amplification: Real-Time Procedural Modeling and Rendering of Multi-Terabyte Scenes on a Single PC](https://www.sbgames.org/papers/sbgames08/computingtrack/full/ct18_08.pdf), SBGames。

次に視野に入りそうな範囲の幾何を別スレッドで生成し、一時保存する。カメラを回すだけで再生成と破棄を繰り返す問題を扱った。タイトルの容量は仮想的に全体を展開した規模を指す。

**設計への示唆**　即時破棄、距離の往復で切替点をずらす方式、バイト上限付きの短期キャッシュを比較する。再生成回数、最も長く止まった時間、使われずに捨てた生成量、ピークメモリを同じ移動経路で記録する。

## 比較を始める手順

1. **共通部分を固定する。** 描画器のコミット、命令仕様、モデル名と版、プロンプト、入力例、画面サイズ、実行機器を保存する。題材専用の関数や素材を追加した場合は個別に数える。配信量には圧縮前後の大きさを、作業量には展開した個数を記録する。
2. **同じ注文を二通りで試す。** 例えば「三本の柱の真ん中だけを半分の高さにする」「橋を移動し、その上の灯りも一緒に移す」「共有部品のうち一個だけ色を変える」。世界全体の再出力と対象限定の差分を同じ開始状態から比べる。全体を再計算する実装でも、差分で送る利点は独立に測れる。
3. **壊れた注文を混ぜる。** 途中で切れた入力、古い版に対する変更、存在しない対象、展開上限を超す反復を与える。最後に受理した状態が保たれ、続く正しい命令を受け入れられるかを検査する。
4. **時間と結果を同じ試行で測る。** 初回と反復を分け、試行数、中央値、95 パーセンタイル、最大値、失敗数を残す。保存済み入力の再生では AI の応答待ちは未測定。描画 API が戻った時刻と GPU の描画終了時刻、実際の画面の更新時刻も区別する。
5. **見た目と同一性を検査する。** 同じ時刻・同じ視点に戻して編集対象外の ID と属性を比較する。光源や遮蔽物を動かすと他の物体の画素も正当に変わる。局所編集はデータ上の不変条件と複数視点の見た目の両方で判定する。

「最小」を名乗るには実行環境の境界も必要になる。ブラウザ、GPU ドライバー、外部のモデルや素材など、別に用意する機能を列挙する。配信ファイルのバイト数と実行時のメモリは別の測定値として提示し、測れない項目をゼロとして扱わない。
