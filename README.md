# 入試トレーニング

大学入試（共通テスト・国公立・私立・大学別）の数学・物理・化学を、スマホ縦画面で解くための学習アプリ。
設計方針と問題データの書き方は [CLAUDE.md](./CLAUDE.md) を参照。

```sh
npm install
npm run dev     # 開発サーバー
npm test        # 問題データ検証・テスト
npm run build   # dist/ に本番ビルド
```

## Cloudflare Pages に繋ぐ（スマホのブラウザだけで可）
1. Cloudflare ダッシュボード → Workers & Pages → Create → Pages → Connect to Git でこのリポジトリを選ぶ
2. Build command: `npm run build` / Build output directory: `dist`
3. 以降、push のたびに自動デプロイされ、ブランチごとのプレビューURLが発行される
