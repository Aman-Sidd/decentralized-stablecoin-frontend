import type { ChainConfig, TokenConfig } from "@/types/web3";

const parseChainIds = () => {
  const raw = process.env.NEXT_PUBLIC_SUPPORTED_CHAIN_IDS ?? "31337";

  return raw
    .split(",")
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isInteger(value) && value > 0);
};

const normalize = (value?: string) => value?.trim() ?? "";

const buildToken = (
  symbol: TokenConfig["symbol"],
  label: string,
  address: string,
  accent: string,
): TokenConfig => ({
  symbol,
  label,
  address,
  decimals: 18,
  accent,
});

const maybeChain = (
  chainId: number,
  chainName: string,
  rpcUrl: string | undefined,
  dsceAddress: string | undefined,
  dscAddress: string | undefined,
  wethAddress: string | undefined,
  wbtcAddress: string | undefined,
): ChainConfig | null => {
  const engine = normalize(dsceAddress);
  const dsc = normalize(dscAddress);
  const weth = normalize(wethAddress);
  const wbtc = normalize(wbtcAddress);

  if (!engine || !dsc || !weth || !wbtc) {
    return null;
  }

  return {
    chainId,
    chainName,
    rpcUrl: normalize(rpcUrl) || undefined,
    dsceAddress: engine,
    dscAddress: dsc,
    collateralTokens: [
      buildToken("WETH", "Wrapped Ether", weth, "#f4b860"),
      buildToken("WBTC", "Wrapped Bitcoin", wbtc, "#79b8ff"),
    ],
  };
};

const configuredChains = [
  maybeChain(
    31337,
    process.env.NEXT_PUBLIC_ANVIL_CHAIN_NAME ?? "Anvil Localhost",
    process.env.NEXT_PUBLIC_ANVIL_RPC_URL,
    process.env.NEXT_PUBLIC_ANVIL_DSCE_ADDRESS,
    process.env.NEXT_PUBLIC_ANVIL_DSC_ADDRESS,
    process.env.NEXT_PUBLIC_ANVIL_WETH_ADDRESS,
    process.env.NEXT_PUBLIC_ANVIL_WBTC_ADDRESS,
  ),
  maybeChain(
    11155111,
    process.env.NEXT_PUBLIC_SEPOLIA_CHAIN_NAME ?? "Sepolia",
    process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL,
    process.env.NEXT_PUBLIC_SEPOLIA_DSCE_ADDRESS,
    process.env.NEXT_PUBLIC_SEPOLIA_DSC_ADDRESS,
    process.env.NEXT_PUBLIC_SEPOLIA_WETH_ADDRESS,
    process.env.NEXT_PUBLIC_SEPOLIA_WBTC_ADDRESS,
  ),
].filter((chain): chain is ChainConfig => chain !== null);

export const supportedChainIds = parseChainIds();
export const chainsById = new Map(configuredChains.map((chain) => [chain.chainId, chain]));
export const defaultChainId = supportedChainIds[0] ?? 31337;
export const hasAnyConfiguredChain = configuredChains.length > 0;

export const getChainConfig = (chainId: number | null) =>
  chainId == null ? null : (chainsById.get(chainId) ?? null);

export const isSupportedChain = (chainId: number | null) =>
  chainId != null && supportedChainIds.includes(chainId);
