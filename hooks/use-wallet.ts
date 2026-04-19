"use client";

import { BrowserProvider } from "ethers";
import { useCallback, useEffect, useMemo, useState } from "react";
import { defaultChainId } from "@/lib/web3/config";
import type { WalletState } from "@/types/web3";

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on: (event: string, listener: (...args: unknown[]) => void) => void;
      removeListener: (event: string, listener: (...args: unknown[]) => void) => void;
    };
  }
}

const emptyState: WalletState = {
  provider: null,
  signer: null,
  account: null,
  chainId: null,
  isConnected: false,
  hasWallet: false,
  isConnecting: false,
};

export function useWallet() {
  const [state, setState] = useState<WalletState>(emptyState);

  const loadWalletState = useCallback(async (): Promise<WalletState> => {
    if (!window.ethereum) {
      return { ...emptyState, hasWallet: false };
    }

    const provider = new BrowserProvider(window.ethereum);
    const [accounts, network] = await Promise.all([
      provider.send("eth_accounts", []),
      provider.getNetwork(),
    ]);
    const account = accounts[0] ?? null;
    const signer = account ? await provider.getSigner() : null;

    return {
      provider,
      signer,
      account,
      chainId: Number(network.chainId),
      isConnected: Boolean(account),
      hasWallet: true,
      isConnecting: false,
    };
  }, []);

  const refreshWallet = useCallback(async () => {
    const nextState = await loadWalletState();
    setState(nextState);
  }, [loadWalletState]);

  useEffect(() => {
    let cancelled = false;

    const syncWallet = async () => {
      const nextState = await loadWalletState();
      if (!cancelled) {
        setState(nextState);
      }
    };

    void syncWallet();

    return () => {
      cancelled = true;
    };
  }, [loadWalletState]);

  useEffect(() => {
    if (!window.ethereum) return;

    const handleWalletChange = () => {
      void loadWalletState().then((nextState) => {
        setState(nextState);
      });
    };

    window.ethereum.on("accountsChanged", handleWalletChange);
    window.ethereum.on("chainChanged", handleWalletChange);

    return () => {
      window.ethereum?.removeListener("accountsChanged", handleWalletChange);
      window.ethereum?.removeListener("chainChanged", handleWalletChange);
    };
  }, [loadWalletState]);

  const connect = useCallback(async () => {
    if (!window.ethereum) return;
    setState((current) => ({ ...current, isConnecting: true }));
    await window.ethereum.request({ method: "eth_requestAccounts" });
    await refreshWallet();
  }, [refreshWallet]);

  const switchToDefaultChain = useCallback(async () => {
    if (!window.ethereum) return;
    const chainHex = `0x${defaultChainId.toString(16)}`;

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: chainHex }],
      });
    } catch {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: chainHex,
            chainName: "Anvil Localhost",
            nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
            rpcUrls: ["http://127.0.0.1:8545"],
          },
        ],
      });
    }

    await refreshWallet();
  }, [refreshWallet]);

  return useMemo(
    () => ({
      ...state,
      connect,
      refreshWallet,
      switchToDefaultChain,
    }),
    [connect, refreshWallet, state, switchToDefaultChain],
  );
}
