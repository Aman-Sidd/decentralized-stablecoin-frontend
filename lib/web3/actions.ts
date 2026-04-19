import { MaxUint256, type ContractRunner } from "ethers";
import { getDSCEngineContract, getDscContract, getTokenContract } from "@/lib/web3/contracts";
import type { ChainConfig, TokenConfig } from "@/types/web3";

export async function approveCollateral(
  chain: ChainConfig,
  token: TokenConfig,
  signer: ContractRunner,
  amount: bigint,
) {
  const tokenContract = getTokenContract(token, signer);
  return tokenContract.approve(chain.dsceAddress, amount || MaxUint256);
}

export async function mintMockCollateral(
  token: TokenConfig,
  signer: ContractRunner,
  recipient: string,
  amount: bigint,
) {
  const tokenContract = getTokenContract(token, signer);
  return tokenContract.mint(recipient, amount);
}

export async function depositCollateral(
  chain: ChainConfig,
  signer: ContractRunner,
  tokenAddress: string,
  collateralAmount: bigint,
) {
  const engine = getDSCEngineContract(chain, signer);
  return engine.depositCollateral(tokenAddress, collateralAmount);
}

export async function mintDsc(
  chain: ChainConfig,
  signer: ContractRunner,
  dscAmount: bigint,
) {
  const engine = getDSCEngineContract(chain, signer);
  return engine.mintDsc(dscAmount);
}

export async function depositAndMint(
  chain: ChainConfig,
  signer: ContractRunner,
  tokenAddress: string,
  collateralAmount: bigint,
  dscAmount: bigint,
) {
  const engine = getDSCEngineContract(chain, signer);
  return engine.depositCollateralAndMintDsc(tokenAddress, collateralAmount, dscAmount);
}

export async function approveDsc(
  chain: ChainConfig,
  signer: ContractRunner,
  amount: bigint,
) {
  const dsc = getDscContract(chain, signer);
  return dsc.approve(chain.dsceAddress, amount || MaxUint256);
}

export async function burnAndRedeem(
  chain: ChainConfig,
  signer: ContractRunner,
  tokenAddress: string,
  collateralAmount: bigint,
  dscAmount: bigint,
) {
  const engine = getDSCEngineContract(chain, signer);
  return engine.redeemCollateralForDsc(tokenAddress, collateralAmount, dscAmount);
}

export async function burnDsc(
  chain: ChainConfig,
  signer: ContractRunner,
  dscAmount: bigint,
) {
  const engine = getDSCEngineContract(chain, signer);
  return engine.burnDsc(dscAmount);
}

export async function redeemCollateral(
  chain: ChainConfig,
  signer: ContractRunner,
  tokenAddress: string,
  collateralAmount: bigint,
) {
  const engine = getDSCEngineContract(chain, signer);
  return engine.redeemCollateral(tokenAddress, collateralAmount);
}

export async function liquidate(
  chain: ChainConfig,
  signer: ContractRunner,
  targetUser: string,
  collateralToken: string,
  debtToCover: bigint,
) {
  const engine = getDSCEngineContract(chain, signer);
  return engine.liquidate(collateralToken, targetUser, debtToCover);
}
