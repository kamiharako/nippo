# 営業日報システム API仕様書（ドラフト）

前提: [要件定義書](./requirements.md)・[画面定義書](./screen-definition.md) に基づく。

## 1. 共通仕様

### 1.1 基本情報

| 項目 | 内容 |
|---|---|
| ベースURL | `/api` |
| フォーマット | JSON（リクエスト・レスポンス共） |
| 文字コード | UTF-8 |
| 日付形式 | `YYYY-MM-DD`（例: `2026-08-07`） |
| 日時形式 | ISO8601（例: `2026-08-07T10:30:00+09:00`） |

### 1.2 認証について

メールアドレス＋パスワードによるログイン後、サーバー側でセッションを発行し、`sid`（HttpOnly・Secure・SameSite=Lax）Cookieでセッションを識別する。
認証が必要なエンドポイント（4章の `/api/auth/me` を除く全API）は、このCookieから呼び出し元の営業担当者（ログインユーザー）を特定する。未ログイン・セッション失効の場合は `401 UNAUTHORIZED` を返す。

```
Cookie: sid=<セッションID>
```

### 1.3 認証関連エラーコード

| HTTPステータス | code | 説明 |
|---|---|---|
| 401 | UNAUTHORIZED | 未ログイン、またはセッション失効 |
| 401 | INVALID_CREDENTIALS | メールアドレスまたはパスワードが一致しない（ログイン時） |
| 403 | FORBIDDEN | ログイン済みだが対象リソースへの操作権限がない（例: 自分が上長でない日報の承認） |

### 1.4 共通レスポンス形式

**一覧系（ページング）**

```json
{
  "data": [ /* リソース配列 */ ],
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total": 42
  }
}
```

**単体取得・作成・更新**

リソースオブジェクトをそのまま返す。

