type WalletButtonProps = {
  label: string;
  sublabel: string;
  onClick: () => void | Promise<void>;
  disabled?: boolean;
};

export function WalletButton({ label, sublabel, onClick, disabled }: WalletButtonProps) {
  return (
    <button
      type="button"
      onClick={() => void onClick()}
      disabled={disabled}
      className="accent-ring rounded-full border border-line-strong bg-accent-soft px-5 py-3 text-left transition hover:-translate-y-0.5 hover:bg-[rgba(244,184,96,0.22)] disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span className="block text-sm font-medium uppercase tracking-[0.22em] text-accent-strong">
        {label}
      </span>
      <span className="mt-1 block text-sm text-muted-strong">{sublabel}</span>
    </button>
  );
}
