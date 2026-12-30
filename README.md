# ICHIGO ID

[ICHIGO ID を開く](https://ichigo-id.4o1sobblue.dev/)

[![UUIDから作った赤いいちごが表示されている、ICHIGO IDの画面](screenshot.png)](https://ichigo-id.4o1sobblue.dev/)

UUIDをいちごのドット絵画像に変換できるサイトです。
保存したPNG画像を読み込むと、元のUUIDに復元することができます。
変換や復元の処理はブラウザ内で完結します。
「Xで共有」を使うと、作ったいちごがカード画像に出るURLを投稿できます。このURLにはUUIDが含まれ、カード画像はサーバー側で作ります。

## あそびかた

UUIDを入力するか「新しいUUIDを生成」をクリックしていちごの画像を生成します。
「このICHIGO IDの詳細」で絵とビットの対応を確認できます。
復元にはリサイズや再圧縮をしていない640×640のPNG画像を使ってください。

## 変換の仕組み

32×32マスのうち、実の色と形、ヘタの色と向き、種の数で先頭の10ビットを表します。
残りはヘタ10マスと実49マスの濃淡で表します。各マスは4段階で2ビットです。

## ファイル構成

- `ichigo.html`／`style.css`：画面とレイアウトを定義
- `js/scene.js`：ロゴと背景を描画
- `js/codec.js`：UUIDと絵の相互変換・PNGの復元
- `js/analysis.js`：選択したパーツとビットの対応を表示
- `js/app.js`：画面操作・描画・PNGの入出力・共有
- `worker.mjs`：共有URLのページとカード画像を生成

## ライセンス

コードは[MIT License](LICENSE)で公開しています。
DotGothic16はSIL Open Font License 1.1で配布されています。詳しくは[OFL.txt](OFL.txt)をご覧ください。
