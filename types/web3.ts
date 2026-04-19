import type { BrowserProvider, JsonRpcSigner } from "ethers";

export type TabId = "deposit" | "mint" | "burn" | "redeem" | "liquidate";

export type TransactionStage = "idle" | "pending" | "success" | "error";

export type TokenKey = "WETH" | "WBTC";

export type TokenConfig = {
  symbol: TokenKey;
  label: string;
  address: string;
  decimals: number;
  accent: string;
};

export type ChainConfig = {
  chainId: number;
  chainName: string;
  rpcUrl?: string;
  dsceAddress: string;
  dscAddress: string;
  collateralTokens: TokenConfig[];
};

export type WalletState = {
  provider: BrowserProvider | null;
  signer: JsonRpcSigner | null;
  account: string | null;
  chainId: number | null;
  isConnected: boolean;
  hasWallet: boolean;
  isConnecting: boolean;
};

export type MetricCardData = {
  label: string;
  value: string;
  hint: string;
  tone?: "default" | "success" | "warning" | "danger";
};

export type TransactionState = {
  stage: TransactionStage;
  title: string;
  detail: string;
  hash?: string;
};

export type TokenSnapshot = {
  token: TokenConfig;
  deposited: bigint;
  depositedUsd: bigint;
  walletBalance: bigint;
  allowance: bigint;
};

export type ProtocolSnapshot = {
  totalDscMinted: bigint;
  collateralValueUsd: bigint;
  healthFactor: bigint;
  walletDscBalance: bigint;
  dscAllowance: bigint;
  liquidationBonus: bigint;
  liquidationPrecision: bigint;
  minHealthFactor: bigint;
  positions: TokenSnapshot[];
};

export type TargetHealthSnapshot = {
  address: string;
  totalDscMinted: bigint;
  collateralValueUsd: bigint;
  healthFactor: bigint;
};

export type DepositPreview = {
  collateralUsd: bigint;
  approvalRequired: boolean;
};

export type MintPreview = {
  projectedHealthFactor: bigint;
  mintableAmount: bigint;
};

export type DepositMintPreview = {
  collateralUsd: bigint;
  projectedHealthFactor: bigint;
  approvalRequired: boolean;
};

export type BurnRedeemPreview = {
  redeemUsd: bigint;
  projectedHealthFactor: bigint;
  approvalRequired: boolean;
};

export type BurnPreview = {
  projectedHealthFactor: bigint;
  approvalRequired: boolean;
};

export type RedeemPreview = {
  redeemUsd: bigint;
  projectedHealthFactor: bigint;
};

export type LiquidationPreview = {
  targetHealthFactor: bigint;
  liquidatable: boolean;
  collateralToReceive: bigint;
  bonusCollateral: bigint;
  debtToCover: bigint;
};
