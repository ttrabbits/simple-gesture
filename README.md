# SimpleGesture

Manifest V3 対応の Chrome 拡張です。右ボタンを押したまま `↓→` と動かして
ボタンを離すと、現在のタブを閉じます。右ドラッグ中は赤い軌跡を表示し、
ジェスチャ後のコンテキストメニューは抑止します。

## 開発

Node.js と pnpm が必要です。

```sh
pnpm install
pnpm dev
```

本番ビルドは `pnpm build`、型チェックは `pnpm compile` で実行します。

## Chrome への読み込み

1. Chrome で `chrome://extensions` を開く
2. 「デベロッパー モード」を有効にする
3. 「パッケージ化されていない拡張機能を読み込む」を選ぶ
4. 開発時は `.output/chrome-mv3-dev`、本番ビルド時は
   `.output/chrome-mv3` ディレクトリを指定する

Chrome 内部ページ、Chrome ウェブストアなど、コンテンツスクリプトの実行が
禁止されているページでは動作しません。
