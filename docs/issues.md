# Issue一覧（営業日報システム）

現行の仕様（`docs/` 配下5点）と実装（`src/`）を突き合わせて起票した課題一覧。
各Issueは「背景 / 対応内容 / 受入条件（AC） / 影響範囲」で構成する。
`P1`=先にやるべき（不整合・セキュリティ）、`P2`=仕様確定が必要、`P3`=将来対応。

GitHubへ移す場合はこのファイルの各見出し単位で `gh issue create` すれば流用できる。

凡例ラベル: `bug` `spec` `security` `auth` `enhancement` `docs` `decision`

---

## P1（不整合・優先対応）

### #1 ログイン後の遷移先が画面定義と不一致（上長がSC04へ飛ばない） ✅ 対応済み
**ラベル**: `bug` `auth`
**状態**: 対応済み（branch `fix/1-login-redirect-role`）。`src/lib/landing.ts` の `landingPathForRole` を追加し、`login/page.tsx`・`login-form.tsx` がロール別（上長→`/approvals`、営業→`/reports`）に遷移。`next` パラメータがある場合は元の遷移先を優先。兼務ユーザーは #10 暫定方針どおり上長優先。

**背景**
`docs/screen-definition.md` SC00 では「上長として部下が1名以上紐づく場合はSC04（承認待ち一覧）へ、それ以外はSC01へ」と定義されている。
一方、実装の `src/app/login/page.tsx` および ログインフォームは、ロールを問わず `/reports` に固定でリダイレクトしている（`if (currentSalesRep) redirect("/reports")`）。`POST /api/auth/login` は `is_manager` を返しているが、フロント側の遷移先分岐に使われていない。

**対応内容**
- ログイン成功後（およびログイン済みで `/login` に来た場合）、`is_manager` が true なら `/approvals`、false なら `/reports` へ遷移する。
- 「営業担当者かつ上長を兼ねる」ケースの初期遷移先は #10 の決定に従う（暫定は上長優先=SC04）。

**AC**
- 部下を持つ上長でログイン → `/approvals` に着地する。
- 部下を持たない営業でログイン → `/reports` に着地する。
- 既存の `login-form.tsx` / `login/page.tsx` の両経路で挙動が一致する。

**影響範囲**: `src/app/login/page.tsx`, `src/app/login/login-form.tsx`, `src/app/api/auth/login/route.ts`, `docs/screen-definition.md`

---

### #2 SC08/SC09（営業マスタ管理）のアクセス権限が未確定・未強制
**ラベル**: `security` `auth` `decision`

**背景**
`docs/screen-definition.md` §4 で「SC08/SC09は上長なら誰でも可（厳密な権限制御は今後検討）」とされている。現状 `/api/sales-reps` 系は要ログインのみで、上長判定や管理者ロールの認可が入っていない可能性が高い（部下を持たない一般営業でも営業マスタの登録・削除ができてしまう）。

**対応内容**
- 営業マスタ管理（GET一覧/詳細を除く POST/PUT/DELETE、および画面SC08/SC09）に「上長（=部下を持つ）」を最低条件とする認可を追加。または管理者ロールを新設するか決定（#11 と連動）。
- 認可外アクセスは API=`403 FORBIDDEN`、画面=リダイレクト。

**AC**
- 部下を持たない営業が `POST/PUT/DELETE /api/sales-reps` を呼ぶと 403。
- SC08/SC09 画面に権限のないユーザーがアクセスするとリダイレクトされる。
- `docs/api-specification.md` に権限要件が明記される。

**影響範囲**: `src/app/api/sales-reps/route.ts`, `src/app/api/sales-reps/[id]/route.ts`, `src/app/(app)/sales-reps/**`, `docs/screen-definition.md`, `docs/api-specification.md`

---

### #3 ログイン失敗のレート制限・アカウントロックが未実装
**ラベル**: `security` `auth`

**背景**
`docs/api-specification.md` §6 の未確定事項。現状 `POST /api/auth/login` は試行回数の制限がなく、総当たり攻撃に対して無防備。

**対応内容**
- IP単位＋メール単位で一定回数（例: 5回/10分）失敗したら一時的に `429`（または `401` のまま遅延）を返す方針を決めて実装。
- アカウントロックまで行うか、レート制限のみに留めるかを決定。

**AC**
- 規定回数連続失敗後、一定時間ログインを拒否できる。
- 正しい資格情報でも制限中は弾かれる／解除後は成功する、の挙動を定義しテストがある。
- 仕様（採用方式・閾値）が `docs/api-specification.md` に追記される。

**影響範囲**: `src/app/api/auth/login/route.ts`, `docs/api-specification.md`, `docs/test-specification.md`

