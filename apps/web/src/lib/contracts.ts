import type { Address } from "viem";
export { ProjectFactoryAbi } from "@/abi/ProjectFactory";
export { MilestoneEscrowAbi } from "@/abi/MilestoneEscrow";
export { ProjectRightsAbi } from "@/abi/ProjectRights";
export { MockUSDAbi } from "@/abi/MockUSD";

// Filled from real deploy output (contracts/script/Deploy.s.sol). Never invent addresses.
export const ADDR = {
  usd: process.env.NEXT_PUBLIC_MOCKUSD as Address | undefined,
  factory: process.env.NEXT_PUBLIC_FACTORY as Address | undefined,
};

export const STATE = ["Funding", "Active", "Review", "Completed", "Cancelled"] as const;
export const MSTATUS = ["Pending", "Review", "Released", "Rejected"] as const;
export const MODE = ["Majority", "Optimistic"] as const;

export const USD_DECIMALS = 6;
