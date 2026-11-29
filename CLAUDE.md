# 入試トレーニング（大学入試 数学・物理・化学）

スマホ縦画面で、手書き・計算・入力で問題を解き、途中式つき解説とコード製の解説アニメで学ぶ PWA。
開発者はスマホだけで Claude に指示して開発する。指示は短い日本語が来る前提で、迷ったら小さく作って動かして見せる。

## 技術構成
- Vite + React + TypeScript、PWA（vite-plugin-pwa）、数式は KaTeX（mhchem で化学式）
- バックエンドなし。進捗は将来 IndexedDB（端末内）に保存
- デプロイは Cloudflare の Workers Builds（`wrangler.jsonc` で `dist/` を静的配信）。ビルドコマンド `npm run build`、デプロイコマンド `npx wrangler deploy`、変数 `NODE_VERSION=22`
- 公開は2通り: Cloudflare の Git 連携による自動ビルドと、GitHub Actions の `deploy.yml`（`main` への統合で `wrangler deploy`。リポジトリの Secrets に `CLOUDFLARE_API_TOKEN` と `CLOUDFLARE_ACCOUNT_ID` が必要。未設定ならスキップする）。Git 連携が止まっても後者で公開できる
- **本番ブランチは `main`**。`main` への統合（PR）のたびに自動でビルド・公開される。公開URLは返信にだけ書く（リポジトリは公開設定のため `CLAUDE.md` には書かない）
- 統合しても公開版が変わらない時は、Cloudflare の「設定 → ビルド」で Git 接続が切れていないか（「Git アカウントから切断されています」の表示）と、本番ブランチが `main` かを確認する。接続を直すと、次の `main` へのプッシュでビルドが始まる

## コマンド
- `npm test` 問題データの形式チェックと判定ロジックのテスト
- `python3 scripts/verify.py`（要 `pip install sympy lark`）全問題の答えを sympy で検算。CI でも実行する
- `npm run typecheck` / `npm run build` / `npm run lint`
- 環境変数 `NODE_ENV=production` だと devDependencies が入らない。入れる時は `NODE_ENV=development npm install --include=dev`

## 問題データ（最重要）
- `src/data/problems/<id>.json` を足すだけで自動登録される。ファイル名は `<id>.json`
- 形式は `src/types.ts`。`src/lib/validate.ts` と `npm test` が検証する。壊れたデータはテストで落とす
- 区分: `exam`（national 国公立 / private 私立 / univ 大学別）、`level` 1基礎〜5難関。**共通テストは単元別の問題としては持たず**、大問セット（下記）で扱う
- 大学別は `src/data/universities/<id>.json` に傾向メモ（形式・頻出分野・難度）を置き、`universityProfile` で参照
- **実際の過去問は収録しない（著作権）。`source` は常に `original`。** 傾向に沿ったオリジナル問題だけ作る
- 一覧には問題文ではなく `title`（ミニタイトル、30字以内）を出し、`goal`（得たい目標。同じ文言の問題が1グループにまとまる）ごとに分ける。`skillType` は knowledge（知識・公式の理解）か technique（解法・計算の技術）。goal の文言は既存のものを再利用してグループを増やしすぎない
- 解説は必須。`steps[]` に途中式つきで書く。文中は `$...$`、独立行は `tex`、化学式は `\ce{}`
- 答えの種類（`answer.type`）: `number`（分数・全角も可、`tolerance` と `unit` 任意）/ `expr`（LaTeX。MathLive で入力し、展開・因数分解など形が違っても同値なら正解）/ `choice`（選択肢は `$..$` 可）/ `mark`（共通テスト風。`statement` に `[[ア]]` と書くと枠で表示され、ラベルの字数が桁数。`[[イウ]]` は2桁）
- `verification.code` は、問題文から答えを**独立に**計算する Python(sympy) のコードで、最後に `result` へ代入する（number は数値、expr は式、mark は `{'ア': 3}`）。`verify.py` が答えと照合する。選択式など機械検算できないものだけ `method: manual`
- 注意: 検算が保証するのは最終的な答えだけ。途中式・解説の文章は人（と Claude の見直し）で確認する
- **正確性が最優先。** 問題を作ったら独立にもう一度解き直して答えを照合し、`verification` に検算方法を書く。物化は単位と有効数字も確認する