---

## P2（仕様確定が必要）

### #4 削除の扱い（物理削除 vs 論理削除）を決定
**ラベル**: `decision` `spec`

**背景**
`docs/api-specification.md` §6 の未確定事項。現状スキーマに `deleted_at` は無く、DELETE系は物理削除（409で参照制約を守る前提）と推測される。監査・復元要件によっては論理削除が必要。

**対応内容**
- sales-reps / customers / daily-reports それぞれについて物理か論理かを決定。
- 論理削除にする場合は `deleted_at` 追加、一覧クエリの除外、ER図更新。

**AC**
- 3リソースの削除方針が決定し `docs/er-diagram.md` / `docs/api-specification.md` に反映。
- 決定に沿った実装・マイグレーション・テストがある。

**影響範囲**: `prisma/schema.prisma`, `src/lib/data/*`, `src/app/api/**`, `docs/er-diagram.md`, `docs/api-specification.md`

---

### #5 一覧APIのデフォルトソート順を仕様化
**ラベル**: `spec` `docs`

**背景**
`docs/api-specification.md` §6：日報一覧のデフォルトは `report_date` 降順を想定だが未確定。sales-reps / customers のソート順も未定義。

**対応内容**
- 各一覧（daily-reports / customers / sales-reps）のデフォルトソートキーと方向を確定し、実装と一致させる。
- 必要ならソート指定クエリ（`sort` / `order`）の要否も判断。

**AC**
- 3一覧のデフォルトソートが仕様に明記され、実装（`src/lib/data/*`）と一致することをテストで確認。

**影響範囲**: `src/lib/data/*`, `docs/api-specification.md`

---

### #6 セッションの有効期限・自動延長ポリシーを確定
**ラベル**: `spec` `auth` `security`

**背景**
実装は `src/lib/auth.ts` で固定7日（`SESSION_TTL_MS`）・自動延長なし・失効時DB削除。`docs/api-specification.md` §6 では有効期限/自動延長方針が「未定義」のまま。仕様と実装で整合が取れていない。

**対応内容**
- 有効期限（例: 7日）・スライディング延長の有無・アイドルタイムアウトの要否を決定。
- 期限切れセッション行のクリーンアップ方針（都度削除で足りるか、定期ジョブが要るか）を決定。
- 決定内容を仕様に明記。

**AC**
- セッションポリシーが `docs/api-specification.md` に記載され、実装と一致。
- （延長を採用する場合）アクセス毎に `expires_at` が更新されるテストがある。

**影響範囲**: `src/lib/auth.ts`, `docs/api-specification.md`

---

### #7 訪問報告（visits）のPUT全置き換え方式の妥当性確認
**ラベル**: `spec` `decision`

**背景**
`docs/api-specification.md` 5.4 / §6：`PUT /api/daily-reports/{id}` は `visits` を全置き換え（洗い替え）で実装。行単位の差分更新が必要か未確定。全置き換えだと `visit_report.id` が毎回振り直され、行への参照や更新履歴が保てない。

**対応内容**
- 現行の全置き換え方式で確定するか、`id` を保持した差分更新にするかを決定。
- 決定に応じてスキーマ・API・実装を調整。

**AC**
- 方式が仕様に明記され、`src/lib/services/daily-report.ts` の実装と一致。
- 更新後に不要行が残らない／必要行が保持されることをテストで確認。

**影響範囲**: `src/lib/services/daily-report.ts`, `docs/api-specification.md`

---

### #8 差し戻し（submitted→draft）機能を正式仕様として確定
**ラベル**: `decision` `spec` `docs`

**背景**
`docs/requirements.md` §6 と `docs/screen-definition.md` §4 で「差し戻しの要否」が未確定のまま。一方、実装（`/api/daily-reports/{id}/reject`、SC05の差し戻しボタン `approval-actions.tsx`）とテスト（状態遷移マトリクス）は既に差し戻し前提で動いている。

**対応内容**
- 差し戻しを正式機能として採用することを確定し、各docの「任意機能」表記を確定表記に更新。
- 差し戻し時に `submitted_at` をクリアするか、`manager_comment` を必須にするか等の細部を仕様に固定（実装と突き合わせ）。

**AC**
- requirements / screen-definition / api-specification / test-specification の差し戻し記述が「確定」で一貫。
- 実装（reject route・SC05）と仕様が一致。

**影響範囲**: `docs/requirements.md`, `docs/screen-definition.md`, `docs/api-specification.md`, `docs/test-specification.md`, `src/app/api/daily-reports/[id]/reject/route.ts`

---

