import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  DEFAULT_CONFIG,
  FORMA_ENVIRONMENTS,
  FORMA_PALETTES,
  FORMA_SCULPTURES,
  getEnvironmentById,
  getSculptureById,
  type AppMode,
  type EnvironmentId,
  type PaletteId,
  type SavedPreset,
  type SculptureConfig,
  type SculptureSpec,
} from './data/formaData';
import {
  createSavedPreset,
  deleteSavedPreset,
  loadSavedPresets,
  persistSavedPresets,
  renameSavedPreset,
} from './engine/storage';
import { EnvironmentsView } from './components/EnvironmentsView';
import { ExhibitionView } from './components/ExhibitionView';
import { FormaBrand } from './components/FormaBrand';
import { SculptureCanvas } from './components/SculptureCanvas';
import { StudioPanel } from './components/StudioPanel';

function getInitialMode(): AppMode {
  if (typeof window === 'undefined') return 'intro';
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return 'gallery';
  const view = params.get('view');
  if (view === 'studio' || view === 'exhibition' || view === 'environments' || view === 'experience') {
    return view;
  }
  return 'intro';
}

function getInitialAdaptiveCount(): number {
  if (typeof window === 'undefined') return DEFAULT_CONFIG.particleCount;
  return window.innerWidth < 768 ? 8500 : DEFAULT_CONFIG.particleCount;
}

