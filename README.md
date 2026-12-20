# training-log

筋トレのトレーニング履歴アプリ。計画は [ROADMAP.md](ROADMAP.md) を参照。

## コマンド

Git Bash で、`backend/` に移動して実行する。

```bash
cd backend
```

### Docker で起動

先に Docker Desktop を起動しておく。

```bash
docker build -t training-log .                  # イメージを作る（コードを変えたら毎回）
docker run --rm -p 8080:8080 training-log       # 起動（Ctrl+C で停止）
```

### Docker を使わずに起動

```bash
./gradlew bootRun   # 起動（Ctrl+C で停止）
./gradlew test      # テスト
```

どちらも 8080 番を使うので、同時には起動できない。

### 動作確認

```bash
curl http://localhost:8080/api/hello   # Hello World が返る
```

### コンテナの確認と停止

```bash
docker ps                  # 動いているコンテナの一覧
docker stop <コンテナ名>   # 停止
```