### #9 顧客マスタの保持項目を確定
**ラベル**: `spec` `decision`

**背景**
`docs/er-diagram.md` の未確定事項：`contact_person` / `phone` / `address` は暫定追加で「要調整」。業種・メール・メモ等の追加要否、各項目の必須/桁数も未定義。

**対応内容**
- 顧客マスタの最終的な保持項目・必須/任意・最大長を確定。
- 変更があればスキーマ・Zodスキーマ・SC06/SC07・API仕様を更新。

**AC**
- 項目定義が確定し `docs/er-diagram.md` に反映。
- スキーマ（`src/lib/schemas/customer.ts`）とフォーム（SC07）が仕様と一致。

**影響範囲**: `prisma/schema.prisma`, `src/lib/schemas/customer.ts`, `src/app/(app)/customers/**`, `docs/er-diagram.md`

---

### #10 ログイン後遷移先の決定（営業と上長を兼ねる場合）
**ラベル**: `decision` `auth`

**背景**
`docs/screen-definition.md` §4 の未確定事項。自分自身が日報を書く営業でありつつ部下も持つユーザーの初期画面をSC01/SC04どちらにするか未定。#1 の分岐実装の前提になる。

**対応内容**
- 兼務ユーザーの初期遷移先（暫定案: 上長優先でSC04）を決定し仕様に明記。
- #1 の実装分岐に反映。

**AC**
- 兼務時の初期画面が仕様に明記され、実装（#1）と一致。

**影響範囲**: `docs/screen-definition.md`, `src/app/login/**`（#1と連動）

---

## P3（将来対応・基盤）

### #11 管理者ロール／組織構造（部署）の導入検討
**ラベル**: `enhancement` `decision`

**背景**
`docs/screen-definition.md`（人事・管理者ロールを別途設ける可能性）と `docs/er-diagram.md`（部署・チームは今回未使用、将来 `department_id` 追加）の未確定事項。現状は「上長=部下を持つ営業」で全てを表現している。

**対応内容**
- 管理者ロール／部署の必要性を判断。導入する場合のデータモデル（ロール列 or 別テーブル、部署FK）を設計。
- #2 の認可設計と整合させる。

**AC**
- 要否の結論と、導入時の設計方針が `docs/` に記録される。

**影響範囲**: `docs/er-diagram.md`, `docs/requirements.md`（設計判断）

---

### #12 パスワード再設定（リセット）フローの設計
**ラベル**: `enhancement` `auth` `security`

**背景**
`docs/er-diagram.md` / `docs/screen-definition.md` / `docs/api-specification.md` 各未確定事項。現状リセット機能・画面・APIは未定義。メール送信基盤の要否が論点。

**対応内容**
- リセット方式を決定（メールトークン方式 or 管理者による仮パスワード再発行）。
- 画面（リセット申請/新パスワード設定）・API・トークンテーブルの要否を設計。

**AC**
- 方式が決まり、必要な画面・API・データモデルが `docs/` に定義される。

**影響範囲**: `docs/screen-definition.md`, `docs/api-specification.md`, `docs/er-diagram.md`

---

### #13 アカウント発行（初期パスワード設定）フローの明確化
**ラベル**: `spec` `auth`

**背景**
`docs/er-diagram.md` 未確定事項：「営業マスタ登録時に管理者が仮パスワードを設定する運用を想定」だが未定義。現状 `POST /api/sales-reps` は平文パスワード必須でハッシュ化保存する実装のみ。初回ログイン時のパスワード変更強制などは無い。

**対応内容**
- 初期パスワードの受け渡し方法・初回ログイン時の変更強制の要否を決定。
- 必要なら「パスワード変更」画面/API（現状SC09の編集で変更は可能）を整理。

**AC**
- アカウント発行と初期パスワードの運用が `docs/` に明記される。

**影響範囲**: `docs/er-diagram.md`, `docs/screen-definition.md`, `docs/api-specification.md`

---

### #14 一覧画面のソートUIとページング仕様の明文化
**ラベル**: `docs` `enhancement`

**背景**
`docs/screen-definition.md` §4：ページング・ソート仕様が未定義。実装ではページング（`PaginationBar`, `per_page`）は既にあるが、画面仕様に記載が無く、列ソートUIは未提供。

**対応内容**
- 各一覧画面のページサイズ・ソート可能列を仕様として明文化（#5のAPI側と整合）。
- 列ソートUIを提供するかを判断。

**AC**
- ページング・ソートの画面仕様が `docs/screen-definition.md` に追記され、実装と一致。

**影響範囲**: `docs/screen-definition.md`, `src/components/pagination-bar.tsx`, `src/app/(app)/**`
