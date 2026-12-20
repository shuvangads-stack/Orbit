import { X } from 'lucide-react';
import { FORMA_ENVIRONMENTS, type EnvironmentId } from '../data/formaData';

interface EnvironmentsViewProps {
  activeEnvironment: EnvironmentId;
  onSelectEnvironment: (envId: EnvironmentId) => void;
  onClose: () => void;
}

export function EnvironmentsView({
  activeEnvironment,
  onSelectEnvironment,
  onClose,
}: EnvironmentsViewProps) {
  const current = FORMA_ENVIRONMENTS.find((e) => e.id === activeEnvironment) ?? FORMA_ENVIRONMENTS[0];

  return (
    <section
      aria-label="Environment Collection"
      className="fixed inset-x-0 bottom-0 z-20 px-5 md:px-10 pb-6 md:pb-8 pointer-events-none"
    >
      <div className="max-w-[1220px] mx-auto pointer-events-auto bg-[#070a13]/92 border border-white/12 rounded-2xl p-5 md:p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#9ca3be]">Environment collection · Live atmosphere</p>
            <h2 className="font-display text-2xl md:text-3xl font-medium text-white tracking-tight">
              {current.name} — <span className="text-[#c8cde0] font-normal">{current.mood}</span>
            </h2>
            <p className="text-xs md:text-sm text-[#9ca3be] max-w-2xl">{current.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Return to Gallery"
            className="w-9 h-9 rounded-full border border-white/16 inline-flex items-center justify-center text-[#dce0f0] hover:text-white hover:border-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {FORMA_ENVIRONMENTS.map((env) => {
            const active = env.id === activeEnvironment;
            return (
              <button
                key={env.id}
                type="button"
                onClick={() => onSelectEnvironment(env.id)}
                aria-pressed={active}
                className={`group rounded-xl p-3 border text-left transition-colors cursor-pointer space-y-3 ${
                  active
                    ? 'border-white bg-white/[0.10]'
                    : 'border-white/12 bg-white/[0.025] hover:border-white/35'
                }`}
              >
                <div
                  className="h-12 w-full rounded-lg border border-white/12"
                  style={{
                    background: `radial-gradient(circle at 35% 40%, ${env.haloPrimary}, ${env.haloSecondary}40 48%, ${env.bgOuter})`,
                  }}
                  aria-hidden="true"
                />
                <div>
                  <div className="text-xs font-semibold text-white">{env.name}</div>
                  <div className="text-[11px] text-[#8f96b3] truncate">{env.mood.split(' and ')[0]}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
