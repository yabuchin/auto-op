# Auto-Op 仕様書

## 概要
Auto-Opは、キーボードとマウスの操作を記録・自動実行するWindows 11向けElectronデスクトップアプリケーションです。

## 技術スタック
- **Electron** v33+ - デスクトップアプリフレームワーク
- **@nut-tree-fork/nut-js** - OS レベルのキー/マウス入力シミュレーション
- **Plain HTML/CSS/JS** - レンダラーUI

## データモデル

### Operation（操作）
| フィールド | 型 | 説明 |
|---|---|---|
| id | string (UUID) | 一意の識別子 |
| type | "key" \| "mouse" \| "wait" | 操作タイプ |
| action | string \| null | キー名、マウスボタン名("left"/"right"/"middle")、またはnull(wait) |
| modifiers | string[] | 修飾キー配列 (例: ["LeftShift", "LeftControl"]) |
| mode | "instant" \| "held" | 即座に押して離す or 長押し |
| durationMs | number | held モードでの保持時間(ms)、または wait の待機時間 |
| label | string | UI表示用ラベル（自動生成） |

### Flow（フロー）- JSON export 形式
| フィールド | 型 | 説明 |
|---|---|---|
| version | number | フォーマットバージョン（現在: 1） |
| name | string | フロー名 |
| createdAt | string (ISO 8601) | 作成日時 |
| repeat | object | `{ mode: "count" | "infinite", count: number }` |
| operations | Operation[] | 操作の配列 |

## アーキテクチャ

### プロセス構成
- **Main Process** (`main.js`): BrowserWindow管理、IPC処理、グローバルホットキー、ファイルI/O
- **Preload** (`preload.js`): contextBridgeによる安全なIPC公開
- **Renderer** (`renderer/`): UI表示・操作ビルダー・キャプチャ

### IPCチャンネル一覧
| チャンネル | 方向 | 用途 |
|---|---|---|
| `replay:start` | renderer→main | 再生開始（operations, repeat を送信） |
| `replay:stop` | renderer→main | 再生停止リクエスト |
| `replay:stopped` | main→renderer | 再生停止完了通知 |
| `replay:progress` | main→renderer | 現在の実行位置（round, index） |
| `flow:export` | renderer→main | フローをJSONファイルとして保存 |
| `flow:import` | renderer→main | JSONファイルからフローを読み込み |

### Replay Engine (`lib/replay-engine.js`)
- 操作を順番に実行し、各操作前に abort フラグをチェック
- `_abortableSleep`: 長時間のスリープを50msチャンクに分割し、abort時に即座に中断
- `try/finally` パターンで、abort や エラー時にも必ず押下中のキーをリリース
- キー操作: `keyboard.pressKey` / `keyboard.releaseKey` を使用
- マウス操作: `mouse.click` / `mouse.pressButton` / `mouse.releaseButton` を使用

### キーマッピング (`lib/key-map.js`)
- DOM `KeyboardEvent.code` → nut-js `Key` enum への完全マッピング
- 英字キー、数字キー、ファンクションキー、修飾キー、ナビゲーションキー、記号キー、テンキー対応

### キャプチャ機能
- Captureボタンでリスニングモードに入る
- 修飾キー（Shift, Ctrl, Alt, Meta）は蓄積される
- 非修飾キー押下で確定し、キャプチャ終了
- マウスクリック（left/right/middle）もキャプチャ可能
- F5/F6はキャプチャ中でもスキップ（ホットキーと衝突回避）

## UI

### 操作ビルダー
- タイプ選択（Key / Mouse / Wait）
- Captureボタン（キー/マウスキャプチャ）
- モード選択（Instant / Held）
- 持続時間入力（Held / Wait モード時）
- Addボタンでフローに追加

### 操作フローリスト
- HTML5 Drag & Drop でドラッグ並び替え
- 各操作にインデックス番号、タイプバッジ、ラベル、削除ボタン
- 再生中は実行中の操作がハイライト表示

### コントロール
- **Start (F5)**: フロー再生開始
- **Stop (F6)**: フロー再生停止（グローバルホットキー、アプリ非フォーカス時も有効）
- **Import**: JSONファイルからフロー読み込み
- **Export**: 現在のフローをJSONファイルとして保存
- **Repeat**: Count（回数指定）/ Infinite（無限ループ）モード

### テーマ
- Catppuccin Mocha ベースのダークテーマ

## グローバルホットキー
| キー | 機能 |
|---|---|
| F5 | 再生開始（アプリフォーカス時のみ） |
| F6 | 再生停止（グローバル、アプリ非フォーカス時も有効） |

## セキュリティ
- `contextIsolation: true` - レンダラーはNode.jsに直接アクセスできない
- `nodeIntegration: false` - preload経由でのみIPCを利用
- Content Security Policy 設定済み
