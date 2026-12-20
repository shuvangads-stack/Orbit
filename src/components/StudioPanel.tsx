import { useRef, useState } from 'react';
import {
  Check,
  Download,
  Pencil,
  RotateCcw,
  Save,
  Shuffle,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  FORMA_ENVIRONMENTS,
  FORMA_PALETTES,
  FORMA_SCULPTURES,
  STUDIO_PRESETS,
  type EnvironmentId,
  type FormId,
  type PaletteId,
  type SavedPreset,
  type SculptureConfig,
} from '../data/formaData';
import { exportConfigJson, parseImportedConfigJson } from '../engine/storage';

type StudioTab = 'sculpt' | 'atmosphere' | 'library';

interface StudioPanelProps {
  config: SculptureConfig;
  savedPresets: SavedPreset[];
  onChangeConfig: (patch: Partial<SculptureConfig>) => void;
  onApplyFullConfig: (config: SculptureConfig) => void;
  onReset: () => void;
  onRandomize: () => void;
  onSavePreset: (name: string) => void;
  onRenamePreset: (id: string, name: string) => void;
  onDeletePreset: (id: string) => void;
  onClose: () => void;
}

interface SliderRowProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
}

function SliderRow({ id, label, value, min, max, step, display, onChange }: SliderRowProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <label htmlFor={id} className="text-[#c8cde0]">
          {label}
        </label>
        <span className="font-mono-tabular text-[#8f96b0]">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="forma-slider"
      />
    </div>
  );
}

