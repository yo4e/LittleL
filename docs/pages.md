# Little L の体験サイト

[体験サイト](https://yo4e.github.io/LittleL/) は GitHub Pages で公開しています。`main` がソース、`gh-pages` のルートが配信対象です。どちらも公開されています。リポジトリ全体を配信用ブランチにコピーする必要はありません。

- [森の郵便局](https://yo4e.github.io/LittleL/) は距離による破棄と再生成の実験です。右上の容量表示は計測対象の一部です。[測定条件](distance.md)
- 森の郵便局の「Painterly で比較」から[秋の郵便局](https://yo4e.github.io/LittleL/painterly.html?lang=ja)へ移れます。左上の矢印で元の森に戻ります。小さな横長画面では矢印は左下にあります。
- 編集用スタジオからは [灯台の島](https://yo4e.github.io/LittleL/studio.html)、[空中庭園](https://yo4e.github.io/LittleL/studio.html?world=garden)、[砂漠の時計](https://yo4e.github.io/LittleL/studio.html?world=sands) を直接開けます。編集内容は URL に入りません。残すときはページを移動する前にファイルに保存します。
- [気球の島](https://yo4e.github.io/LittleL/flight.html) は操作画面の少ない単体プレイヤーです。

各 HTML に [MIT ライセンス](../LICENSE) の全文を含め、配信ルートにも [LICENSE](https://yo4e.github.io/LittleL/LICENSE) を置きます。すべてのページは静的です。AI モデルやサーバー側の保存機能は含みません。`AIに渡す` は説明書と世界をコピーする操作です。ローカルで外部プログラムから更新する場合は [ライブ編集](live.md) を参照してください。

## 歩行モード

[白樺の森](https://yo4e.github.io/LittleL/?lang=ja&render=real&walk=1)・[灯台の島](https://yo4e.github.io/LittleL/studio.html?lang=ja&model=detailed&render=real&walk=1)・[空中庭園](https://yo4e.github.io/LittleL/studio.html?world=garden&lang=ja&walk=1)・[砂漠の時計](https://yo4e.github.io/LittleL/studio.html?world=sands&lang=ja&walk=1)は `walk=1` で足元に降りた状態から始められます。指定がないときは従来の視点で開きます。歩いた座標は URL に残りません。

- 「歩く」で開始し、WASD で移動、ドラッグで見回し、Shift で早歩き。上下の矢印キーで前後に歩き、左右で旋回、Q・E で下と上を見られます。タッチ画面では左のスティックと別の指でのドラッグを併用できます。
- 「俯瞰」か Esc で元の視点に戻ります。コードの編集を始めると歩行を終了します。アニメーションの一時停止中でも歩けます。端末の動きを減らす設定が有効なときは、歩調による上下動を省きます。
- [カメラと入力](../studio/site/walk.js)は公開サイトとそこから書き出す HTML の機能です。`.ll`、描画モジュール、`dist/`、ローカルのライブ編集用画面は従来のままです。歩行判定用の一時データはサイトの CPU 配列や GPU 配置の表示に含みません。

[足場の判定](../studio/site/ground.js)は、展開したシーンの地面と直立した箱や柱の上面を使います。水面には立てません。壁や木の幹などを簡易的に避け、段差は小刻みに判定します。作例では部品 ID から開始位置と縮尺を選びます。通常版の島は階段が崖の中で終わるので、最後の板と草地の間を歩行用の坂で補っています。精密版は実際の踏み板を使います。水没した砂漠では上段に移り、空中庭園では中央の東屋の上下動に追従します。

自作の世界は地面か広い足場を探し、見つからない場合は俯瞰を保ちます。建物に内装や通り抜けられる開口部が必要なら、壁を分割して記述します。三角形、輪、傾いた斜面、小さな装飾、移動する物体全般には正確な衝突判定がありません。離れた足場の間の移動や水泳も未対応です。

## 島の造形

[精密版を桟橋から見る](https://yo4e.github.io/LittleL/studio.html?lang=ja&model=detailed&render=real&view=pier)ときは `model=detailed` と `view=pier` を使います。家のボタンで島全体を見渡せます。どちらの指定も省くと通常版の全景から始まります。`render=real` は描画の指定で、造形とは独立しています。

[通常版](../worlds/harbor.ll)は 4,473 B、[精密版](../worlds/harbor-detailed.ll)は 8,935 B です。どちらも昼と夕暮れ、気球の有無を保ったまま切り替えられます。造形を変えると編集履歴に一件追加されます。下書きのある間は切り替えを無効にし、独自の変更を反映した世界では切り替えを隠します。

比較機能は公開スタジオのみに含めます。保存する `.ll` や HTML には、そのとき選んだ島だけが入ります。`dist/index.html` でも精密版の `.ll` を個別に開けます。

## 白樺の造形と Painterly

[白樺を近くで見る](https://yo4e.github.io/LittleL/painterly.html?lang=ja&shot=birch)か、[木の下から見上げる](https://yo4e.github.io/LittleL/painterly.html?lang=ja&shot=canopy)ところから始められます。専用ページの初期表示は Painterly です。`style=classic` と `style=real` は元の森、`style=form` と `style=painterly` は秋の森です。3 と 4 のキーで比較すると新しい世界の記述を保ったまま描画だけを切り替えられます。比較用の描画コードと作例は、このページ内にまとめてあります。

「AIに渡す」は [A2 の指針](../studies/painterly/STYLE.md)、文法、編集した A2 の全文をコピーします。`</>` で編集し、反映後は「造形のみ」と Painterly の両方に同じ変更が出ます。「.ll」は表示中の世界を保存します。内容はブラウザ内にのみ保持され、再読み込みすると初期状態に戻ります。[試作の操作と測定](../studies/painterly/)

## 描画エンジン

通常の森とスタジオは初回に Classic で開きます。Real を押すか、[灯台の島の比較用リンク](https://yo4e.github.io/LittleL/studio.html?lang=ja&render=real)のように `render=real` を指定したときだけ `real.js` を読み込みます。一時停止中は同じ瞬間を比較できます。[描画の仕組みと測定条件](real.md#日本語)も参照してください。

## 表示言語

初回は英語で開きます。画面上の「日本語」または「English」で切り替えると、編集中の下書きや視点、元に戻す履歴を保ったまま、操作ガイドや「AIに渡す」の説明も切り替わります。`.ll` の内容は変わりません。表示言語はブラウザのローカルストレージが使える場合に保存します。

[日本語で開く](https://yo4e.github.io/LittleL/?lang=ja)には `?lang=ja`、[英語で開く](https://yo4e.github.io/LittleL/?lang=en)には `?lang=en` を付けます。URL の指定は保存済みの選択より優先され、次回の設定にもなります。[空中庭園の日本語版](https://yo4e.github.io/LittleL/studio.html?world=garden&lang=ja)のように、世界の指定とも併用できます。

公開用 HTML の生成時に [表示言語の処理](../tools/translate.mjs)を組み込みます。[画面の翻訳とスタイル](../studio/site/)、[英語のエラーメッセージ](../studio/errors-en.js)、[英語の言語リファレンス](language.en.md) はこのときに読み込みます。計測用の `dist/` には追加しません。

## 生成と確認

Node.js 22 を使います。

```sh
node tools/pages.mjs
npm test
node tools/browser-test.mjs --native --pages
```

最初のコマンドは通常の `dist/` を再生成し、共通ナビゲーションとソースへのリンクを含む公開用ファイルを `.tmp/pages/` に作ります。測定記録に載せたオフライン版と公開版はファイルサイズが異なります。ブラウザ試験には Chrome を使います。`--native` を外すとソフトウェア描画を指定できます。

## 更新手順

公開権限を持つメンテナー向けです。`main` への push だけで公開中の体験サイトが変わることはありません。まず上の生成と試験を行い、公開用ブランチを独立した作業場所に取得します。以下は初回の作業用ディレクトリを作る例です。既にある場合は、そのディレクトリで差分を確認してから `git pull --ff-only` を使います。

```sh
git clone --single-branch --branch gh-pages https://github.com/yo4e/LittleL.git .tmp/publish
```

```sh
cp .tmp/pages/index.html .tmp/pages/painterly.html .tmp/pages/studio.html .tmp/pages/flight.html .tmp/pages/real.js .tmp/pages/mark.svg .tmp/pages/LICENSE .tmp/pages/.nojekyll .tmp/publish/
git -C .tmp/publish status --short
git -C .tmp/publish diff --stat
```

対象を確認して更新します。

```sh
git -C .tmp/publish add index.html painterly.html studio.html flight.html real.js mark.svg LICENSE .nojekyll
git -C .tmp/publish commit -m "Update the Little L demo"
git -C .tmp/publish push origin gh-pages
```

反映後に配信中の HTML および `real.js` と手元のファイルを比較します。4つの世界を Classic と Real で開き、ポストの復元、気球の追加、各作例の変化、コード編集を確かめます。森から Painterly を開き、表示言語を変え、3つの視点と4通りの表示、歩行と元の森へのリンクを試します。
