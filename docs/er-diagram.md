# 営業日報システム ER図（ドラフト）

前提: [要件定義書](./requirements.md) に基づく。

## ER図

```mermaid
erDiagram
    SALES_REP {
        int id PK
        string name "氏名"
        string email "メールアドレス（ログインID・一意）"
        string password_hash "パスワードハッシュ"
        int manager_id FK "上長（SALES_REPへの自己参照）"
        datetime last_login_at "最終ログイン日時"
    }

    CUSTOMER {
        int id PK
        string name "顧客名"
        string contact_person "担当者名"
        string phone "電話番号"
        string address "住所"
    }

    DAILY_REPORT {
        int id PK
        int sales_rep_id FK
        date report_date "対象日"
        text problem "課題・相談"
        text plan "明日やること"
        string status "draft/submitted/approved"
        datetime submitted_at
        datetime approved_at
        text manager_comment "上長コメント"
        datetime commented_at
        datetime created_at
        datetime updated_at
    }

    VISIT_REPORT {
        int id PK
        int daily_report_id FK
        int customer_id FK
        text visit_content "訪問内容"
        int sort_order "表示順"
        datetime created_at
        datetime updated_at
    }

    SALES_REP ||--o{ SALES_REP : "上長として部下を持つ"
    SALES_REP ||--o{ DAILY_REPORT : "作成する"
    DAILY_REPORT ||--o{ VISIT_REPORT : "含む"
    CUSTOMER ||--o{ VISIT_REPORT : "訪問される"
```

## テーブル定義補足

### SALES_REP（営業マスタ）
| カラム | 型 | 説明 |
|---|---|---|
| id | int | PK |
| name | string | 氏名 |
| email | string | ログインID。一意制約 |
| password_hash | string | パスワードのハッシュ値（平文は保持しない） |
| manager_id | int (nullable) | 上長のSALES_REP.id（自己参照） |
| last_login_at | datetime (nullable) | 最終ログイン日時 |

### CUSTOMER（顧客マスタ）
| カラム | 型 | 説明 |
|---|---|---|
| id | int | PK |
| name | string | 顧客名 |
| contact_person | string | 先方担当者名（暫定項目） |
| phone | string | 電話番号（暫定項目） |
| address | string | 住所（暫定項目） |

### DAILY_REPORT（日報）
| カラム | 型 | 説明 |
|---|---|---|
| id | int | PK |
| sales_rep_id | int | FK → SALES_REP |
| report_date | date | 対象日 |
| problem | text | 課題・相談 |
| plan | text | 明日やること |
| status | string | draft / submitted / approved |
| submitted_at | datetime | 提出日時 |
| approved_at | datetime | 承認日時 |
| manager_comment | text | 上長コメント（1件） |
| commented_at | datetime | コメント日時 |

### VISIT_REPORT（訪問報告）
| カラム | 型 | 説明 |
|---|---|---|
| id | int | PK |
| daily_report_id | int | FK → DAILY_REPORT |
| customer_id | int | FK → CUSTOMER |
| visit_content | text | 訪問内容 |
| sort_order | int | 表示順 |

## 未確定・要確認事項

- 顧客マスタの保持項目（担当者名・電話番号・住所は暫定で追加。要調整）
- 組織構造（部署・チーム）は今回未使用。将来必要になれば営業マスタに部署IDを追加
- パスワード再設定（リセット）機能は今回未対応。要件化する場合はメール送信基盤の検討が必要
- アカウント発行（初期パスワード設定）のフローは未定義。営業マスタ登録時に管理者が仮パスワードを設定する運用を想定
