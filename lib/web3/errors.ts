const knownMessages: Array<[string, string]> = [
  ["user rejected", "The wallet request was rejected."],
  ["insufficient funds", "The connected wallet does not have enough ETH for gas."],
  ["needsmorethanzero", "Amounts must be greater than zero."],
  ["healthfactorok", "The target account is still healthy and cannot be liquidated."],
  ["healthfactornotimproved", "That liquidation would not improve the target position enough."],
  ["breakshealthfactor", "This action would push the account below the minimum health factor."],
  ["transferfailed", "The token transfer failed. Check balances and approvals."],
  ["notallowedtoken", "This collateral token is not supported by the protocol."],
];

export const toReadableError = (error: unknown) => {
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    for (const [needle, friendly] of knownMessages) {
      if (message.includes(needle)) return friendly;
    }
    return error.message;
  }

  return "The transaction failed for an unknown reason.";
};