export function StudioPanel({
  config,
  savedPresets,
  onChangeConfig,
  onApplyFullConfig,
  onReset,
  onRandomize,
  onSavePreset,
  onRenamePreset,
  onDeletePreset,
  onClose,
}: StudioPanelProps) {
  const [tab, setTab] = useState<StudioTab>('sculpt');
  const [presetName, setPresetName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [importText, setImportText] = useState('');
  const [showImportBox, setShowImportBox] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showStatus = (kind: 'ok' | 'error', text: string) => {
    setFeedback({ kind, text });
  };

  const handleSave = () => {
    const label = presetName.trim() || `${config.formation.charAt(0).toUpperCase() + config.formation.slice(1)} Study`;
    onSavePreset(label);
    setPresetName('');
    showStatus('ok', `Saved "${label}" locally.`);
  };

  const handleExport = () => {
    const label = presetName.trim() || `forma-${config.formation}-${config.environment}`;
    const json = exportConfigJson(label, config);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${label.toLowerCase().replace(/[^a-z0-9-_]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showStatus('ok', 'Exported configuration JSON.');
  };

  const applyImportedJson = (text: string) => {
    const result = parseImportedConfigJson(text);
    if (!result.ok) {
      showStatus('error', result.error);
      return;
    }
    onApplyFullConfig(result.config);
    setImportText('');
    setShowImportBox(false);
    showStatus('ok', `Loaded "${result.name}".`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      applyImportedJson(String(reader.result || ''));
    };
    reader.onerror = () => {
      showStatus('error', 'Could not read the selected file.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const commitRename = () => {
    if (editingId && editingName.trim()) {
      onRenamePreset(editingId, editingName.trim());
      showStatus('ok', 'Preset renamed.');
    }
    setEditingId(null);
    setEditingName('');
  };

  return (
    <aside
      aria-label="Creation Studio"
      className="fixed z-20 right-0 bottom-0 w-full md:top-[76px] md:right-5 md:bottom-5 md:w-[352px] max-h-[54svh] md:max-h-none flex flex-col bg-[#080b14]/94 border-t md:border border-white/12 md:rounded-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0">
        <div>
          <h2 className="font-display text-sm font-semibold text-white tracking-tight">Creation Studio</h2>
          <p className="text-[11px] text-[#9097b2]">Live mathematical sculpture parameters</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Studio"
          className="w-8 h-8 inline-flex items-center justify-center rounded-full border border-white/14 text-[#cbd0e2] hover:text-white hover:border-white/40 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-white/10 px-3 pt-2 shrink-0" role="tablist">
        {(
          [
            { id: 'sculpt', label: 'Sculpt' },
            { id: 'atmosphere', label: 'Atmosphere' },
            { id: 'library', label: 'Library' },
          ] as { id: StudioTab; label: string }[]
        ).map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-white text-white'
                  : 'border-transparent text-[#8f96b0] hover:text-[#dce0f0]'
              }`}
            >
              {t.label}
              {t.id === 'library' && savedPresets.length > 0 ? (
                <span className="ml-1.5 font-mono-tabular text-[11px] text-[#9097b2]">
                  {savedPresets.length}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto forma-scroll px-5 py-3.5 pb-6 space-y-4">
        {tab === 'sculpt' && (
          <>
            {/* Formation selection */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#dce0f0]">Formation</div>
              <div className="grid grid-cols-2 gap-1.5">
                {FORMA_SCULPTURES.map((s) => {
                  const active = config.formation === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onChangeConfig({ formation: s.id as FormId })}
                      aria-pressed={active}
                      className={`px-3 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer flex items-center justify-between border ${
                        active
                          ? 'bg-white text-[#080a10] border-white font-semibold'
                          : 'bg-white/[0.04] text-[#d6daea] border-white/10 hover:border-white/30'
                      }`}
                    >
                      <span className="truncate">{s.name}</span>
                      <span className={`font-mono-tabular text-[10px] ${active ? 'text-[#394055]' : 'text-[#7e85a0]'}`}>
                        {s.index}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-2 pt-2.5 border-t border-white/10">
              <SliderRow
                id="ctrl-count"
                label="Particle count"
                min={2000}
                max={24000}
                step={500}
                value={config.particleCount}
                display={config.particleCount.toLocaleString('en-US')}
                onChange={(v) => onChangeConfig({ particleCount: v })}
              />
              <SliderRow
                id="ctrl-size"
                label="Particle size"
                min={0.4}
                max={2.2}
                step={0.05}
                value={config.particleSize}
                display={`${config.particleSize.toFixed(2)}×`}
                onChange={(v) => onChangeConfig({ particleSize: v })}
              />
              <SliderRow
                id="ctrl-speed"
                label="Particle speed"
                min={0.1}
                max={2.5}
                step={0.05}
                value={config.particleSpeed}
                display={`${config.particleSpeed.toFixed(2)}×`}
                onChange={(v) => onChangeConfig({ particleSpeed: v })}
              />
              <SliderRow
                id="ctrl-rotation"
                label="Rotation speed"
                min={0}
                max={1.2}
                step={0.02}
                value={config.rotationSpeed}
                display={`${config.rotationSpeed.toFixed(2)}`}
                onChange={(v) => onChangeConfig({ rotationSpeed: v })}
              />
              <SliderRow
                id="ctrl-wave"
                label="Wave intensity"
                min={0}
                max={1.8}
                step={0.05}
                value={config.waveIntensity}
                display={config.waveIntensity.toFixed(2)}
                onChange={(v) => onChangeConfig({ waveIntensity: v })}
              />
              <SliderRow
                id="ctrl-glow"
                label="Glow intensity"
                min={0.3}
                max={2.0}
                step={0.05}
                value={config.glowIntensity}
                display={config.glowIntensity.toFixed(2)}
                onChange={(v) => onChangeConfig({ glowIntensity: v })}
              />
              <SliderRow
                id="ctrl-scale"
                label="Shape scale"
                min={0.55}
                max={1.6}
                step={0.05}
                value={config.shapeScale}
                display={`${config.shapeScale.toFixed(2)}×`}
                onChange={(v) => onChangeConfig({ shapeScale: v })}
              />
            </div>

            {/* Curated presets */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-xs font-medium text-[#dce0f0]">Studio presets</div>
              <div className="grid grid-cols-2 gap-1.5">
                {STUDIO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onApplyFullConfig(preset.config);
                      showStatus('ok', `Applied ${preset.name}.`);
                    }}
                    className="px-3 py-2 rounded-lg text-left border border-white/10 bg-white/[0.03] hover:bg-white/[0.09] hover:border-white/25 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-medium text-white truncate">{preset.name}</div>
                    <div className="text-[11px] text-[#8d94af] truncate">{preset.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'atmosphere' && (
          <>
            {/* Color Palette */}
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-[#dce0f0]">Color palette</div>
              <div className="grid grid-cols-2 gap-2">
                {FORMA_PALETTES.map((p) => {
                  const active = config.palette === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onChangeConfig({ palette: p.id as PaletteId })}
                      aria-pressed={active}
                      className={`px-3 py-2.5 rounded-lg border flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-white bg-white/10 text-white'
                          : 'border-white/10 bg-white/[0.03] text-[#ccd0e0] hover:border-white/30'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full shrink-0"
                        style={{ background: `linear-gradient(135deg, ${p.swatchA}, ${p.swatchB})` }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium truncate">{p.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Background Atmosphere / Environments */}
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <div className="text-xs font-medium text-[#dce0f0]">Background atmosphere</div>
              <div className="space-y-2">
                {FORMA_ENVIRONMENTS.map((env) => {
                  const active = config.environment === env.id;
                  return (
                    <button
                      key={env.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig({
                          environment: env.id as EnvironmentId,
                        })
                      }
                      aria-pressed={active}
                      className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                        active
                          ? 'border-white bg-white/10'
                          : 'border-white/10 bg-white/[0.025] hover:border-white/30'
                      }`}
                    >
                      <span
                        className="w-9 h-9 rounded-lg shrink-0 border border-white/15"
                        style={{
                          background: `radial-gradient(circle at 35% 35%, ${env.haloPrimary}, ${env.bgInner} 65%, ${env.bgOuter})`,
                        }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-white">{env.name}</div>
                        <div className="text-[11px] text-[#959cb6] truncate">{env.mood}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === 'library' && (
          <div className="space-y-5">
            {/* Save current creation */}
            <div className="space-y-2.5">
              <label htmlFor="preset-name-input" className="block text-xs font-medium text-[#dce0f0]">
                Save current sculpture
              </label>
              <div className="flex gap-2">
                <input
                  id="preset-name-input"
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSave();
                  }}
                  placeholder="Name your creation..."
                  maxLength={60}
                  className="flex-1 min-w-0 px-3 py-2 text-xs rounded-lg bg-white/[0.06] border border-white/14 text-white placeholder-[#7d84a0]"
                />
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-3.5 py-2 rounded-lg bg-white text-[#080a10] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#e5e8ff] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save
                </button>
              </div>
              <p className="text-[11px] text-[#8087a2]">
                Saved locally in this browser.
              </p>
            </div>

            {/* Export / Import */}
            <div className="flex gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={handleExport}
                className="flex-1 py-2 px-3 rounded-lg border border-white/14 bg-white/[0.04] hover:border-white/35 text-xs text-[#e6e9f8] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => setShowImportBox((v) => !v)}
                className="flex-1 py-2 px-3 rounded-lg border border-white/14 bg-white/[0.04] hover:border-white/35 text-xs text-[#e6e9f8] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Import sculpture JSON file"
              />
            </div>

            {showImportBox && (
              <div className="space-y-2 p-3 rounded-xl border border-white/12 bg-white/[0.03]">
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  rows={4}
                  placeholder='Paste exported JSON here, or choose a file...'
                  className="w-full p-2.5 text-[11px] font-mono-tabular rounded-lg bg-[#05070e] border border-white/12 text-[#e8ecff] placeholder-[#6c738d]"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => applyImportedJson(importText)}
                    className="flex-1 py-1.5 rounded-lg bg-white text-[#080a10] text-xs font-semibold cursor-pointer"
                  >
                    Apply JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="py-1.5 px-3 rounded-lg border border-white/16 text-xs text-[#d6daea] hover:border-white/35 cursor-pointer whitespace-nowrap"
                  >
                    Choose file
                  </button>
                </div>
              </div>
            )}

            {feedback && (
              <p
                role="status"
                className={`text-xs px-3 py-2 rounded-lg border ${
                  feedback.kind === 'error'
                    ? 'border-red-400/40 bg-red-500/10 text-red-200'
                    : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                }`}
              >
                {feedback.text}
              </p>
            )}

            {/* Saved Presets List */}
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="text-xs font-medium text-[#dce0f0]">Saved presets</div>
              {savedPresets.length === 0 ? (
                <p className="text-xs text-[#8087a2] py-4 text-center">
                  No saved creations yet. Adjust the sculpture and save your first study above.
                </p>
              ) : (
                <div className="space-y-2">
                  {savedPresets.map((preset) => {
                    const isEditing = editingId === preset.id;
                    return (
                      <div
                        key={preset.id}
                        className="p-3 rounded-xl border border-white/10 bg-white/[0.03] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          {isEditing ? (
                            <div className="flex-1 flex gap-1.5">
                              <input
                                type="text"
                                value={editingName}
                                onChange={(e) => setEditingName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitRename();
                                  if (e.key === 'Escape') setEditingId(null);
                                }}
                                aria-label="Rename preset"
                                autoFocus
                                className="flex-1 min-w-0 px-2 py-1 text-xs rounded bg-[#05070e] border border-white/25 text-white"
                              />
                              <button
                                type="button"
                                onClick={commitRename}
                                aria-label="Confirm rename"
                                className="p-1 text-emerald-300 hover:text-emerald-200 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white truncate">{preset.name}</div>
                              <div className="text-[11px] text-[#8d94af] capitalize">
                                {preset.config.formation} · {preset.config.environment} ·{' '}
                                {preset.config.particleCount.toLocaleString('en-US')}
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onApplyFullConfig(preset.config);
                              showStatus('ok', `Loaded "${preset.name}".`);
                            }}
                            className="flex-1 py-1.5 px-2.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white transition-colors cursor-pointer"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(preset.id);
                              setEditingName(preset.name);
                            }}
                            aria-label={`Rename ${preset.name}`}
                            className="p-1.5 rounded-md border border-white/12 text-[#b8bed4] hover:text-white hover:border-white/30 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeletePreset(preset.id);
                              showStatus('ok', `Deleted "${preset.name}".`);
                            }}
                            aria-label={`Delete ${preset.name}`}
                            className="p-1.5 rounded-md border border-white/12 text-[#b8bed4] hover:text-red-300 hover:border-red-400/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Persistent Reset / Randomize Footer */}
      <div className="flex items-center gap-2 px-5 py-3 border-t border-white/10 bg-[#060911] shrink-0">
        <button
          type="button"
          onClick={() => {
            onReset();
            showStatus('ok', 'Reset to default settings.');
          }}
          className="flex-1 py-2 px-3 rounded-lg border border-white/14 bg-white/[0.04] hover:border-white/35 text-xs font-medium text-[#dce0f0] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
        <button
          type="button"
          onClick={() => {
            onRandomize();
            showStatus('ok', 'Generated new variation.');
          }}
          className="flex-1 py-2 px-3 rounded-lg bg-white text-[#080a10] hover:bg-[#e3e6ff] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Shuffle className="w-3.5 h-3.5" />
          Randomize
        </button>
      </div>
    </aside>
  );
}
