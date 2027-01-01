# training-log

筋トレのトレーニング履歴アプリ。Java / Spring Boot のキャッチアップが目的。
2026-12-23 にローカルでの完成を目指す。AWS へのデプロイはその後に行う。計画は ROADMAP.md を参照。

## 進め方

- 開発者は Java 未経験。Java / Spring の概念は、初出のときに短く説明する
- 学習が目的なので、コードは開発者が書く。頼まれるまで実装せず、手順・考え方・レビューで支援する
- コマンドは Git Bash 用で書く（Windows 11）

## ローカル完成の範囲

- セットの記録（日付、種目、重量、回数）
- 日付順の履歴一覧
- 種目別の履歴
- 記録の編集
- 記録の削除

種目と部位は固定で、初期データとして DB に入れる。テーブルは `muscle_groups`、`exercises`、`workout_sets` の 3 つ。種目には部位を 1 つだけ設定する（`exercises.muscle_group_id`）。

後に回すもの: AWS へのデプロイ、Supabase、ログイン、種目の管理、グラフ、ECS への移行。
範囲外の機能は、頼まれない限り提案・追加しない。

## 構成（モノレポ）

- `backend/`: Java 21、Spring Boot、Gradle (Groovy)。DB アクセスは JdbcClient で SQL を直接書く（JPA は使わない）。スキーマ管理は Flyway
- `frontend/`: React、Vite、TypeScript、pnpm（backend の API ができてから作成）
- DB: PostgreSQL。ローカルは Docker、本番は Supabase（デプロイ時に接続する）
- 本番（ローカル完成後に構築）: EC2 1 台で Docker を使う。React のビルドは Spring Boot に同梱する

## 決まりごと

- スキーマの変更は Flyway のマイグレーションで行う。適用済みのファイルは書き換えない
- DB の接続先は環境変数で切り替える。接続情報やパスワードはコミットしない
- ログインがない間、本番はセキュリティグループで自分の IP だけに制限する
- Supabase へは Session pooler で接続し、Data API は無効にする

## コマンド

`backend/` で実行する。`java` コマンドは古い Java 8 を指すことがあるため、必ず Gradle Wrapper を使う。

```bash
./gradlew bootRun   # 起動 (http://localhost:8080)
./gradlew test      # テスト
```
