# Auto-Op

Windows 11 向けのキーボード・マウス操作自動化デスクトップアプリです。
操作フローを組み立てて、繰り返し自動実行できます。

## Features

- **操作ビルダー** — キー入力・マウスクリック・待機を組み合わせてフローを作成
- **キーキャプチャ** — 実際にキーを押してキャプチャ（修飾キーの組み合わせ対応）
- **ドラッグ&ドロップ並び替え** — フロー内の操作順序を自由に変更
- **繰り返し実行** — 回数指定 / 無限ループ
- **グローバルホットキー** — F5で開始、F6でアプリ非フォーカス時でも停止
- **Import / Export** — フローをJSONファイルで保存・読み込み
- **日本語 / English** — UIの言語切替（設定は自動保存）

## Tech Stack

| 技術 | 用途 |
|---|---|
| [Electron](https://www.electronjs.org/) | デスクトップアプリフレームワーク |
| [@nut-tree-fork/nut-js](https://github.com/nut-tree-fork/nut-js) | OS レベルのキー/マウス入力シミュレーション |
| Plain HTML/CSS/JS | レンダラーUI |

## Requirements

- Node.js 18+
- Windows 11

## Getting Started

```bash
# リポジトリをクローン
git clone https://github.com/yabuchin/auto-op.git
cd auto-op

# 依存パッケージをインストール
npm install

# アプリを起動
npm start
```

## Usage

1. **操作タイプを選択** — Key / Mouse / Wait
2. **Capture ボタン** でキーやマウスボタンをキャプチャ
3. **モード選択** — Instant（瞬間）/ Held（長押し）
4. **Add to Flow** でフローに追加
5. **Start (F5)** で実行開始、**Stop (F6)** で停止

## Shortcuts

| キー | 機能 |
|---|---|
| F5 | 再生開始（アプリフォーカス時） |
| F6 | 再生停止（グローバル） |

## Project Structure

```
auto-op/
├── main.js              # Electron メインプロセス
├── preload.js           # contextBridge（IPC公開）
├── renderer/
│   ├── index.html       # UI
│   ├── styles.css       # Catppuccin Mocha テーマ
│   ├── renderer.js      # UIロジック
│   └── i18n.js          # 多言語対応（ja/en）
├── lib/
│   ├── replay-engine.js # 操作再生エンジン
│   ├── key-map.js       # DOM code → nut-js Key マッピング
│   └── operation-model.js # データモデル・バリデーション
└── package.json
```

## License

MIT
