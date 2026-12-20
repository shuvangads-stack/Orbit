interface FormaBrandProps {
  compact?: boolean;
  onClick?: () => void;
}

export function FormaBrand({ compact = false, onClick }: FormaBrandProps) {
  const inner = (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0">
      <span className="inline-flex items-end gap-[3px] -skew-x-[23deg]" aria-hidden="true">
        <span className={`block bg-[#ebedff] ${compact ? 'w-[5px] h-[16px]' : 'w-[6px] h-[20px]'}`} />
        <span className={`block bg-[#ebedff] ${compact ? 'w-[5px] h-[16px]' : 'w-[6px] h-[20px]'}`} />
        <span className={`block bg-[#ebedff] ${compact ? 'w-[5px] h-[9px]' : 'w-[6px] h-[11px]'}`} />
      </span>
      <span
        className={`font-display font-extrabold tracking-[0.22em] text-[#f5f6ff] ${
          compact ? 'text-[15px]' : 'text-[19px]'
        }`}
      >
        FORMA
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center bg-transparent border-0 p-0 cursor-pointer hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
        aria-label="FORMA Home"
      >
        {inner}
      </button>
    );
  }

  return inner;
}
