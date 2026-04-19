import { formatUnits, parseUnits } from "ethers";

export const parseTokenInput = (value: string, decimals = 18) => {
  if (!value.trim()) return 0n;
  return parseUnits(value, decimals);
};

export const formatToken = (value: bigint, decimals = 18, digits = 4) => {
  const numeric = Number(formatUnits(value, decimals));
  if (!Number.isFinite(numeric)) return "0";
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  }).format(numeric);
};

export const formatUsd = (value: bigint, digits = 2) => {
  const numeric = Number(formatUnits(value, 18));
  if (!Number.isFinite(numeric)) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  }).format(numeric);
};

export const formatCompactUsd = (value: bigint) => {
  const numeric = Number(formatUnits(value, 18));
  if (!Number.isFinite(numeric)) return "$0";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(numeric);
};

export const formatHealthFactor = (value: bigint) => {
  if (value >= 10n ** 32n) return "∞";
  const numeric = Number(formatUnits(value, 18));
  if (!Number.isFinite(numeric)) return "0.00";
  return numeric.toFixed(2);
};

export const shortenAddress = (value: string | null, size = 4) => {
  if (!value) return "Not connected";
  return `${value.slice(0, size + 2)}…${value.slice(-size)}`;
};

export const isAddressLike = (value: string) => /^0x[a-fA-F0-9]{40}$/.test(value.trim());
