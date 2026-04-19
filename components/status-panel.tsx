import { shortenAddress } from "@/lib/web3/format";
import type { TransactionState } from "@/types/web3";

const stageStyles = {
  idle: "border-line bg-background-soft text-muted-strong",
  pending: "border-line-strong bg-accent-soft text-accent-strong",
  success: "border-[rgba(119,227,179,0.32)] bg-[rgba(119,227,179,0.12)] text-success",
  error: "border-[rgba(255,138,138,0.32)] bg-danger-soft text-danger",
} as const;

export function StatusPanel({ transaction }: { transaction: TransactionState }) {
  return (
    <section className={`rounded-[1.5rem] border p-5 ${stageStyles[transaction.stage]}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="section-title">Transaction stream</p>
          <h3 className="mt-2 text-xl font-semibold">{transaction.title}</h3>
        </div>
        <span className="rounded-full border border-current/20 px-3 py-1 text-xs uppercase tracking-[0.2em]">
          {transaction.stage}
        </span>
      </div>
      <p className="mt-3 max-w-3xl text-sm leading-6">{transaction.detail}</p>
      {transaction.hash ? (
        <p className="mt-4 font-mono text-xs tracking-[0.16em] text-muted-strong">
          Tx hash {shortenAddress(transaction.hash, 6)}
        </p>
      ) : null}
    </section>
  );
}
