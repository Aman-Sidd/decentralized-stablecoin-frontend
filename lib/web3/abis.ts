export const DSCEngineAbi = [
  "function depositCollateral(address tokenCollateralAddress, uint256 amountCollateral) external",
  "function mintDsc(uint256 amountDscToMint) external",
  "function depositCollateralAndMintDsc(address tokenCollateralAddress, uint256 amountCollateral, uint256 amountDscToMint) external",
  "function redeemCollateral(address tokenCollateralAddress, uint256 amountCollateral) external",
  "function burnDsc(uint256 amountDscToBurn) external",
  "function redeemCollateralForDsc(address tokenCollateralAddress, uint256 amountCollateral, uint256 amountDscToBurn) external",
  "function liquidate(address collateral, address user, uint256 debtToCover) external",
  "function getAccountInformation(address user) external view returns (uint256 totalDscMinted, uint256 collateralValueInUsd)",
  "function getHealthFactor(address user) external view returns (uint256)",
  "function getCollateralTokens() external view returns (address[])",
  "function getCollateralBalanceOfUser(address user, address token) external view returns (uint256)",
  "function getUsdValue(address token, uint256 amount) external view returns (uint256)",
  "function getTokenAmountFromUsd(address token, uint256 usdAmountInWei) external view returns (uint256)",
  "function getLiquidationBonus() external view returns (uint256)",
  "function getLiquidationPrecision() external view returns (uint256)",
  "function getMinHealthFactor() external view returns (uint256)",
  "function calculateHealthFactor(uint256 totalDscMinted, uint256 collateralValueInUsd) external view returns (uint256)",
  "function getDsc() external view returns (address)",
];

export const DscAbi = [
  "function balanceOf(address owner) external view returns (uint256)",
  "function allowance(address owner, address spender) external view returns (uint256)",
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function decimals() external view returns (uint8)",
];

export const Erc20Abi = [
  "function balanceOf(address owner) external view returns (uint256)",
  "function allowance(address owner, address spender) external view returns (uint256)",
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function mint(address to, uint256 amount) external",
  "function decimals() external view returns (uint8)",
  "function symbol() external view returns (string)",
  "function name() external view returns (string)",
];
