"use client";

import { MaxUint256 } from "ethers";
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  approveCollateral,
  approveDsc,
  burnAndRedeem,
  burnDsc,
  redeemCollateral,
  depositAndMint,
  depositCollateral,
  liquidate,
  mintDsc,
  mintMockCollateral,
} from "@/lib/web3/actions";
import { getChainConfig, hasAnyConfiguredChain, isSupportedChain } from "@/lib/web3/config";
import { getDSCEngineContract, getDscContract, getTokenContract } from "@/lib/web3/contracts";
import { toReadableError } from "@/lib/web3/errors";
import { isAddressLike, parseTokenInput } from "@/lib/web3/format";
import type {
  BurnRedeemPreview,
  DepositMintPreview,
  DepositPreview,
  BurnPreview,
  RedeemPreview,
  LiquidationPreview,
  MintPreview,
  ProtocolSnapshot,
  TargetHealthSnapshot,
  TokenConfig,
  TransactionState,
  WalletState,
} from "@/types/web3";

const idleTransaction: TransactionState = {
  stage: "idle",
  title: "No active transaction",
  detail: "Approve tokens and execute protocol actions from this panel.",
};

export function useDscDashboard(wallet: WalletState) {
  const [snapshot, setSnapshot] = useState<ProtocolSnapshot | null>(null);
  const [isSnapshotLoading, setIsSnapshotLoading] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [transaction, setTransaction] = useState<TransactionState>(idleTransaction);
  const [targetAddressInput, setTargetAddressInput] = useState("");
  const [targetSnapshot, setTargetSnapshot] = useState<TargetHealthSnapshot | null>(null);
  const deferredTargetAddress = useDeferredValue(targetAddressInput.trim());

  const chain = useMemo(() => getChainConfig(wallet.chainId), [wallet.chainId]);
  const isWrongNetwork = wallet.isConnected && !isSupportedChain(wallet.chainId);
  const hasConfig = Boolean(chain);
  const hasAnyConfig = hasAnyConfiguredChain;
  const isLocalDevChain = chain?.chainId === 31337;

  const readSnapshot = useCallback(async (): Promise<ProtocolSnapshot | null> => {
    if (!wallet.provider || !wallet.account || !chain) {
      return null;
    }

    const engine = getDSCEngineContract(chain, wallet.provider);
    const dsc = getDscContract(chain, wallet.provider);

    const [
      accountInformation,
      healthFactor,
      dscBalance,
      dscAllowance,
      liquidationBonus,
      liquidationPrecision,
      minHealthFactor,
    ] = await Promise.all([
      engine.getAccountInformation(wallet.account),
      engine.getHealthFactor(wallet.account),
      dsc.balanceOf(wallet.account),
      dsc.allowance(wallet.account, chain.dsceAddress),
      engine.getLiquidationBonus(),
      engine.getLiquidationPrecision(),
      engine.getMinHealthFactor(),
    ]);

    const positions = await Promise.all(
      chain.collateralTokens.map(async (token) => {
        const tokenContract = getTokenContract(token, wallet.provider!);
        const [deposited, walletBalance, allowance] = await Promise.all([
          engine.getCollateralBalanceOfUser(wallet.account!, token.address),
          tokenContract.balanceOf(wallet.account!),
          tokenContract.allowance(wallet.account!, chain.dsceAddress),
        ]);
        const depositedUsd = deposited > 0n ? await engine.getUsdValue(token.address, deposited) : 0n;

        return {
          token,
          deposited,
          depositedUsd,
          walletBalance,
          allowance,
        };
      }),
    );

    return {
      totalDscMinted: accountInformation[0],
      collateralValueUsd: accountInformation[1],
      healthFactor,
      walletDscBalance: dscBalance,
      dscAllowance,
      liquidationBonus,
      liquidationPrecision,
      minHealthFactor,
      positions,
    };
  }, [chain, wallet.account, wallet.provider]);

  const refreshSnapshot = useCallback(async () => {
    setIsSnapshotLoading(true);

    try {
      const nextSnapshot = await readSnapshot();
      setSnapshot(nextSnapshot);
    } finally {
      setIsSnapshotLoading(false);
    }
  }, [readSnapshot]);

  useEffect(() => {
    let cancelled = false;

    const syncSnapshot = async () => {
      setIsSnapshotLoading(true);
      try {
        const nextSnapshot = await readSnapshot();
        if (!cancelled) {
          setSnapshot(nextSnapshot);
        }
      } finally {
        if (!cancelled) {
          setIsSnapshotLoading(false);
        }
      }
    };

    void syncSnapshot();

    return () => {
      cancelled = true;
    };
  }, [readSnapshot]);

  useEffect(() => {
    let cancelled = false;

    const loadTarget = async () => {
      if (!wallet.provider || !chain || !isAddressLike(deferredTargetAddress)) {
        if (!cancelled) {
          setTargetSnapshot(null);
        }
        return;
      }

      const engine = getDSCEngineContract(chain, wallet.provider);
      const [accountInformation, healthFactor] = await Promise.all([
        engine.getAccountInformation(deferredTargetAddress),
        engine.getHealthFactor(deferredTargetAddress),
      ]);

      if (!cancelled) {
        setTargetSnapshot({
          address: deferredTargetAddress,
          totalDscMinted: accountInformation[0],
          collateralValueUsd: accountInformation[1],
          healthFactor,
        });
      }
    };

    void loadTarget();

    return () => {
      cancelled = true;
    };
  }, [chain, deferredTargetAddress, wallet.provider]);

  const runTransaction = async (
    title: string,
    detail: string,
    operation: () => Promise<{ hash: string; wait: () => Promise<unknown> }>,
  ) => {
    try {
      setIsBusy(true);
      setTransaction({ stage: "pending", title, detail });
      const tx = await operation();
      setTransaction({
        stage: "pending",
        title,
        detail: "Transaction submitted. Waiting for confirmation...",
        hash: tx.hash,
      });
      await tx.wait();
      setTransaction({
        stage: "success",
        title,
        detail: "Transaction confirmed on-chain.",
        hash: tx.hash,
      });
      await refreshSnapshot();
    } catch (error) {
      setTransaction({
        stage: "error",
        title,
        detail: toReadableError(error),
      });
    } finally {
      setIsBusy(false);
    }
  };

  const approveCollateralAction = async (token: TokenConfig, amountInput: string) => {
    if (!wallet.signer || !chain) return;
    const signer = wallet.signer;
    const amount = parseTokenInput(amountInput, token.decimals);
    await runTransaction(
      `Approve ${token.symbol}`,
      `Granting the DSC engine permission to spend ${token.symbol}.`,
      () => approveCollateral(chain, token, signer, amount),
    );
  };

  const mintMockCollateralAction = async (token: TokenConfig, amountInput: string) => {
    if (!wallet.signer || !wallet.account || !chain) return;
    const signer = wallet.signer;
    const amount = parseTokenInput(amountInput, token.decimals);
    await runTransaction(
      `Mint mock ${token.symbol}`,
      `Minting local mock ${token.symbol} to the connected wallet for development.`,
      () => mintMockCollateral(token, signer, wallet.account!, amount),
    );
  };

  const depositAndMintAction = async (
    token: TokenConfig,
    collateralInput: string,
    dscInput: string,
  ) => {
    if (!wallet.signer || !chain) return;
    const signer = wallet.signer;
    const collateralAmount = parseTokenInput(collateralInput, token.decimals);
    const dscAmount = parseTokenInput(dscInput, 18);
    await runTransaction(
      "Deposit and mint",
      `Depositing ${token.symbol} and minting DSC in one transaction.`,
      () => depositAndMint(chain, signer, token.address, collateralAmount, dscAmount),
    );
  };

  const depositCollateralAction = async (token: TokenConfig, collateralInput: string) => {
    if (!wallet.signer || !chain) return;
    const signer = wallet.signer;
    const collateralAmount = parseTokenInput(collateralInput, token.decimals);
    await runTransaction(
      `Deposit ${token.symbol}`,
      `Depositing ${collateralAmount} ${token.symbol} as collateral.`,
      () => depositCollateral(chain, signer, token.address, collateralAmount),
    );
  };

  const mintDscAction = async (dscInput: string) => {
    if (!wallet.signer || !chain) return;
    const signer = wallet.signer;
    const dscAmount = parseTokenInput(dscInput, 18);
    await runTransaction(
      "Mint DSC",
      `Minting ${dscAmount} DSC against your collateral.`,
      () => mintDsc(chain, signer, dscAmount),
    );
  };

  const approveDscAction = async (amountInput: string) => {
    if (!wallet.signer || !chain) return;
    const signer = wallet.signer;
    const amount = parseTokenInput(amountInput, 18);
    await runTransaction(
      "Approve DSC",
      "Granting the DSC engine permission to burn DSC from your wallet.",
      () => approveDsc(chain, signer, amount || MaxUint256),
    );
  };

  const burnAndRedeemAction = async (
    token: TokenConfig,
    collateralInput: string,
    dscInput: string,
  ) => {
    if (!wallet.signer || !chain) return;
    const signer = wallet.signer;
    const collateralAmount = parseTokenInput(collateralInput, token.decimals);
    const dscAmount = parseTokenInput(dscInput, 18);
    await runTransaction(
      "Burn and redeem",
      `Burning DSC and redeeming ${token.symbol} collateral.`,
      () => burnAndRedeem(chain, signer, token.address, collateralAmount, dscAmount),
    );
  };

  const burnDscAction = async (dscInput: string) => {
    if (!wallet.signer || !chain) return;
    const signer = wallet.signer;
    const dscAmount = parseTokenInput(dscInput, 18);
    await runTransaction(
      "Burn DSC",
      `Burning ${dscAmount} DSC from your wallet.`,
      () => burnDsc(chain, signer, dscAmount),
    );
  };

  const redeemCollateralAction = async (token: TokenConfig, collateralInput: string) => {
    if (!wallet.signer || !chain) return;
    const signer = wallet.signer;
    const collateralAmount = parseTokenInput(collateralInput, token.decimals);
    await runTransaction(
      "Redeem collateral",
      `Redeeming ${collateralAmount} ${token.symbol} from your deposited collateral.`,
      () => redeemCollateral(chain, signer, token.address, collateralAmount),
    );
  };

  const liquidateAction = async (token: TokenConfig, debtInput: string, userAddress: string) => {
    if (!wallet.signer || !chain) return;
    const signer = wallet.signer;
    const debtToCover = parseTokenInput(debtInput, 18);
    await runTransaction(
      "Liquidate position",
      `Covering debt for ${userAddress} to claim ${token.symbol} collateral.`,
      () => liquidate(chain, signer, userAddress, token.address, debtToCover),
    );
  };

  const getDepositPreview = async (
    token: TokenConfig,
    collateralInput: string,
  ): Promise<DepositPreview | null> => {
    if (!snapshot || !wallet.provider || !chain) return null;
    const collateralAmount = parseTokenInput(collateralInput, token.decimals);
    if (collateralAmount <= 0n) return null;

    const engine = getDSCEngineContract(chain, wallet.provider);
    const collateralUsd = await engine.getUsdValue(token.address, collateralAmount);

    const position = snapshot.positions.find(({ token: item }) => item.address === token.address);

    return {
      collateralUsd,
      approvalRequired: (position?.allowance ?? 0n) < collateralAmount,
    };
  };

  const getMintPreview = async (dscInput: string): Promise<MintPreview | null> => {
    if (!snapshot || !wallet.provider || !chain) return null;
    const dscAmount = parseTokenInput(dscInput, 18);
    if (dscAmount <= 0n) return null;

    const engine = getDSCEngineContract(chain, wallet.provider);
    const projectedHealthFactor = await engine.calculateHealthFactor(
      snapshot.totalDscMinted + dscAmount,
      snapshot.collateralValueUsd,
    );

    // Calculate the maximum mintable amount based on current collateral
    const maxMintable = snapshot.collateralValueUsd > 0n
      ? (snapshot.collateralValueUsd * 100n) / (2n * (10n ** 18n)) - snapshot.totalDscMinted
      : 0n;

    return {
      projectedHealthFactor,
      mintableAmount: maxMintable > 0n ? maxMintable : 0n,
    };
  };

  const getDepositMintPreview = async (
    token: TokenConfig,
    collateralInput: string,
    dscInput: string,
  ): Promise<DepositMintPreview | null> => {
    if (!snapshot || !wallet.provider || !chain) return null;
    const collateralAmount = parseTokenInput(collateralInput, token.decimals);
    const dscAmount = parseTokenInput(dscInput, 18);
    const engine = getDSCEngineContract(chain, wallet.provider);
    const collateralUsd = collateralAmount > 0n ? await engine.getUsdValue(token.address, collateralAmount) : 0n;
    const projectedHealthFactor = await engine.calculateHealthFactor(
      snapshot.totalDscMinted + dscAmount,
      snapshot.collateralValueUsd + collateralUsd,
    );

    const position = snapshot.positions.find(({ token: item }) => item.address === token.address);

    return {
      collateralUsd,
      projectedHealthFactor,
      approvalRequired: (position?.allowance ?? 0n) < collateralAmount,
    };
  };

  const getBurnRedeemPreview = async (
    token: TokenConfig,
    collateralInput: string,
    dscInput: string,
  ): Promise<BurnRedeemPreview | null> => {
    if (!snapshot || !wallet.provider || !chain) return null;
    const collateralAmount = parseTokenInput(collateralInput, token.decimals);
    const dscAmount = parseTokenInput(dscInput, 18);
    const engine = getDSCEngineContract(chain, wallet.provider);
    const redeemUsd = collateralAmount > 0n ? await engine.getUsdValue(token.address, collateralAmount) : 0n;
    const remainingMinted = snapshot.totalDscMinted > dscAmount ? snapshot.totalDscMinted - dscAmount : 0n;
    const remainingCollateralUsd =
      snapshot.collateralValueUsd > redeemUsd ? snapshot.collateralValueUsd - redeemUsd : 0n;
    const projectedHealthFactor = await engine.calculateHealthFactor(
      remainingMinted,
      remainingCollateralUsd,
    );

    return {
      redeemUsd,
      projectedHealthFactor,
      approvalRequired: snapshot.dscAllowance < dscAmount,
    };
  };

  const getBurnPreview = async (dscInput: string): Promise<BurnPreview | null> => {
    if (!snapshot || !wallet.provider || !chain) return null;
    const dscAmount = parseTokenInput(dscInput, 18);
    if (dscAmount <= 0n) return null;

    const engine = getDSCEngineContract(chain, wallet.provider);
    const remainingMinted = snapshot.totalDscMinted > dscAmount ? snapshot.totalDscMinted - dscAmount : 0n;
    const projectedHealthFactor = await engine.calculateHealthFactor(
      remainingMinted,
      snapshot.collateralValueUsd,
    );

    return {
      projectedHealthFactor,
      approvalRequired: snapshot.dscAllowance < dscAmount,
    };
  };

  const getRedeemPreview = async (token: TokenConfig, collateralInput: string): Promise<RedeemPreview | null> => {
    if (!snapshot || !wallet.provider || !chain) return null;
    const collateralAmount = parseTokenInput(collateralInput, token.decimals);
    if (collateralAmount <= 0n) return null;

    const engine = getDSCEngineContract(chain, wallet.provider);
    const redeemUsd = await engine.getUsdValue(token.address, collateralAmount);
    const remainingMinted = snapshot.totalDscMinted;
    const remainingCollateralUsd = snapshot.collateralValueUsd > redeemUsd ? snapshot.collateralValueUsd - redeemUsd : 0n;
    const projectedHealthFactor = await engine.calculateHealthFactor(
      remainingMinted,
      remainingCollateralUsd,
    );

    return {
      redeemUsd,
      projectedHealthFactor,
    };
  };

  const getLiquidationPreview = async (
    token: TokenConfig,
    debtInput: string,
    userAddress: string,
  ): Promise<LiquidationPreview | null> => {
    if (!wallet.provider || !chain || !isAddressLike(userAddress)) return null;
    const debtToCover = parseTokenInput(debtInput, 18);
    if (debtToCover <= 0n) return null;

    const engine = getDSCEngineContract(chain, wallet.provider);
    const [healthFactor, baseCollateral, bonus, precision] = await Promise.all([
      engine.getHealthFactor(userAddress),
      engine.getTokenAmountFromUsd(token.address, debtToCover),
      engine.getLiquidationBonus(),
      engine.getLiquidationPrecision(),
    ]);
    const bonusCollateral = (BigInt(baseCollateral) * BigInt(bonus)) / BigInt(precision);

    return {
      targetHealthFactor: healthFactor,
      liquidatable: healthFactor < (snapshot?.minHealthFactor ?? 1n),
      collateralToReceive: baseCollateral + bonusCollateral,
      bonusCollateral,
      debtToCover,
    };
  };

  return {
    chain,
    snapshot,
    targetSnapshot,
    transaction,
    isBusy,
    isSnapshotLoading,
    hasConfig,
    hasAnyConfig,
    isLocalDevChain,
    isWrongNetwork,
    targetAddressInput,
    setTargetAddressInput,
    refreshSnapshot,
    mintMockCollateralAction,
    approveCollateralAction,
    depositCollateralAction,
    mintDscAction,
    depositAndMintAction,
    approveDscAction,
    burnAndRedeemAction,
    burnDscAction,
    redeemCollateralAction,
    liquidateAction,
    getDepositPreview,
    getMintPreview,
    getDepositMintPreview,
    getBurnRedeemPreview,
    getBurnPreview,
    getRedeemPreview,
    getLiquidationPreview,
  };
}
