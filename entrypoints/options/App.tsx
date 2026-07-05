import { useEffect, useMemo, useState } from "react";
import { ACTIONS, type ActionId } from "../../lib/actions";
import {
  DIRECTIONS,
  directionLabel,
  gestureKey,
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
        <button className="primaryButton" onClick={handleSave} type="button">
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

      <div aria-live="polite" className={`status status--${saveState}`}>
        {saveState === "saved" && "設定を保存しました。"}
        {saveState === "error" && "設定を保存できませんでした。"}
        {duplicateGestures.size > 0 &&
          "重複するジェスチャを修正してから保存してください。"}
      </div>
    </main>
  );
}
