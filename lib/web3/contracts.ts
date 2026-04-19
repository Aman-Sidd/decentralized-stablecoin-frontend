import { Contract, type ContractRunner } from "ethers";
import { DSCEngineAbi, DscAbi, Erc20Abi } from "@/lib/web3/abis";
import type { ChainConfig, TokenConfig } from "@/types/web3";

export const getDSCEngineContract = (chain: ChainConfig, runner: ContractRunner) =>
  new Contract(chain.dsceAddress, DSCEngineAbi, runner);

export const getDscContract = (chain: ChainConfig, runner: ContractRunner) =>
  new Contract(chain.dscAddress, DscAbi, runner);

export const getTokenContract = (token: TokenConfig, runner: ContractRunner) =>
  new Contract(token.address, Erc20Abi, runner);