**エラー**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "report_date は必須です",
    "details": [
      { "field": "report_date", "message": "必須項目です" }
    ]
  }
}
```

### 1.5 共通エラーコード

| HTTPステータス | code | 説明 |
|---|---|---|
| 400 | VALIDATION_ERROR | リクエスト内容の入力チェックエラー |
| 404 | NOT_FOUND | 指定IDのリソースが存在しない |
| 409 | INVALID_STATUS_TRANSITION | 現在のステータスから許可されない状態遷移 |
| 409 | CONFLICT | 一意制約違反など |
| 500 | INTERNAL_ERROR | サーバー内部エラー |

（401 / 403 は1.3を参照）

### 1.6 エンドポイント一覧

| # | Method | Path | 概要 | 関連画面 | 要ログイン |
|---|---|---|---|---|---|
| 1 | POST | /api/auth/login | ログイン | SC00 | 不要 |
| 2 | POST | /api/auth/logout | ログアウト | 全画面共通ヘッダー | 要 |
| 3 | GET | /api/auth/me | ログイン中ユーザー情報取得 | 全画面共通ヘッダー | 要 |
| 4 | GET | /api/sales-reps | 営業マスタ一覧 | SC08 | 要 |
| 5 | GET | /api/sales-reps/{id} | 営業マスタ詳細 | SC09 | 要 |
| 6 | POST | /api/sales-reps | 営業マスタ登録 | SC09 | 要 |
| 7 | PUT | /api/sales-reps/{id} | 営業マスタ更新 | SC09 | 要 |
| 8 | DELETE | /api/sales-reps/{id} | 営業マスタ削除 | SC08/SC09 | 要 |
| 9 | GET | /api/customers | 顧客マスタ一覧 | SC06 | 要 |
| 10 | GET | /api/customers/{id} | 顧客マスタ詳細 | SC07 | 要 |
| 11 | POST | /api/customers | 顧客マスタ登録 | SC07 | 要 |
| 12 | PUT | /api/customers/{id} | 顧客マスタ更新 | SC07 | 要 |
| 13 | DELETE | /api/customers/{id} | 顧客マスタ削除 | SC06/SC07 | 要 |
| 14 | GET | /api/daily-reports | 日報一覧 | SC01/SC04 | 要 |
| 15 | GET | /api/daily-reports/{id} | 日報詳細（訪問報告含む） | SC02/SC03/SC05 | 要 |
| 16 | POST | /api/daily-reports | 日報新規作成（下書き） | SC02 | 要 |
| 17 | PUT | /api/daily-reports/{id} | 日報更新（下書きのみ） | SC02 | 要 |
| 18 | DELETE | /api/daily-reports/{id} | 日報削除（下書きのみ） | SC01 | 要 |
| 19 | POST | /api/daily-reports/{id}/submit | 日報提出（draft→submitted） | SC02 | 要 |
| 20 | POST | /api/daily-reports/{id}/approve | 日報承認（submitted→approved、コメント登録） | SC05 | 要 |
| 21 | POST | /api/daily-reports/{id}/reject | 日報差し戻し（submitted→draft、コメント登録） | SC05 | 要 |

## 2. 認証 API

### 2.1 POST /api/auth/login

ログイン。成功時、レスポンスヘッダで `sid` セッションCookieを発行する。

**Request Body**

```json
{
  "email": "suzuki@example.com",
  "password": "password123"
}
```

| 項目 | 型 | 必須 | 説明 |
|---|---|---|---|
| email | string | 必須 | ログインID |
| password | string | 必須 | パスワード（平文で送信、TLS必須） |

**Response 200**

```json
{
  "id": 2,
  "name": "鈴木花子",
  "email": "suzuki@example.com",
  "manager_id": 1,
  "is_manager": false
}
```

`Set-Cookie: sid=...; HttpOnly; Secure; SameSite=Lax` を返す。

**Response 401**: `INVALID_CREDENTIALS`

### 2.2 POST /api/auth/logout

ログアウト。サーバー側のセッションを破棄し、Cookieを失効させる。

**Request Body**: なし

**Response 204**: No Content

### 2.3 GET /api/auth/me

ログイン中ユーザーの情報を取得する（画面初期表示時のログイン状態確認・ヘッダー表示用）。

**Response 200**: 2.1のResponse 200と同形式
**Response 401**: `UNAUTHORIZED`（未ログイン）

## 3. 営業マスタ API

### 3.1 GET /api/sales-reps

一覧取得。

**Query Parameters**

| 名前 | 型 | 必須 | 説明 |
|---|---|---|---|
| name | string | 任意 | 氏名の部分一致検索 |
| page | int | 任意 | ページ番号（デフォルト1） |
| per_page | int | 任意 | 1ページ件数（デフォルト20） |

**Response 200**

```json
{
  "data": [
    {
      "id": 1,
      "name": "佐藤太郎",
      "email": "sato@example.com",
      "manager_id": null
    },
    {
      "id": 2,
      "name": "鈴木花子",
      "email": "suzuki@example.com",
      "manager_id": 1,
      "manager_name": "佐藤太郎"
    }
  ],
  "pagination": { "page": 1, "per_page": 20, "total": 2 }
}
```

`password_hash` はいかなるレスポンスにも含めない。

### 3.2 GET /api/sales-reps/{id}

**Response 200**

```json
{
  "id": 2,
  "name": "鈴木花子",
  "email": "suzuki@example.com",
  "manager_id": 1,
  "manager_name": "佐藤太郎"
}
```

**Response 404**: `NOT_FOUND`

### 3.3 POST /api/sales-reps

**Request Body**

```json
{
  "name": "鈴木花子",
  "email": "suzuki@example.com",
  "password": "password123",
  "manager_id": 1
}
```

| 項目 | 型 | 必須 | 説明 |
|---|---|---|---|
| name | string | 必須 | 氏名 |
| email | string | 必須 | ログインID。一意制約違反時は409 `CONFLICT` |
| password | string | 必須 | 初期パスワード（平文で受け取り、サーバー側でハッシュ化して保存） |
| manager_id | int | 任意 | 上長の営業マスタID |

**Response 201**: 作成されたリソース（3.2と同形式。`password_hash` は含まない）

### 3.4 PUT /api/sales-reps/{id}

**Request Body**

```json
{
  "name": "鈴木花子",
  "email": "suzuki@example.com",
  "password": null,
  "manager_id": 1
}
```

`password` を省略またはnullにした場合はパスワードを変更しない。値を指定した場合のみ再ハッシュ化して更新する。

**Response 200**: 更新後のリソース
**Response 404**: `NOT_FOUND`

### 3.5 DELETE /api/sales-reps/{id}

**Response 204**: No Content
**Response 409**: `CONFLICT`（日報が紐づく、または他の営業担当者の上長として参照されている場合）

## 4. 顧客マスタ API

### 4.1 GET /api/customers

**Query Parameters**

| 名前 | 型 | 必須 | 説明 |
|---|---|---|---|
| name | string | 任意 | 顧客名の部分一致検索 |
| page / per_page | int | 任意 | ページング |

**Response 200**

```json
{
  "data": [
    {
      "id": 10,
      "name": "株式会社サンプル",
      "contact_person": "山田様",
      "phone": "03-1234-5678",
      "address": "東京都千代田区..."
    }
  ],
  "pagination": { "page": 1, "per_page": 20, "total": 1 }
}
```

### 4.2 GET /api/customers/{id}

**Response 200**: 4.1のdata要素と同形式
**Response 404**: `NOT_FOUND`

### 4.3 POST /api/customers

**Request Body**

```json
{
  "name": "株式会社サンプル",
  "contact_person": "山田様",
  "phone": "03-1234-5678",
  "address": "東京都千代田区..."
}
```

| 項目 | 型 | 必須 |
|---|---|---|
| name | string | 必須 |
| contact_person | string | 任意 |
| phone | string | 任意 |
| address | string | 任意 |

**Response 201**: 作成されたリソース

### 4.4 PUT /api/customers/{id}

リクエストボディは4.3と同様。

**Response 200**: 更新後のリソース
**Response 404**: `NOT_FOUND`

### 4.5 DELETE /api/customers/{id}

**Response 204**: No Content
**Response 409**: `CONFLICT`（訪問報告から参照されている場合）

## 5. 日報 API

### 5.1 GET /api/daily-reports

一覧取得。SC01（自分の日報）・SC04（部下の日報）の両方で使用する。

**Query Parameters**

| 名前 | 型 | 必須 | 説明 |
|---|---|---|---|
| sales_rep_id | int | 任意 | 対象営業担当者で絞り込み。省略時はログインユーザー自身の日報を対象とする（SC01） |
| manager_id | int | 任意 | 指定した上長の部下全員の日報で絞り込み。SC04ではログインユーザー自身のIDを指定する（他人のIDを指定した場合は403） |
| status | string | 任意 | `draft` / `submitted` / `approved` |
| date_from | date | 任意 | 対象日の範囲検索（開始） |
| date_to | date | 任意 | 対象日の範囲検索（終了） |
| page / per_page | int | 任意 | ページング |

**Response 200**

```json
{
  "data": [
    {
      "id": 100,
      "sales_rep_id": 2,
      "sales_rep_name": "鈴木花子",
      "report_date": "2026-08-07",
      "status": "submitted",
      "submitted_at": "2026-08-07T18:00:00+09:00",
      "approved_at": null,
      "has_manager_comment": false
    }
  ],
  "pagination": { "page": 1, "per_page": 20, "total": 1 }
}
```

### 5.2 GET /api/daily-reports/{id}

詳細取得（訪問報告を含む）。SC02（編集時の初期表示）・SC03・SC05で使用。

**Response 200**

```json
{
  "id": 100,
  "sales_rep_id": 2,
  "sales_rep_name": "鈴木花子",
  "report_date": "2026-08-07",
  "problem": "A社の見積回答待ちで進捗が止まっている",
  "plan": "B社に見積書を再送する",
  "status": "submitted",
  "submitted_at": "2026-08-07T18:00:00+09:00",
  "approved_at": null,
  "manager_comment": null,
  "commented_at": null,
  "visits": [
    {
      "id": 1001,
      "customer_id": 10,
      "customer_name": "株式会社サンプル",
      "visit_content": "新製品の提案。見積依頼を受領。",
      "sort_order": 1
    },
    {
      "id": 1002,
      "customer_id": 11,
      "customer_name": "株式会社テスト",
      "visit_content": "定期訪問。特に進捗なし。",
      "sort_order": 2
    }
  ]
}
```

**Response 404**: `NOT_FOUND`

### 5.3 POST /api/daily-reports

新規作成。作成直後は必ず `status: "draft"`。作成者（`sales_rep_id`）はリクエストボディでは受け取らず、ログイン中のユーザーで固定する。

**Request Body**

```json
{
  "report_date": "2026-08-07",
  "problem": "A社の見積回答待ちで進捗が止まっている",
  "plan": "B社に見積書を再送する",
  "visits": [
    { "customer_id": 10, "visit_content": "新製品の提案。見積依頼を受領。", "sort_order": 1 },
    { "customer_id": 11, "visit_content": "定期訪問。特に進捗なし。", "sort_order": 2 }
  ]
}
```

| 項目 | 型 | 必須 | 説明 |
|---|---|---|---|
| report_date | date | 必須 | 対象日 |
| problem | string | 任意 | 課題・相談 |
| plan | string | 任意 | 明日やること |
| visits | array | 任意 | 訪問報告行（下書き保存時点では0件も許容） |
| visits[].customer_id | int | 必須（行がある場合） | 顧客マスタID |
| visits[].visit_content | string | 必須（行がある場合） | 訪問内容 |
| visits[].sort_order | int | 任意 | 表示順（省略時は配列順） |

**Response 201**: 5.2と同形式（status="draft"）
**Response 400**: `VALIDATION_ERROR`

### 5.4 PUT /api/daily-reports/{id}

下書き（status="draft"）の内容を更新する。`visits` は全置き換え（渡された配列で既存行を洗い替え）。ログインユーザーが作成者本人であること（他人の日報を更新しようとした場合は403）。

**Request Body**: 5.3と同様

**Response 200**: 更新後のリソース
**Response 404**: `NOT_FOUND`
**Response 409**: `INVALID_STATUS_TRANSITION`（対象がdraft以外の場合）

### 5.5 DELETE /api/daily-reports/{id}

下書き（status="draft"）のみ削除可能。ログインユーザーが作成者本人であること。

**Response 204**: No Content
**Response 409**: `INVALID_STATUS_TRANSITION`（draft以外の場合）

### 5.6 POST /api/daily-reports/{id}/submit

提出操作。`status: draft → submitted`、`submitted_at` を現在時刻で設定。ログインユーザーが作成者本人であること。

**Request Body**: なし

**Response 200**: 更新後のリソース（5.2形式）
**Response 409**: `INVALID_STATUS_TRANSITION`（draft以外から呼ばれた場合）

### 5.7 POST /api/daily-reports/{id}/approve

承認操作。上長のみ実行可能（ログインユーザーが対象日報の `sales_rep.manager_id` と一致すること）。
`status: submitted → approved`、`approved_at` を現在時刻で設定。コメントは必須。

**Request Body**

```json
{
  "manager_comment": "B社の再提案、良い流れなので進めてください。"
}
```

| 項目 | 型 | 必須 | 説明 |
|---|---|---|---|
| manager_comment | string | 必須 | 上長コメント |

**Response 200**: 更新後のリソース（`manager_comment`, `commented_at`, `approved_at` が反映される）
**Response 403**: `FORBIDDEN`（上長以外からの呼び出し）
**Response 409**: `INVALID_STATUS_TRANSITION`（submitted以外から呼ばれた場合）

### 5.8 POST /api/daily-reports/{id}/reject

差し戻し操作（任意機能。要件定義書の未確定事項を参照）。上長のみ実行可能（ログインユーザーが `sales_rep.manager_id` と一致すること）。
`status: submitted → draft`。コメントは任意。

**Request Body**

```json
{
  "manager_comment": "C社の件、もう少し詳細を追記してください。"
}
```

**Response 200**: 更新後のリソース（status="draft"、submitted_atはクリア）
**Response 409**: `INVALID_STATUS_TRANSITION`（submitted以外から呼ばれた場合）

## 6. 未確定・要確認事項

- 承認(5.7)・差し戻し(5.8)の権限チェック（上長本人かどうか）をAPI層で行うか、別途認可基盤に委譲するか
- 削除系API（sales-reps, customers, daily-reports）の要否・論理削除にするかどうか
- 一覧APIのソート順（デフォルトは `report_date` 降順を想定、要確認）
- ログイン失敗の連続試行に対するレート制限・アカウントロックの要否
- パスワード再設定（リセット）APIは今回未定義。[er-diagram.md](./er-diagram.md) の未確定事項を参照
- セッションの有効期限・自動延長の方針（未定義）
- `visits` のPUT時の扱い（全置き換え方式で問題ないか、行単位の差分更新が必要か）
