// ── i18n ─────────────────────────────────────────────────
const TRANSLATIONS = {
  ja: {
    "header.subtitle": "キーボード & マウス自動化",
    "builder.title": "操作を追加",
    "builder.type": "タイプ",
    "builder.type.key": "キー",
    "builder.type.mouse": "マウス",
    "builder.type.wait": "待機",
    "builder.keyButton": "キー / ボタン",
    "builder.capture": "キャプチャ",
    "builder.captureDisplay": "—",
    "builder.mouseButton": "ボタン",
    "builder.mouseButton.left": "左",
    "builder.mouseButton.right": "右",
    "builder.mouseButton.middle": "中央",
    "builder.mode": "モード",
    "builder.mode.instant": "瞬間",
    "builder.mode.held": "長押し",
    "builder.duration": "継続時間 (ms)",
    "builder.addToFlow": "フローに追加",
    "flow.title": "操作フロー",
    "flow.repeat": "繰り返し",
    "flow.repeat.count": "回数",
    "flow.repeat.infinite": "無限",
    "flow.start": "開始 (F5)",
    "flow.stop": "停止 (F6)",
    "flow.import": "インポート",
    "flow.export": "エクスポート",
    "flow.empty": "操作がありません。上から追加してください。",
    "status.ready": "準備完了",
    "status.running": "実行中...",
    "status.stopped": "停止済み",
    "status.exported": "エクスポート完了",
    "status.importError": "インポートエラー: ",
    "status.imported": "インポート完了",
    "status.round": "ラウンド",
    "status.step": "ステップ",
    "capture.listening": "入力待ち...",
    "capture.pressKey": "キーを押すかクリックしてください...",
    "capture.pleaseCapture": "先にキーをキャプチャしてください！",
  },
  en: {
    "header.subtitle": "Keyboard & Mouse Automation",
    "builder.title": "Add Operation",
    "builder.type": "Type",
    "builder.type.key": "Key",
    "builder.type.mouse": "Mouse",
    "builder.type.wait": "Wait",
    "builder.keyButton": "Key / Button",
    "builder.capture": "Capture",
    "builder.captureDisplay": "—",
    "builder.mouseButton": "Button",
    "builder.mouseButton.left": "Left",
    "builder.mouseButton.right": "Right",
    "builder.mouseButton.middle": "Middle",
    "builder.mode": "Mode",
    "builder.mode.instant": "Instant",
    "builder.mode.held": "Held",
    "builder.duration": "Duration (ms)",
    "builder.addToFlow": "Add to Flow",
    "flow.title": "Operation Flow",
    "flow.repeat": "Repeat",
    "flow.repeat.count": "Count",
    "flow.repeat.infinite": "Infinite",
    "flow.start": "Start (F5)",
    "flow.stop": "Stop (F6)",
    "flow.import": "Import",
    "flow.export": "Export",
    "flow.empty": "No operations yet. Add one above.",
    "status.ready": "Ready",
    "status.running": "Running...",
    "status.stopped": "Stopped",
    "status.exported": "Exported successfully",
    "status.importError": "Import error: ",
    "status.imported": "Imported",
    "status.round": "Round",
    "status.step": "Step",
    "capture.listening": "Listening...",
    "capture.pressKey": "Press a key or click...",
    "capture.pleaseCapture": "Please capture a key first!",
  },
};

let currentLang = "ja";

function setLanguage(lang) {
  if (!TRANSLATIONS[lang]) lang = "ja";
  currentLang = lang;
  document.documentElement.lang = lang;

  // Update all elements with data-i18n attribute
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (TRANSLATIONS[currentLang][key]) {
      el.textContent = TRANSLATIONS[currentLang][key];
    }
  });

  // Update elements with data-i18n-option (for <option> elements)
  document.querySelectorAll("[data-i18n-option]").forEach((el) => {
    const key = el.getAttribute("data-i18n-option");
    if (TRANSLATIONS[currentLang][key]) {
      el.textContent = TRANSLATIONS[currentLang][key];
    }
  });
}

function t(key) {
  return (TRANSLATIONS[currentLang] && TRANSLATIONS[currentLang][key]) || key;
}