export default function App() {
  const [mode, setMode] = useState<AppMode>(getInitialMode);
  const [config, setConfig] = useState<SculptureConfig>(() => ({
    ...DEFAULT_CONFIG,
    particleCount: getInitialAdaptiveCount(),
  }));
  const [paused, setPaused] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>(() => loadSavedPresets());
  const [resetSignal, setResetSignal] = useState(0);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);

  const activeSculpture = useMemo(() => getSculptureById(config.formation), [config.formation]);
  const activeEnvironment = useMemo(() => getEnvironmentById(config.environment), [config.environment]);
  const activeIndex = useMemo(
    () => FORMA_SCULPTURES.findIndex((s) => s.id === config.formation),
    [config.formation],
  );
  const corePalettes = useMemo(() => FORMA_PALETTES.filter((p) => p.core), []);

  // Persist user presets to browser localStorage
  useEffect(() => {
    persistSavedPresets(savedPresets);
  }, [savedPresets]);

  // Keep native fullscreen state synchronized if user exits via browser Escape
  useEffect(() => {
    const onFsChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsNativeFullscreen(fs);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const updateConfig = useCallback((patch: Partial<SculptureConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const stepSculpture = useCallback((delta: number) => {
    setConfig((prev) => {
      const idx = FORMA_SCULPTURES.findIndex((s) => s.id === prev.formation);
      const next = FORMA_SCULPTURES[(idx + delta + FORMA_SCULPTURES.length) % FORMA_SCULPTURES.length];
      return {
        ...prev,
        formation: next.id,
        waveIntensity: next.defaultWave,
        particleSpeed: next.defaultSpeed,
        rotationSpeed: next.defaultRotation,
      };
    });
  }, []);

  const jumpToSculpture = useCallback((sculpture: SculptureSpec, nextMode?: AppMode) => {
    setConfig((prev) => ({
      ...prev,
      formation: sculpture.id,
      palette: sculpture.defaultPalette,
      environment: sculpture.defaultEnvironment,
      waveIntensity: sculpture.defaultWave,
      particleSpeed: sculpture.defaultSpeed,
      rotationSpeed: sculpture.defaultRotation,
      shapeScale: sculpture.defaultScale,
    }));
    if (nextMode) setMode(nextMode);
  }, []);

  const handleApplyEnvironment = useCallback((envId: EnvironmentId, returnToGallery = false) => {
    const env = getEnvironmentById(envId);
    setConfig((prev) => ({
      ...prev,
      environment: envId,
      palette: env.paletteId,
    }));
    if (returnToGallery) setMode('gallery');
  }, []);

  const handleEnterExperience = useCallback(() => {
    setMode('experience');
    if (typeof document.documentElement.requestFullscreen === 'function') {
      document.documentElement.requestFullscreen().catch(() => {
        // Ignore if blocked inside sandboxed iframe; CSS fullscreen experience still runs smoothly.
      });
    }
  }, []);

  const handleExitExperience = useCallback(() => {
    setMode('gallery');
    if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const handleReset = useCallback(() => {
    setConfig({
      ...DEFAULT_CONFIG,
      particleCount: getInitialAdaptiveCount(),
    });
    setResetSignal((n) => n + 1);
  }, []);

  const handleRandomize = useCallback(() => {
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    const rand = (min: number, max: number) => Number((min + Math.random() * (max - min)).toFixed(2));
    setConfig({
      formation: pick(FORMA_SCULPTURES).id,
      palette: pick(FORMA_PALETTES).id,
      environment: pick(FORMA_ENVIRONMENTS).id,
      particleCount: Math.round(rand(8000, 20000) / 500) * 500,
      particleSize: rand(0.75, 1.45),
      particleSpeed: rand(0.5, 1.65),
      rotationSpeed: rand(0.1, 0.5),
      glowIntensity: rand(0.75, 1.55),
      waveIntensity: rand(0.15, 1.25),
      shapeScale: rand(0.85, 1.22),
    });
  }, []);

  const handleSavePreset = useCallback(
    (name: string) => {
      const next = createSavedPreset(name, config);
      setSavedPresets((prev) => [next, ...prev]);
    },
    [config],
  );

  const handleRenamePreset = useCallback((id: string, name: string) => {
    setSavedPresets((prev) => renameSavedPreset(prev, id, name));
  }, []);

  const handleDeletePreset = useCallback((id: string) => {
    setSavedPresets((prev) => deleteSavedPreset(prev, id));
  }, []);

  // Global keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (inInput) return;

      if (mode === 'intro' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        setMode('gallery');
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepSculpture(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepSculpture(-1);
      } else if (e.key === ' ' && tag !== 'BUTTON') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'Escape') {
        if (mode === 'experience') {
          handleExitExperience();
        } else if (mode === 'studio' || mode === 'exhibition' || mode === 'environments') {
          setMode('gallery');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, stepSculpture, handleExitExperience]);

  const showHeader = mode !== 'intro' && mode !== 'experience';

  return (
    <main className="relative w-full h-svh min-h-[600px] overflow-hidden bg-[#05070e] text-[#f4f6ff] select-none">
      {/* Persistent Three.js WebGL particle universe (with Canvas 2D fallback) */}
      <SculptureCanvas config={config} mode={mode} paused={paused} resetSignal={resetSignal} />

      {/* 1. CINEMATIC INTRODUCTION */}
      {mode === 'intro' && (
        <section
          aria-label="Welcome to FORMA"
          className="fixed inset-0 z-30 flex flex-col items-center justify-between px-6 py-10 md:py-14 pointer-events-none"
        >
          <div className="forma-fade-in">
            <FormaBrand />
          </div>

          <div
            className="text-center max-w-2xl space-y-5 px-10 py-14 forma-fade-in"
            style={{
              background:
                'radial-gradient(closest-side, rgba(5,7,14,0.72) 0%, rgba(5,7,14,0.34) 56%, transparent 100%)',
            }}
          >
            <p className="text-xs md:text-sm tracking-[0.22em] uppercase text-[#e4e8f7]">
              The living digital art universe
            </p>
            <h1
              className="font-display text-5xl sm:text-7xl md:text-[92px] font-medium tracking-[-0.045em] leading-[0.95] text-white"
              style={{ textShadow: '0 8px 36px rgba(5,7,14,0.75)' }}
            >
              FORMA
            </h1>
            <p className="text-sm md:text-lg text-[#d7dcf0] max-w-lg mx-auto leading-relaxed">
              Explore what happens when art meets mathematics.
            </p>
            <div className="pt-4 flex flex-wrap items-center justify-center gap-3 pointer-events-auto">
              <button
                type="button"
                onClick={() => setMode('gallery')}
                className="px-7 py-3.5 rounded-full bg-white text-[#070912] text-xs md:text-sm font-semibold tracking-wide hover:bg-[#e4e8ff] transition-colors cursor-pointer whitespace-nowrap"
              >
                Enter Experience
              </button>
              <button
                type="button"
                onClick={() => setMode('studio')}
                className="px-6 py-3.5 rounded-full border border-white/30 bg-[#080b16]/85 text-white text-xs md:text-sm font-medium hover:border-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Open Studio
              </button>
            </div>
          </div>

          <p className="text-xs text-[#9ca3be] tracking-wide forma-fade-in">
            Drag to rotate · Scroll to zoom · Eight interactive sculptures
          </p>
        </section>
      )}

      {/* 2. TOP BAR (3-zone contract: Brand — 4 nav links — 1 primary action) */}
      {showHeader && (
        <header className="fixed top-0 inset-x-0 z-30 h-[72px] px-5 md:px-[5%] flex items-center justify-between gap-6 border-b border-white/10 bg-[#05070e]/55">
          <FormaBrand compact onClick={() => setMode('gallery')} />

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
            {(
              [
                { id: 'gallery', label: 'Gallery' },
                { id: 'studio', label: 'Studio' },
                { id: 'exhibition', label: 'Exhibition' },
                { id: 'environments', label: 'Environments' },
              ] as { id: AppMode; label: string }[]
            ).map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 border-b ${
                    active
                      ? 'text-white border-white'
                      : 'text-[#9ea5bf] border-transparent hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleEnterExperience}
            className="px-4 py-2 rounded-full bg-white text-[#080a10] text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#e5e8ff] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Experience
          </button>
        </header>
      )}

      {/* Mobile compact navigation strip (only below md, well under 15% cap with header) */}
      {showHeader && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed top-[72px] inset-x-0 z-30 h-[42px] px-4 flex items-center justify-around border-b border-white/10 bg-[#05070e]/85"
        >
          {(
            [
              { id: 'gallery', label: 'Gallery' },
              { id: 'studio', label: 'Studio' },
              { id: 'exhibition', label: 'Exhibition' },
              { id: 'environments', label: 'Atmospheres' },
            ] as { id: AppMode; label: string }[]
          ).map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`text-[11px] font-medium whitespace-nowrap cursor-pointer pb-0.5 border-b ${
                  active ? 'text-white border-white' : 'text-[#9097b2] border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}

      {/* 3. GALLERY VIEW (Preserves classic FORMA composition with 8 sculptures & 4+ palettes) */}
      {mode === 'gallery' && (
        <>
          <div
            aria-hidden="true"
            className="md:hidden fixed top-[114px] inset-x-0 h-[190px] z-[5] pointer-events-none"
            style={{
              background:
                'linear-gradient(to bottom, rgba(5,7,14,0.72) 0%, rgba(5,7,14,0.36) 58%, transparent 100%)',
            }}
          />
          <section className="fixed z-10 left-[5%] md:left-[6%] top-[132px] md:top-[44%] md:-translate-y-1/2 max-w-[380px] md:max-w-[460px] pointer-events-none forma-fade-in">
            <div className="flex items-center gap-3 text-xs text-[#a4abc4] font-mono-tabular">
              <span style={{ color: activeEnvironment.accentHex }}>
                {activeSculpture.index} / 08
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-sans tracking-normal">{activeSculpture.category}</span>
            </div>
            <h1
              aria-live="polite"
              className="font-display text-[54px] sm:text-[76px] lg:text-[118px] font-medium tracking-[-0.055em] leading-[0.94] text-white mt-3 md:mt-4 mb-4 md:mb-5"
            >
              {activeSculpture.name}
            </h1>
            <p className="text-sm md:text-[15px] text-[#aeb4cc] leading-relaxed whitespace-pre-line">
              {activeSculpture.description}
            </p>
            <p className="mt-4 text-xs text-[#888faa]">
              Atmosphere · {activeEnvironment.name}
            </p>
          </section>

          {/* Bottom Controls */}
          <div className="fixed z-20 bottom-[68px] md:bottom-[92px] left-1/2 -translate-x-1/2 md:translate-x-0 md:left-[6%] flex items-center gap-3 md:gap-4">
            <button
              type="button"
              onClick={() => stepSculpture(-1)}
              aria-label="Previous sculpture"
              className="w-11 h-11 md:w-12 md:h-12 rounded-full border border-white/25 bg-[#0c101d]/80 text-white inline-flex items-center justify-center hover:border-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => stepSculpture(1)}
              aria-label="Next sculpture"
              className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-[#eff1ff] text-[#0b0d16] inline-flex items-center justify-center hover:bg-white transition-colors cursor-pointer shrink-0"
            >
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 pl-4 ml-1 border-l border-white/20">
              {corePalettes.map((pal) => {
                const active = config.palette === pal.id;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    aria-label={pal.name}
                    aria-pressed={active}
                    onClick={() =>
                      updateConfig({
                        palette: pal.id as PaletteId,
                        ...(pal.id === 'aurora' ? { environment: 'aurora' } : {}),
                        ...(pal.id === 'solar' ? { environment: 'solar' } : {}),
                      })
                    }
                    className={`w-5 h-5 rounded-full border-0 p-0 cursor-pointer transition-transform hover:scale-110 shrink-0 ${
                      active ? 'outline outline-1 outline-white outline-offset-4' : ''
                    }`}
                    style={{
                      background: `linear-gradient(135deg, ${pal.swatchA}, ${pal.swatchB})`,
                    }}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play rotation' : 'Pause rotation'}
              className="ml-1 md:ml-2 h-10 px-4 rounded-full border border-white/20 bg-[#0c101d]/80 text-xs font-medium text-white inline-flex items-center gap-2 hover:border-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{paused ? 'Play' : 'Pause'}</span>
            </button>
          </div>

          <div className="hidden md:flex fixed z-10 bottom-[106px] right-[6%] items-center gap-4 text-xs text-[#989fb8] pointer-events-none">
            <span>Drag to rotate · Scroll to zoom</span>
          </div>

          {/* Minimal Footer with clickable 8-sculpture progress meter */}
          <footer className="fixed z-20 bottom-0 inset-x-0 h-[56px] md:h-[66px] px-[5%] flex items-center justify-between border-t border-white/10 text-[11px] text-[#8d94b0]">
            <span className="whitespace-nowrap hidden sm:inline">FORMA / Digital gallery</span>
            <div className="flex items-center gap-1.5" role="group" aria-label="Sculpture index">
              {FORMA_SCULPTURES.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Go to ${s.name}`}
                  onClick={() => jumpToSculpture(s)}
                  className="py-3 px-0 cursor-pointer bg-transparent border-0"
                >
                  <span
                    className={`block h-[2px] w-5 sm:w-7 md:w-9 transition-colors ${
                      i === activeIndex ? 'bg-white' : 'bg-white/22 hover:bg-white/50'
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="font-mono-tabular whitespace-nowrap">
              {config.particleCount.toLocaleString('en-US')} particles
            </span>
          </footer>
        </>
      )}

      {/* 4. CREATION STUDIO */}
      {mode === 'studio' && (
        <>
          <div className="hidden md:block fixed z-10 bottom-7 left-[5%] pointer-events-none space-y-1">
            <div className="text-xs font-mono-tabular text-[#9ca3be]">
              {activeSculpture.index} / 08 · {activeEnvironment.name}
            </div>
            <div className="font-display text-3xl font-medium text-white tracking-tight">
              {activeSculpture.name}
            </div>
            <p className="text-xs text-[#8f96b3]">Drag to rotate · Scroll to zoom</p>
          </div>
          <button
            type="button"
            onClick={() => setResetSignal((n) => n + 1)}
            aria-label="Reset camera view"
            className="hidden md:inline-flex fixed z-10 top-[90px] left-[5%] items-center gap-2 px-3.5 py-2 rounded-full border border-white/15 bg-[#080b14]/80 text-xs text-[#cfd4e6] hover:text-white hover:border-white/40 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Center view
          </button>
          <StudioPanel
            config={config}
            savedPresets={savedPresets}
            onChangeConfig={updateConfig}
            onApplyFullConfig={(next) => setConfig(next)}
            onReset={handleReset}
            onRandomize={handleRandomize}
            onSavePreset={handleSavePreset}
            onRenamePreset={handleRenamePreset}
            onDeletePreset={handleDeletePreset}
            onClose={() => setMode('gallery')}
          />
        </>
      )}

      {/* 5. FEATURED EXHIBITION */}
      {mode === 'exhibition' && (
        <ExhibitionView
          onSelectGallery={(s) => jumpToSculpture(s, 'gallery')}
          onSelectStudio={(s) => jumpToSculpture(s, 'studio')}
          onApplyEnvironment={(envId) => handleApplyEnvironment(envId, true)}
          onClose={() => setMode('gallery')}
        />
      )}

      {/* 6. ENVIRONMENTS COLLECTION */}
      {mode === 'environments' && (
        <EnvironmentsView
          activeEnvironment={config.environment}
          onSelectEnvironment={(envId) => handleApplyEnvironment(envId, false)}
          onClose={() => setMode('gallery')}
        />
      )}

      {/* 7. FULLSCREEN EXPERIENCE MODE */}
      {mode === 'experience' && (
        <section
          aria-label="Fullscreen Experience Mode"
          className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-6 md:p-10"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-mono-tabular text-[#b8bed6]">
                {activeSculpture.index} / 08 · {activeEnvironment.name}
              </div>
              <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-white">
                {activeSculpture.name}
              </h1>
            </div>
            <button
              type="button"
              onClick={handleExitExperience}
              aria-label="Exit Experience"
              className="pointer-events-auto px-4 py-2.5 rounded-full border border-white/25 bg-[#080b14]/82 text-xs font-medium text-white inline-flex items-center gap-2 hover:border-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              {isNativeFullscreen ? 'Exit Fullscreen' : 'Exit Experience'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="pointer-events-auto flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => stepSculpture(-1)}
                aria-label="Previous sculpture"
                className="w-10 h-10 rounded-full border border-white/22 bg-[#080b14]/80 text-white inline-flex items-center justify-center hover:border-white cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => stepSculpture(1)}
                aria-label="Next sculpture"
                className="w-10 h-10 rounded-full bg-white text-[#080a10] inline-flex items-center justify-center hover:bg-[#e5e8ff] cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Play rotation' : 'Pause rotation'}
                className="h-10 px-4 rounded-full border border-white/22 bg-[#080b14]/80 text-xs text-white inline-flex items-center gap-2 hover:border-white cursor-pointer"
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{paused ? 'Play' : 'Pause'}</span>
              </button>
            </div>
            <p className="text-xs text-[#a5abc4]">
              Drag to orbit · Scroll to zoom · Esc to exit
            </p>
          </div>
        </section>
      )}
    </main>
  );
}
