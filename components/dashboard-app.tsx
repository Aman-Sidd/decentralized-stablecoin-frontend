"use client";

import { useEffect, useMemo, useState } from "react";
import { MetricCard } from "@/components/metric-card";
import { StatusPanel } from "@/components/status-panel";
import { WalletButton } from "@/components/wallet-button";
import { useDscDashboard } from "@/hooks/use-dsc-dashboard";
import { useWallet } from "@/hooks/use-wallet";
import {
  formatCompactUsd,
  formatHealthFactor,
  formatToken,
  formatUsd,
  isAddressLike,
  shortenAddress,
} from "@/lib/web3/format";
import type {
  BurnRedeemPreview,
  DepositMintPreview,
  DepositPreview,
  BurnPreview,
  RedeemPreview,
  LiquidationPreview,
  MetricCardData,
  MintPreview,
  TabId,
  TokenConfig,
} from "@/types/web3";

const tabLabels: Record<TabId, string> = {
  deposit: "Deposit",
  mint: "Mint",
  burn: "Burn",
  redeem: "Redeem",
  liquidate: "Liquidate",
};

export function DashboardApp() {
  const wallet = useWallet();
  const dashboard = useDscDashboard(wallet);
  const [activeTab, setActiveTab] = useState<TabId>("deposit");
  const [selectedSymbol, setSelectedSymbol] = useState<"WETH" | "WBTC">("WETH");
  const [depositAmount, setDepositAmount] = useState("");
  const [mintAmount, setMintAmount] = useState("");
  const [faucetAmount, setFaucetAmount] = useState("");
  const [burnCollateral, setBurnCollateral] = useState("");
  const [burnDsc, setBurnDsc] = useState("");
  const [liquidationDebt, setLiquidationDebt] = useState("");
  const [depositPreview, setDepositPreview] = useState<DepositPreview | null>(null);
  const [mintPreview, setMintPreview] = useState<MintPreview | null>(null);
  const [burnPreview, setBurnPreview] = useState<BurnPreview | null>(null);
  const [redeemPreview, setRedeemPreview] = useState<RedeemPreview | null>(null);
  const [liquidationPreview, setLiquidationPreview] = useState<LiquidationPreview | null>(null);

  const selectedToken =
    dashboard.chain?.collateralTokens.find((token) => token.symbol === selectedSymbol) ?? null;

  const selectedPosition =
    dashboard.snapshot?.positions.find(({ token }) => token.symbol === selectedSymbol) ?? null;

  useEffect(() => {
    let isMounted = true;

    const loadPreview = async () => {
      if (!selectedToken || activeTab !== "deposit") {
        if (isMounted) setDepositPreview(null);
        return;
      }
      const preview = await dashboard.getDepositPreview(selectedToken, depositAmount);
      if (isMounted) setDepositPreview(preview);
    };

    void loadPreview();

    return () => {
      isMounted = false;
    };
  }, [activeTab, depositAmount, selectedToken, dashboard.getDepositPreview]);

  useEffect(() => {
    let isMounted = true;

    const loadPreview = async () => {
      if (activeTab !== "mint") {
        if (isMounted) setMintPreview(null);
        return;
      }
      const preview = await dashboard.getMintPreview(mintAmount);
      if (isMounted) setMintPreview(preview);
    };

    void loadPreview();

    return () => {
      isMounted = false;
    };
  }, [activeTab, mintAmount, dashboard.getMintPreview]);

  useEffect(() => {
    let isMounted = true;

    const loadPreview = async () => {
      if (activeTab !== "burn") {
        if (isMounted) setBurnPreview(null);
        return;
      }
      const preview = await dashboard.getBurnPreview(burnDsc);
      if (isMounted) setBurnPreview(preview);
    };

    void loadPreview();

    return () => {
      isMounted = false;
    };
  }, [activeTab, burnDsc, dashboard.getBurnPreview]);

  useEffect(() => {
    let isMounted = true;

    const loadPreview = async () => {
      if (!selectedToken || activeTab !== "redeem") {
        if (isMounted) setRedeemPreview(null);
        return;
      }
      const preview = await dashboard.getRedeemPreview(selectedToken, burnCollateral);
      if (isMounted) setRedeemPreview(preview);
    };

    void loadPreview();

    return () => {
      isMounted = false;
    };
  }, [activeTab, burnCollateral, selectedToken, dashboard.getRedeemPreview]);

  useEffect(() => {
    let isMounted = true;

    const loadPreview = async () => {
      if (!selectedToken || activeTab !== "liquidate") {
        if (isMounted) setLiquidationPreview(null);
        return;
      }
      const preview = await dashboard.getLiquidationPreview(selectedToken, liquidationDebt, dashboard.targetAddressInput);
      if (isMounted) setLiquidationPreview(preview);
    };

    void loadPreview();

    return () => {
      isMounted = false;
    };
  }, [activeTab, liquidationDebt, selectedToken, dashboard.getLiquidationPreview, dashboard.targetAddressInput]);

  const metrics = useMemo<MetricCardData[]>(() => {
    if (!dashboard.snapshot) {
      return [
        {
          label: "Collateral value",
          value: "$0.00",
          hint: "Connect a wallet to load your protocol position.",
        },
        {
          label: "Minted DSC",
          value: "0 DSC",
          hint: "Outstanding debt minted from the engine.",
        },
        {
          label: "Health factor",
          value: "0.00",
          hint: "Stay above 1.00 to avoid liquidation risk.",
          tone: "danger" as const,
        },
        {
          label: "Wallet DSC",
          value: "0 DSC",
          hint: "Liquid wallets can burn debt or act as a liquidator.",
        },
      ];
    }

    const healthFactor = dashboard.snapshot.healthFactor;
    const healthTone =
      healthFactor >= 2n * 10n ** 18n ? "success" : healthFactor >= 10n ** 18n ? "warning" : "danger";

    return [
      {
        label: "Collateral value",
        value: formatCompactUsd(dashboard.snapshot.collateralValueUsd),
        hint: "USD value of collateral currently held by the engine for your account.",
      },
      {
        label: "Minted DSC",
        value: `${formatToken(dashboard.snapshot.totalDscMinted)} DSC`,
        hint: "Debt minted against your deposited collateral.",
      },
      {
        label: "Health factor",
        value: formatHealthFactor(healthFactor),
        hint: "A healthy account stays above the minimum threshold of 1.00.",
        tone: healthTone,
      },
      {
        label: "Wallet DSC",
        value: `${formatToken(dashboard.snapshot.walletDscBalance)} DSC`,
        hint: "Available DSC in your wallet for burning debt or liquidating others.",
      },
    ];
  }, [dashboard.snapshot]);

  const networkLabel = dashboard.chain?.chainName ?? (wallet.chainId ? `Chain ${wallet.chainId}` : "No network");
  const shouldShowMissingConfig = wallet.isConnected && !dashboard.isWrongNetwork && !dashboard.hasConfig;

  const connectCta = !wallet.hasWallet
    ? {
      label: "Install wallet",
      sublabel: "MetaMask or another injected wallet is required.",
      onClick: () => {
        window.open("https://metamask.io/download/", "_blank", "noopener,noreferrer");
      },
    }
    : !wallet.isConnected
      ? {
        label: wallet.isConnecting ? "Connecting..." : "Connect wallet",
        sublabel: "Link your wallet to read balances and execute protocol actions.",
        onClick: wallet.connect,
      }
      : dashboard.isWrongNetwork
        ? {
          label: "Switch network",
          sublabel: "Move to the configured localhost chain for this dashboard.",
          onClick: wallet.switchToDefaultChain,
        }
        : {
          label: shortenAddress(wallet.account),
          sublabel: `${networkLabel} · Wallet connected`,
          onClick: wallet.refreshWallet,
        };

  const tokenSelector = (current: TokenConfig | null) => (
    <div className="flex flex-wrap gap-2">
      {dashboard.chain?.collateralTokens.map((token) => {
        const selected = current?.symbol === token.symbol;
        return (
          <button
            key={token.address}
            type="button"
            onClick={() => setSelectedSymbol(token.symbol)}
            className={`rounded-full border px-4 py-2 text-sm transition ${selected
              ? "border-line-strong bg-accent-soft text-accent-strong"
              : "border-line bg-background-soft text-muted-strong hover:border-line-strong"
              }`}
          >
            {token.symbol}
          </button>
        );
      })}
    </div>
  );

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
      <section className="glass-panel overflow-hidden rounded-[2rem] border border-line">
        <div className="relative px-6 py-8 sm:px-8 sm:py-10 lg:px-10">
          <div className="absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(circle_at_center,rgba(244,184,96,0.17),transparent_62%)] lg:block" />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="section-title">Decentralized stablecoin</p>
              <h1 className="mt-4 max-w-3xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                Manage DSC — health-first controls
              </h1>
              {/* Contextual guidance replaces promotional copy: shows step-by-step next actions */}
              <div className="mt-4 flex flex-col gap-2">
                {!wallet.isConnected ? (
                  <div className="rounded-md border border-line bg-background-soft p-3 text-sm text-muted">
                    Connect a wallet to view balances and perform actions. Use the "Connect wallet" button.
                  </div>
                ) : dashboard.isWrongNetwork ? (
                  <div className="rounded-md border border-warning/30 bg-[rgba(255,215,107,0.06)] p-3 text-sm text-warning">
                    You're connected to the wrong network. Switch to the configured local chain to interact.
                  </div>
                ) : !dashboard.snapshot ? (
                  <div className="rounded-md border border-line bg-background-soft p-3 text-sm text-muted">
                    Loading account snapshot...
                  </div>
                ) : (() => {
                  const hf = dashboard.snapshot.healthFactor;
                  const min = dashboard.snapshot.minHealthFactor ?? 1n;
                  if (hf < min) {
                    return (
                      <div className="rounded-md border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
                        Your account is undercollateralized (health factor {formatHealthFactor(hf)}). Deposit or burn DSC immediately to avoid liquidation.
                      </div>
                    );
                  }
                  if (hf < 2n * min) {
                    return (
                      <div className="rounded-md border border-warning/30 bg-[rgba(255,215,107,0.06)] p-3 text-sm text-warning">
                        Health factor {formatHealthFactor(hf)} — consider depositing more collateral or reducing minted DSC to improve safety.
                      </div>
                    );
                  }
                  return (
                    <div className="rounded-md border border-success/30 bg-[rgba(16,185,129,0.04)] p-3 text-sm text-success">
                      Account healthy (health factor {formatHealthFactor(hf)}). You can safely mint or manage positions.
                    </div>
                  );
                })()}
              </div>
            </div>
            <div className="flex flex-col gap-3 lg:min-w-[19rem]">
              <WalletButton
                label={connectCta.label}
                sublabel={connectCta.sublabel}
                onClick={connectCta.onClick}
                disabled={wallet.isConnecting}
              />
              <div className="rounded-[1.4rem] border border-line bg-background-soft p-4">
                <p className="section-title">Runtime</p>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-muted">Network</span>
                  <span className="font-medium text-muted-strong">{networkLabel}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-muted">Config</span>
                  <span
                    className={
                      dashboard.hasConfig || (!wallet.isConnected && dashboard.hasAnyConfig)
                        ? "text-success"
                        : "text-danger"
                    }
                  >
                    {dashboard.hasConfig || (!wallet.isConnected && dashboard.hasAnyConfig)
                      ? "Loaded"
                      : "Missing"}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-muted">Snapshot</span>
                  <span className={dashboard.isSnapshotLoading ? "text-warning" : "text-muted-strong"}>
                    {dashboard.isSnapshotLoading ? "Refreshing" : "Ready"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {shouldShowMissingConfig ? (
        <section className="rounded-[1.5rem] border border-danger/30 bg-danger-soft p-5 text-danger">
          <h2 className="text-lg font-semibold">Missing contract configuration</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6">
            The current chain does not have a matching DSCEngine, DSC, WETH, and WBTC configuration.
            Add the deployed addresses to
            {" "}
            <code className="font-mono">frontend-stablecoin/.env.local</code>
            {" "}
            using the keys in
            {" "}
            <code className="font-mono">.env.example</code>.
          </p>
        </section>
      ) : null}

      {dashboard.isWrongNetwork ? (
        <section className="rounded-[1.5rem] border border-warning/30 bg-[rgba(255,215,107,0.12)] p-5 text-warning">
          <h2 className="text-lg font-semibold">Wrong network detected</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6">
            This build is currently configured for your local Anvil deployment. Switch to the supported chain
            to unlock reads and writes.
          </p>
        </section>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="glass-panel rounded-[1.8rem] p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="section-title">Collateral positions</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight">Portfolio inventory</h2>
            </div>
            {tokenSelector(selectedToken)}
          </div>

          <div className="mt-6 overflow-hidden rounded-[1.4rem] border border-line">
            <div className="hidden grid-cols-[1.2fr_1fr_1fr_1fr_0.9fr] gap-3 bg-background-soft px-5 py-3 text-xs uppercase tracking-[0.18em] text-muted md:grid">
              <span>Token</span>
              <span>Deposited</span>
              <span>Deposit value</span>
              <span>Wallet balance</span>
              <span>Allowance</span>
            </div>
            <div className="divide-y divide-line">
              {dashboard.snapshot?.positions.map((position) => {
                const isSelected = position.token.symbol === selectedSymbol;
                return (
                  <button
                    key={position.token.address}
                    type="button"
                    onClick={() => setSelectedSymbol(position.token.symbol)}
                    className={`grid w-full gap-3 px-5 py-4 text-left transition md:grid-cols-[1.2fr_1fr_1fr_1fr_0.9fr] ${isSelected ? "bg-[rgba(244,184,96,0.08)]" : "hover:bg-white/3"
                      }`}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: position.token.accent }}
                      />
                      <span>
                        <span className="block text-sm font-semibold text-foreground">
                          {position.token.symbol}
                        </span>
                        <span className="block text-xs text-muted">{position.token.label}</span>
                      </span>
                    </span>
                    <span className="text-sm text-muted-strong">
                      {formatToken(position.deposited)} {position.token.symbol}
                    </span>
                    <span className="text-sm text-muted-strong">{formatUsd(position.depositedUsd)}</span>
                    <span className="text-sm text-muted-strong">
                      {formatToken(position.walletBalance)} {position.token.symbol}
                    </span>
                    <span className="text-sm text-muted-strong">
                      {position.allowance > 0n ? "Approved" : "Not approved"}
                    </span>
                  </button>
                );
              }) ?? (
                  <div className="px-5 py-8 text-sm text-muted">
                    Connect a configured wallet to inspect collateral balances and allowances.
                  </div>
                )}
            </div>
          </div>

          {dashboard.isLocalDevChain && selectedToken ? (
            <div className="mt-6 rounded-[1.4rem] border border-line-strong bg-accent-soft/60 p-4">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl">
                  <p className="section-title">Local dev faucet</p>
                  <h3 className="mt-2 text-lg font-semibold text-foreground">
                    Mint mock {selectedToken.symbol} for Anvil testing
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    Your local collateral token is an ERC20 mock, not real wrapped ETH. This faucet mints
                    mock collateral directly to the connected wallet so you can test deposit and mint flows.
                  </p>
                </div>
                <div className="flex w-full flex-col gap-3 lg:max-w-md">
                  <Field
                    label={`Mock ${selectedToken.symbol} amount`}
                    value={faucetAmount}
                    onChange={setFaucetAmount}
                    placeholder="100.0"
                  />
                  <ActionButton
                    label={`Mint mock ${selectedToken.symbol}`}
                    disabled={!wallet.isConnected || dashboard.isBusy || !faucetAmount}
                    onClick={() => dashboard.mintMockCollateralAction(selectedToken, faucetAmount)}
                    primary
                  />
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="glass-panel rounded-[1.8rem] p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="section-title">Action panel</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight">Manage the engine</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(tabLabels) as TabId[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-full border px-4 py-2 text-sm transition ${activeTab === tab
                    ? "border-line-strong bg-accent-soft text-accent-strong"
                    : "border-line bg-background-soft text-muted-strong hover:border-line-strong"
                    }`}
                >
                  {tabLabels[tab]}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-5">
            {activeTab === "deposit" && selectedToken ? (
              <>
                {tokenSelector(selectedToken)}
                <Field
                  label={`${selectedToken.symbol} collateral amount`}
                  value={depositAmount}
                  onChange={setDepositAmount}
                  placeholder="10.0"
                />
                <PreviewCard
                  lines={[
                    ["Wallet balance", `${formatToken(selectedPosition?.walletBalance ?? 0n)} ${selectedToken.symbol}`],
                    ["Approval", depositPreview?.approvalRequired ? "Required" : "Ready"],
                    ["Collateral value", formatUsd(depositPreview?.collateralUsd ?? 0n)],
                    ["Current deposited", `${formatToken(selectedPosition?.deposited ?? 0n)} ${selectedToken.symbol}`],
                  ]}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <ActionButton
                    label={`Approve ${selectedToken.symbol}`}
                    disabled={!wallet.isConnected || dashboard.isBusy || !depositAmount}
                    onClick={() => dashboard.approveCollateralAction(selectedToken, depositAmount)}
                  />
                  <ActionButton
                    label={`Deposit ${selectedToken.symbol}`}
                    disabled={!wallet.isConnected || dashboard.isBusy || !depositAmount}
                    onClick={() => dashboard.depositCollateralAction(selectedToken, depositAmount)}
                    primary
                  />
                </div>
              </>
            ) : null}

            {activeTab === "mint" && selectedToken ? (
              <>
                {tokenSelector(selectedToken)}
                <Field
                  label="DSC to mint"
                  value={mintAmount}
                  onChange={setMintAmount}
                  placeholder="100.0"
                />
                <PreviewCard
                  lines={[
                    ["Current collateral", formatUsd(dashboard.snapshot?.collateralValueUsd ?? 0n)],
                    ["Current debt", `${formatToken(dashboard.snapshot?.totalDscMinted ?? 0n)} DSC`],
                    ["Max mintable", `${formatToken(mintPreview?.mintableAmount ?? 0n)} DSC`],
                    ["Projected health", formatHealthFactor(mintPreview?.projectedHealthFactor ?? 0n)],
                  ]}
                />
                <ActionButton
                  label="Mint DSC"
                  disabled={!wallet.isConnected || dashboard.isBusy || !mintAmount}
                  onClick={() => dashboard.mintDscAction(mintAmount)}
                  primary
                />
              </>
            ) : null}

            {activeTab === "burn" && selectedToken ? (
              <>
                {tokenSelector(selectedToken)}
                <Field
                  label="DSC to burn"
                  value={burnDsc}
                  onChange={setBurnDsc}
                  placeholder="100.0"
                />
                <PreviewCard
                  lines={[
                    ["Wallet DSC", `${formatToken(dashboard.snapshot?.walletDscBalance ?? 0n)} DSC`],
                    ["DSC approval", burnPreview ? (burnPreview.approvalRequired ? "Required" : "Ready") : "-"],
                    ["Projected health", burnPreview ? formatHealthFactor(burnPreview.projectedHealthFactor) : "-"],
                  ]}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <ActionButton
                    label="Approve DSC"
                    disabled={!wallet.isConnected || dashboard.isBusy || !burnDsc}
                    onClick={() => dashboard.approveDscAction(burnDsc)}
                  />
                  <ActionButton
                    label="Burn DSC"
                    disabled={!wallet.isConnected || dashboard.isBusy || !burnDsc}
                    onClick={() => dashboard.burnDscAction(burnDsc)}
                    primary
                  />
                </div>
              </>
            ) : null}

            {activeTab === "redeem" && selectedToken ? (
              <>
                {tokenSelector(selectedToken)}
                <Field
                  label={`${selectedToken.symbol} collateral to redeem`}
                  value={burnCollateral}
                  onChange={setBurnCollateral}
                  placeholder="10.0"
                />
                <PreviewCard
                  lines={[
                    ["Current collateral", formatUsd(dashboard.snapshot?.collateralValueUsd ?? 0n)],
                    ["Redemption value", redeemPreview ? formatUsd(redeemPreview.redeemUsd) : "-"],
                    ["Projected health", redeemPreview ? formatHealthFactor(redeemPreview.projectedHealthFactor) : "-"],
                  ]}
                />
                <ActionButton
                  label={`Redeem ${selectedToken.symbol}`}
                  disabled={!wallet.isConnected || dashboard.isBusy || !burnCollateral}
                  onClick={() => dashboard.redeemCollateralAction(selectedToken, burnCollateral)}
                  primary
                />
              </>
            ) : null}

            {activeTab === "liquidate" && selectedToken ? (
              <>
                {tokenSelector(selectedToken)}
                <Field
                  label="Target wallet address"
                  value={dashboard.targetAddressInput}
                  onChange={dashboard.setTargetAddressInput}
                  placeholder="0x..."
                />
                <Field
                  label="Debt to cover (DSC)"
                  value={liquidationDebt}
                  onChange={setLiquidationDebt}
                  placeholder="25.0"
                />
                <PreviewCard
                  lines={[
                    [
                      "Target state",
                      isAddressLike(dashboard.targetAddressInput)
                        ? `${formatHealthFactor(dashboard.targetSnapshot?.healthFactor ?? 0n)} health factor`
                        : "Enter a valid address",
                    ],
                    ["Liquidatable", liquidationPreview?.liquidatable ? "Yes" : "No"],
                    [
                      "Collateral payout",
                      `${formatToken(liquidationPreview?.collateralToReceive ?? 0n)} ${selectedToken.symbol}`,
                    ],
                    [
                      "Bonus portion",
                      `${formatToken(liquidationPreview?.bonusCollateral ?? 0n)} ${selectedToken.symbol}`,
                    ],
                  ]}
                />
                <ActionButton
                  label="Execute liquidation"
                  disabled={
                    !wallet.isConnected ||
                    dashboard.isBusy ||
                    !liquidationDebt ||
                    !isAddressLike(dashboard.targetAddressInput)
                  }
                  onClick={() =>
                    dashboard.liquidateAction(selectedToken, liquidationDebt, dashboard.targetAddressInput)
                  }
                  primary
                />
              </>
            ) : null}
          </div>
        </div>
      </section>

      <StatusPanel transaction={dashboard.transaction} />
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-muted-strong">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-[1.1rem] border border-line bg-background-soft px-4 py-3 text-foreground outline-none transition focus:border-line-strong"
      />
    </label>
  );
}

function ActionButton({
  label,
  onClick,
  disabled,
  primary = false,
}: {
  label: string;
  onClick: () => void | Promise<void>;
  disabled: boolean;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => void onClick()}
      className={`rounded-[1.1rem] px-4 py-3 text-sm font-medium transition ${primary
        ? "accent-ring bg-accent text-black hover:bg-accent-strong"
        : "border border-line bg-background-soft text-muted-strong hover:border-line-strong hover:text-foreground"
        } disabled:cursor-not-allowed disabled:opacity-50`}
    >
      {label}
    </button>
  );
}

function PreviewCard({ lines }: { lines: Array<[string, string]> }) {
  return (
    <div className="rounded-[1.4rem] border border-line bg-background-soft p-4">
      <p className="section-title">Action preview</p>
      <div className="mt-4 grid gap-3">
        {lines.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-4 text-sm">
            <span className="text-muted">{label}</span>
            <span className="text-right text-muted-strong">{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
