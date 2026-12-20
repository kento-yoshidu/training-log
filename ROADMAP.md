# ロードマップ

2026-12-23 までに、ローカルで記録・一覧・削除ができる状態にする。AWS へのデプロイはその後に行う。

バックエンドは IntelliJ IDEA で開発する。

## 12/15: Docker 化

- [x] `backend/Dockerfile` と `.dockerignore` を書く
- [ ] コンテナで起動し、`/api/hello` がローカルで返る

## 12/19: DB と種目一覧

- [x] ローカルの PostgreSQL を Docker で起動
- [x] JdbcClient（SQL を直接書く）と Flyway を追加
- [x] マイグレーション（`exercises`、`workout_sets`、種目の初期データ）
- [x] 接続先を環境変数で切り替え
- [x] 種目一覧 API

## 12/20: 記録の API

- [ ] 記録の登録（入力チェック込み）
- [ ] 記録の一覧（日付順）
- [ ] 記録の削除

## 12/21〜22: 画面

- [ ] React プロジェクトを作成
- [ ] 登録フォーム
- [ ] 履歴一覧と削除

遅れたら見た目を削り、機能は 3 つとも残す。

## 12/23: ローカル完成

- [ ] 画面から記録・一覧・削除ができる

間に合わなければ 12/26〜27 を予備日にする。

## ローカル完成後: デプロイ（日程未定）

- [ ] React のビルドを Spring Boot に同梱
- [ ] Supabase に接続（Session pooler を使用、Data API は無効）
- [ ] Terraform で AWS を構築（VPC はデフォルトを使う）
  - [ ] EC2（user_data で Docker を導入）
  - [ ] セキュリティグループ（自分の IP だけ許可）
  - [ ] ECR
  - [ ] IAM ロール（ECR の読み取り、SSM 接続）
  - [ ] `tfstate` を `.gitignore` に追加
- [ ] 本番で記録・一覧・削除ができる