## 共通テスト演習（大問セット）
- 単元別の1問とは別に、`src/data/sets/<id>.json` に**大問セット**（`ExamSet`、型は `src/types.ts`）を置くと「共テ演習」に自動登録される
- 構成: 共通の問題文 `stem` + 小問 `parts[]`。各小問は `statement`、`answer`（number/expr/choice/mark）、`points`、`goal`、`skillType`、`steps`（解説）を持つ。空欄ラベルは大問内で重複させない。指数の中の空欄は `$10^{-[[エ]]}$` と書く
- 配点: `totalPoints` は小問の配点の合計と一致させる（テストで検査）。mark は `blanks[].points` で空欄ごとに配点でき、省略時は均等割り（部分点あり）。選択式などは全か無か
- 制限時間 `timeLimitMin` は配点に比例（数学 100点=70分、理科 100点=60分が目安）。**時間切れで強制的に提出・採点される**。締切は時刻で保存されるので、画面を閉じても進み、戻ると採点済みになる（`src/lib/practice.ts`）
- 検算: `verification.code` が `result = {小問id: 答え}` を返す（mark は `{'ア': 3}`、choice は正解の文字列）。`verify.py` が全小問を照合する
- 傾向は公開情報で確認できた範囲だけを `docs/kyotsu-trends.md` に記録する。**実際の過去問は収録しない**。傾向（形式・誘導・題材・配点配分）に沿ったオリジナル大問だけ作る
- 物理は図・グラフが必要な大問が多い。図の表示機能ができるまでは、文章だけで成立する大問から作る

## 復習（間違いの記録）
- 単元別の「答え合わせ」と、共テ演習の採点結果（小問ごと）を、端末（localStorage `nyushi.review`）に記録する（`src/lib/review.ts`）。履歴は問題ごとに直近20回
- 直近の結果が満点の正解でなければ「要復習」（部分点も要復習）。解き直して正解すると「克服」、また間違えると要復習に戻る
- 記録は問題の id にひも付くだけで、タイトル・目標は表示時に最新のデータから引く。**削除・改名した問題の記録は無視される**（id を変える時は注意）
- 画面: ホームの「復習」カード → 目標ごとの状況と、要復習の問題の一覧（`src/components/review/`）。共テ演習の小問は、共通の問題文つきで時間なしに解き直せる（`PartPractice`）。演習の結果画面から「間違えた小問を復習する」へも行ける

## UI 方針
- ホーム画面は2本立て: 「共通テスト演習」（時間を計って大問を解く）と、単元別の段階選択（教科 → 試験（国公立/私立）→ レベル → 目標別の問題一覧）。
  共通テストは演習に一本化したので、単元別の試験選択（`labels.ts` の `EXAM_CHOICES`）には出さず、共テ形式の単元別問題も削除した。
  画面位置はブラウザ履歴に載せてあり、スマホの戻るスワイプで1つ前に戻れる（`src/lib/useNav.ts`）。試験区分ごとのレベル要否は `src/lib/labels.ts` の `EXAM_HAS_LEVEL`
- 計算用紙（手書き）: `src/components/pad/`、描画とデータは `src/lib/pad.ts`。単元別の問題画面と共テ演習の画面から開く。座標は用紙の幅を1とした相対値で保存し、端末（localStorage）に自動保存。演習用の用紙は採点後に消す。指/ペンは Pointer Events、「ペンのみ」で手のひら誤爆を防げる
- 縦画面・片手操作、タップ領域は 44px 以上、ライト/ダーク両対応、`env(safe-area-inset-*)` を考慮
- 解説動画は mp4 ではなく、JSON の台本（シーン列）をアプリ内で再生する方式にする（Phase 3）

## ロードマップ
0 雛形（済）→ 1 数学1単元の本格版（数式キーボード・同値判定・穴埋め・数II微分11問。済）→ 2a 共テ演習モード（大問・タイマー・強制終了・採点・記録。済）→ 2b 手書きパッド（計算用紙。済）→ 2c 間違いの復習（済）・電卓 →
3 解説アニメ → 4 物理/化学の図・単位 → 5 AI 添削（Workers 経由で API キーを隠す）
