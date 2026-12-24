# Little L の体験サイト

[体験サイト](https://yo4e.github.io/LittleL/) は GitHub Pages で公開しています。`main` がソース、`gh-pages` のルートが配信対象です。どちらも公開されています。リポジトリ全体を配信用ブランチにコピーする必要はありません。

- [森の郵便局](https://yo4e.github.io/LittleL/) は距離による破棄と再生成の実験です。右上の容量表示は計測対象の一部です。[測定条件](distance.md)
- 編集用スタジオからは [灯台の島](https://yo4e.github.io/LittleL/studio.html)、[空中庭園](https://yo4e.github.io/LittleL/studio.html?world=garden)、[砂漠の時計](https://yo4e.github.io/LittleL/studio.html?world=sands) を直接開けます。編集内容は URL に入りません。残すときはページを移動する前にファイルに保存します。
- [気球の島](https://yo4e.github.io/LittleL/flight.html) は操作画面の少ない単体プレイヤーです。

各 HTML に [MIT ライセンス](../LICENSE) の全文を含め、配信ルートにも [LICENSE](https://yo4e.github.io/LittleL/LICENSE) を置きます。すべてのページは静的です。AI モデルやサーバー側の保存機能は含みません。`AIに渡す` は説明書と世界をコピーする操作です。ローカルで外部プログラムから更新する場合は [ライブ編集](live.md) を参照してください。

## 描画エンジン

初回は Classic で開きます。Real を押すか、[灯台の島の比較用リンク](https://yo4e.github.io/LittleL/studio.html?lang=ja&render=real)のように `render=real` を指定したときだけ `real.js` を読み込みます。一時停止中は同じ瞬間を比較できます。[描画の仕組みと測定条件](real.md#日本語)も参照してください。

## 表示言語

初回は英語で開きます。画面上の「日本語」または「English」で切り替えると、編集中の下書きや視点、元に戻す履歴を保ったまま、操作ガイドや「AIに渡す」の説明も切り替わります。`.ll` の内容は変わりません。表示言語はブラウザのローカルストレージが使える場合に保存します。

[日本語で開く](https://yo4e.github.io/LittleL/?lang=ja)には `?lang=ja`、[英語で開く](https://yo4e.github.io/LittleL/?lang=en)には `?lang=en` を付けます。URL の指定は保存済みの選択より優先され、次回の設定にもなります。[空中庭園の日本語版](https://yo4e.github.io/LittleL/studio.html?world=garden&lang=ja)のように、世界の指定とも併用できます。

公開用 HTML の生成時に [表示言語の処理](../tools/translate.mjs)を組み込みます。[画面の翻訳とスタイル](../studio/site/)、[英語のエラーメッセージ](../studio/errors-en.js)、[英語の言語リファレンス](language.en.md) はこのときに読み込みます。計測用の `dist/` には追加しません。

## 生成と確認

Node.js 22 を使います。

```sh
node tools/pages.mjs
node --test tests/*.test.mjs
node tools/browser-test.mjs --native --pages
```

最初のコマンドは通常の `dist/` を再生成し、共通ナビゲーションとソースへのリンクを含む公開用ファイルを `.tmp/pages/` に作ります。測定記録に載せたオフライン版と公開版はファイルサイズが異なります。ブラウザ試験には Chrome を使います。`--native` を外すとソフトウェア描画を指定できます。

## 更新手順

公開権限を持つメンテナー向けです。`main` への push だけで公開中の体験サイトが変わることはありません。まず上の生成と試験を行い、公開用ブランチを独立した作業場所に取得します。以下は初回の作業用ディレクトリを作る例です。既にある場合は、そのディレクトリで差分を確認してから `git pull --ff-only` を使います。

```sh
git clone --single-branch --branch gh-pages https://github.com/yo4e/LittleL.git .tmp/publish
```

```sh
cp .tmp/pages/index.html .tmp/pages/studio.html .tmp/pages/flight.html .tmp/pages/real.js .tmp/pages/mark.svg .tmp/pages/LICENSE .tmp/pages/.nojekyll .tmp/publish/
git -C .tmp/publish status --short
git -C .tmp/publish diff --stat
```

対象を確認して更新します。

```sh
git -C .tmp/publish add index.html studio.html flight.html real.js mark.svg LICENSE .nojekyll
git -C .tmp/publish commit -m "Update the Little L demo"
git -C .tmp/publish push origin gh-pages
```

反映後に配信中の HTML および `real.js` と手元のファイルを比較します。4つの世界を Classic と Real で開き、ポストの復元、気球の追加、各作例の変化、コード編集を確かめます。
