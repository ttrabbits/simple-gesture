import { useEffect, useMemo, useRef, useState } from "react";
import { ACTIONS, type ActionId } from "../../lib/actions";
import {
  DIRECTIONS,
  directionLabel,
  exportSettingsJson,
  gestureKey,
  importSettingsJson,
  loadSettings,
  saveSettings,
  type Direction,
  type GestureMapping,
  type TrailSettings
} from "../../lib/settings";

type SaveState = "idle" | "saving" | "saved" | "error";

export function App() {
  const [mappings, setMappings] = useState<GestureMapping[]>([]);
  const [trail, setTrail] = useState<TrailSettings>({
    color: "#e53935",
    width: 4
  });
  const [isLoading, setIsLoading] = useState(true);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const importInput = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [transferStatus, setTransferStatus] = useState<{
    kind: "saved" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    void loadSettings()
      .then((settings) => {
        setMappings(settings.mappings);
        setTrail(settings.trail);
      })
      .catch(() => {
        setSaveState("error");
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const duplicateGestures = useMemo(() => {
    const counts = new Map<string, number>();
    for (const mapping of mappings) {
      const key = gestureKey(mapping.directions);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return new Set(
      [...counts.entries()]
        .filter(([, count]) => count > 1)
        .map(([gesture]) => gesture)
    );
  }, [mappings]);

  function updateMapping(id: string, update: Partial<GestureMapping>) {
    setMappings((current) =>
      current.map((mapping) =>
        mapping.id === id ? { ...mapping, ...update } : mapping
      )
    );
    setSaveState("idle");
  }

  function addMapping() {
    setMappings((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        directions: ["D"],
        action: "back"
      }
    ]);
    setSaveState("idle");
  }

  function removeMapping(id: string) {
    setMappings((current) => current.filter((mapping) => mapping.id !== id));
    setSaveState("idle");
  }

  function updateTrail(update: Partial<TrailSettings>) {
    setTrail((current) => ({ ...current, ...update }));
    setSaveState("idle");
  }

  async function handleSave() {
    if (duplicateGestures.size > 0) {
      return;
    }

    setSaveState("saving");
    try {
      await saveSettings({ version: 1, mappings, trail });
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }

  function handleExport() {
    const text = exportSettingsJson({ version: 1, mappings, trail });
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "simple-gesture-settings.json";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setTransferStatus({ kind: "saved", message: "設定JSONをエクスポートしました。" });
  }

  async function handleImport(file: File) {
    setIsImporting(true);
    setTransferStatus(null);
    try {
      const text = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.addEventListener("load", () => resolve(String(reader.result)), { once: true });
        reader.addEventListener("error", () => reject(new Error("ファイルを読み取れませんでした。")), { once: true });
        reader.readAsText(file);
      });
      const settings = importSettingsJson(text);
      setMappings(settings.mappings);
      setTrail(settings.trail);
      setSaveState("idle");
      setTransferStatus({
        kind: "saved",
        message: "設定JSONを読み込みました。内容を確認して「設定を保存」を押してください。"
      });
    } catch (error) {
      setTransferStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "設定JSONを読み込めませんでした。"
      });
    } finally {
      setIsImporting(false);
    }
  }

  if (isLoading) {
    return <main className="page">設定を読み込んでいます…</main>;
  }

  return (
    <main className="page">
      <header className="header">
        <div>
          <p className="eyebrow">SimpleGesture</p>
          <h1>ジェスチャ設定</h1>
          <p className="description">
            右ボタンを押したまま動かす方向と、実行するアクションを設定します。
          </p>
        </div>
        <button
          className="primaryButton"
          disabled={isImporting || saveState === "saving" || duplicateGestures.size > 0}
          onClick={handleSave}
          type="button"
        >
          {saveState === "saving" ? "保存中…" : "設定を保存"}
        </button>
      </header>

      <section className="card" aria-labelledby="gesture-list-title">
        <div className="sectionHeader">
          <div>
            <h2 id="gesture-list-title">登録済みジェスチャ</h2>
            <p>方向は1〜3個まで指定できます。</p>
          </div>
          <button className="secondaryButton" onClick={addMapping} type="button">
            ジェスチャを追加
          </button>
        </div>

        <div className="mappingList">
          {mappings.length === 0 && (
            <p className="emptyState">ジェスチャが登録されていません。</p>
          )}
          {mappings.map((mapping) => {
            const isDuplicate = duplicateGestures.has(
              gestureKey(mapping.directions)
            );

            return (
              <div className="mappingRow" key={mapping.id}>
                <fieldset>
                  <legend>ジェスチャ</legend>
                  <div className="directionGroup">
                    {mapping.directions.map((direction, index) => (
                      <select
                        aria-label={`方向 ${index + 1}`}
                        key={index}
                        onChange={(event) => {
                          const next = [...mapping.directions];
                          next[index] = event.target.value as Direction;
                          updateMapping(mapping.id, { directions: next });
                        }}
                        value={direction}
                      >
                        {DIRECTIONS.map((candidate) => (
                          <option key={candidate} value={candidate}>
                            {directionLabel(candidate)}
                          </option>
                        ))}
                      </select>
                    ))}
                    {mapping.directions.length < 3 && (
                      <button
                        aria-label="方向を追加"
                        className="iconButton"
                        onClick={() =>
                          updateMapping(mapping.id, {
                            directions: [...mapping.directions, "R"]
                          })
                        }
                        type="button"
                      >
                        ＋
                      </button>
                    )}
                    {mapping.directions.length > 1 && (
                      <button
                        aria-label="最後の方向を削除"
                        className="iconButton"
                        onClick={() =>
                          updateMapping(mapping.id, {
                            directions: mapping.directions.slice(0, -1)
                          })
                        }
                        type="button"
                      >
                        −
                      </button>
                    )}
                  </div>
                  {isDuplicate && (
                    <span className="fieldError">
                      同じジェスチャが重複しています
                    </span>
                  )}
                </fieldset>

                <label className="actionField">
                  <span>アクション</span>
                  <select
                    onChange={(event) =>
                      updateMapping(mapping.id, {
                        action: event.target.value as ActionId
                      })
                    }
                    value={mapping.action}
                  >
                    {Object.entries(ACTIONS).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  className="deleteButton"
                  onClick={() => removeMapping(mapping.id)}
                  type="button"
                >
                  削除
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card trailCard" aria-labelledby="trail-title">
        <div className="sectionHeader">
          <div>
            <h2 id="trail-title">軌跡の表示</h2>
            <p>右ドラッグ中に表示するラインの見た目を設定します。</p>
          </div>
        </div>
        <div className="trailSettings">
          <label className="trailField">
            <span>ラインの色</span>
            <div className="colorControl">
              <input
                aria-label="ラインの色"
                onChange={(event) =>
                  updateTrail({ color: event.target.value })
                }
                type="color"
                value={trail.color}
              />
              <output>{trail.color.toUpperCase()}</output>
            </div>
          </label>
          <label className="trailField">
            <span>ラインの太さ</span>
            <div className="widthControl">
              <input
                aria-label="ラインの太さ"
                max="12"
                min="1"
                onChange={(event) =>
                  updateTrail({ width: Number(event.target.value) })
                }
                type="range"
                value={trail.width}
              />
              <output>{trail.width}px</output>
            </div>
          </label>
          <div className="trailPreview" aria-label="軌跡のプレビュー">
            <span
              style={{
                backgroundColor: trail.color,
                height: `${trail.width}px`
              }}
            />
          </div>
        </div>
      </section>

      <section className="card transferCard" aria-labelledby="transfer-title">
        <div className="sectionHeader">
          <div>
            <h2 id="transfer-title">設定のエクスポート・インポート</h2>
            <p>ジェスチャと軌跡の設定をJSONファイルで保存・復元します。</p>
          </div>
        </div>
        <div className="transferControls">
          <button
            className="secondaryButton"
            disabled={isImporting || duplicateGestures.size > 0}
            onClick={handleExport}
            type="button"
          >
            JSONをエクスポート
          </button>
          <button
            className="secondaryButton"
            disabled={isImporting || saveState === "saving"}
            onClick={() => importInput.current?.click()}
            type="button"
          >
            {isImporting ? "読み込み中…" : "JSONをインポート"}
          </button>
          <input
            accept=".json,application/json"
            aria-label="設定JSONファイル"
            hidden
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void handleImport(file);
            }}
            ref={importInput}
            type="file"
          />
          <p>エクスポートには画面上の未保存の変更も含まれます。インポート後は内容を確認して保存してください。</p>
          {transferStatus && (
            <output className={`status--${transferStatus.kind}`} aria-live="polite">
              {transferStatus.message}
            </output>
          )}
        </div>
      </section>

      <div aria-live="polite" className={`status status--${saveState}`}>
        {saveState === "saved" && "設定を保存しました。"}
        {saveState === "error" && "設定を保存できませんでした。"}
        {duplicateGestures.size > 0 &&
          "重複するジェスチャを修正してから保存してください。"}
      </div>
    </main>
  );
}
