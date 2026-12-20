import { ArrowUpRight, SlidersHorizontal, X } from 'lucide-react';
import {
  FORMA_ENVIRONMENTS,
  FORMA_SCULPTURES,
  type EnvironmentId,
  type SculptureSpec,
} from '../data/formaData';
import { ArtworkPreview } from './ArtworkPreview';

interface ExhibitionViewProps {
  onSelectGallery: (sculpture: SculptureSpec) => void;
  onSelectStudio: (sculpture: SculptureSpec) => void;
  onApplyEnvironment: (envId: EnvironmentId) => void;
  onClose: () => void;
}

export function ExhibitionView({
  onSelectGallery,
  onSelectStudio,
  onApplyEnvironment,
  onClose,
}: ExhibitionViewProps) {
  const leadWork = FORMA_SCULPTURES.find((s) => s.id === 'nebula') ?? FORMA_SCULPTURES[0];
  const restWorks = FORMA_SCULPTURES.filter((s) => s.id !== leadWork.id);

  return (
    <section
      aria-label="Featured Exhibition"
      className="fixed inset-0 z-20 pt-[72px] overflow-y-auto forma-scroll bg-[#05070e]/92"
    >
      <div className="max-w-[1280px] mx-auto px-6 md:px-12 py-10 md:py-16 space-y-16 md:space-y-24">
        {/* Header */}
        <div className="flex items-start justify-between gap-6 pb-8 border-b border-white/12">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs text-[#9ca3be]">
              Featured exhibition · 2026 Collection · Eight mathematical studies
            </p>
            <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-white text-balance">
              Form sculpted from light and equation
            </h1>
            <p className="text-sm md:text-base text-[#a5abc4] leading-relaxed">
              Each piece in the permanent archive translates pure mathematics into living particle
              architecture. Inspect any work in the interactive gallery or remix its parameters in
              the studio.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Return to Gallery"
            className="w-10 h-10 rounded-full border border-white/18 inline-flex items-center justify-center text-[#dce0f0] hover:text-white hover:border-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Lead Spotlight */}
        <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pb-16 border-b border-white/10">
          <button
            type="button"
            onClick={() => onSelectGallery(leadWork)}
            className="lg:col-span-7 group relative aspect-[16/10] w-full rounded-2xl overflow-hidden border border-white/12 cursor-pointer text-left p-0 bg-[#070914]"
          >
            <ArtworkPreview
              sculpture={leadWork}
              large
              className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          </button>
          <div className="lg:col-span-5 flex flex-col justify-between gap-8 py-2">
            <div className="space-y-4">
              <div className="text-xs text-[#9ca3be] font-mono-tabular">
                {leadWork.index} · {leadWork.category} · {leadWork.year}
              </div>
              <h2 className="font-display text-4xl md:text-5xl font-medium tracking-tight text-white">
                {leadWork.name}
              </h2>
              <p className="text-sm md:text-base text-[#b4bad1] leading-relaxed">
                {leadWork.essay}
              </p>
              <p className="pt-2 font-mono-tabular text-xs text-[#8f96b3] border-t border-white/10">
                {leadWork.formula}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectGallery(leadWork)}
                className="px-5 py-2.5 rounded-full bg-white text-[#080a10] text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#e5e8ff] transition-colors cursor-pointer whitespace-nowrap"
              >
                View in Gallery
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSelectStudio(leadWork)}
                className="px-5 py-2.5 rounded-full border border-white/20 text-white text-xs font-medium inline-flex items-center gap-2 hover:border-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Open in Studio
              </button>
            </div>
          </div>
        </article>

        {/* Exhibition Archive Grid */}
        <div className="space-y-8">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl md:text-2xl font-medium text-white tracking-tight">
              Permanent Collection
            </h2>
            <span className="text-xs text-[#8f96b3] font-mono-tabular">08 works</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {restWorks.map((work) => (
              <article key={work.id} className="group flex flex-col space-y-4">
                <button
                  type="button"
                  onClick={() => onSelectGallery(work)}
                  className="relative aspect-[3/2] w-full rounded-xl overflow-hidden border border-white/12 bg-[#070914] p-0 cursor-pointer text-left"
                >
                  <ArtworkPreview
                    sculpture={work}
                    className="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </button>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#8f96b3]">
                    <span>{work.category}</span>
                    <span className="font-mono-tabular">{work.index}</span>
                  </div>
                  <h3 className="font-display text-2xl font-medium text-white tracking-tight">
                    {work.name}
                  </h3>
                  <p className="text-sm text-[#a5abc4] leading-relaxed">{work.essay}</p>
                </div>
                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectGallery(work)}
                    className="text-xs font-medium text-white hover:underline underline-offset-4 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    View in Gallery
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectStudio(work)}
                    className="text-xs text-[#9ca3be] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Remix in Studio
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Environment Collection Strip */}
        <div className="space-y-8 pt-12 border-t border-white/12">
          <div className="space-y-2">
            <h2 className="font-display text-xl md:text-2xl font-medium text-white tracking-tight">
              Atmospheric Environments
            </h2>
            <p className="text-sm text-[#a5abc4] max-w-2xl">
              Six volumetric lighting chambers transform background scattering, depth fog, and
              harmonic light shafts across the entire gallery.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FORMA_ENVIRONMENTS.map((env) => (
              <button
                key={env.id}
                type="button"
                onClick={() => onApplyEnvironment(env.id)}
                className="group relative rounded-xl overflow-hidden border border-white/12 text-left p-5 cursor-pointer transition-colors hover:border-white/40 min-h-[148px] flex flex-col justify-between"
                style={{
                  background: `radial-gradient(ellipse at 75% 25%, ${env.haloPrimary}52, ${env.bgInner} 52%, ${env.bgOuter})`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-semibold text-white">{env.name}</span>
                  <ArrowUpRight className="w-4 h-4 text-white/60 group-hover:text-white transition-colors" />
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-medium text-white/90">{env.mood}</div>
                  <p className="text-xs text-white/65 leading-relaxed">{env.description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Minimal Footer */}
        <footer className="pt-8 pb-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-[#8087a2]">
          <span>FORMA — The Living Digital Art Universe</span>
          <span>Eight formations · Six atmospheres · Saved locally in your browser</span>
        </footer>
      </div>
    </section>
  );
}
