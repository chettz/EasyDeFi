/**
 * Base Steakhouse Prime USDC (Morpho Vault V2, ERC-4626).
 * Kernel이 USDC를 넣고 빼며, 가스는 USDC 페이마스터가 낸다.
 */

import {
  createPublicClient,
  encodeFunctionData,
  erc20Abi,
  http,
  isAddress,
  parseEventLogs,
  type Address,
  type Hash,
} from "viem";
import { base } from "viem/chains";
import { getTokenContract } from "@/lib/deposit/token-contracts";
import { parseErc20PaymasterFee } from "@/lib/parse-erc20-paymaster-fee";
import type { PaymasterFeeClient } from "@/lib/paymaster/fee-client";

export const STEAKHOUSE_PRIME_USDC = "0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9" as const;
export const MORPHO_BASE_CHAIN_ID = 8453;
export const MORPHO_PRODUCT_NAME = "Steakhouse Prime USDC";

const vaultAbi = [
  {
    name: "deposit",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "assets", type: "uint256" },
      { name: "receiver", type: "address" },
    ],
    outputs: [{ name: "shares", type: "uint256" }],
  },
  {
    name: "withdraw",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "assets", type: "uint256" },
      { name: "receiver", type: "address" },
      { name: "owner", type: "address" },
    ],
    outputs: [{ name: "shares", type: "uint256" }],
  },
  {
    type: "event",
    name: "Deposit",
    inputs: [
      { indexed: true, name: "sender", type: "address" },
      { indexed: true, name: "owner", type: "address" },
      { indexed: false, name: "assets", type: "uint256" },
      { indexed: false, name: "shares", type: "uint256" },
    ],
  },
  {
    type: "event",
    name: "Withdraw",
    inputs: [
      { indexed: true, name: "sender", type: "address" },
      { indexed: true, name: "receiver", type: "address" },
      { indexed: true, name: "owner", type: "address" },
      { indexed: false, name: "assets", type: "uint256" },
      { indexed: false, name: "shares", type: "uint256" },
    ],
  },
] as const;

function depositCalls(usdc: Address, kernel: Address, amount: bigint) {
  const approveData = encodeFunctionData({
    abi: erc20Abi,
    functionName: "approve",
    args: [STEAKHOUSE_PRIME_USDC, amount],
  });
  const depositData = encodeFunctionData({
    abi: vaultAbi,
    functionName: "deposit",
    args: [amount, kernel],
  });
  return [
    { to: usdc, data: approveData },
    { to: STEAKHOUSE_PRIME_USDC, data: depositData },
  ];
}

function withdrawCalls(kernel: Address, amount: bigint) {
  const withdrawData = encodeFunctionData({
    abi: vaultAbi,
    functionName: "withdraw",
    args: [amount, kernel, kernel],
  });
  return [{ to: STEAKHOUSE_PRIME_USDC, data: withdrawData }];
}

export async function quoteDepositMorphoFee(parameters: { client: PaymasterFeeClient; amount: bigint }) {
  const usdc = getTokenContract("USDC", "base");
  if (!usdc || usdc.kind !== "erc20") throw new Error("Base USDC is not configured.");
  const preview = await parseErc20PaymasterFee({
    token: usdc.address,
    tokenDecimals: usdc.decimals,
    calls: depositCalls(usdc.address, parameters.client.account.address, parameters.amount),
    prepareUserOperation: (args) =>
      parameters.client.smartAccountClient.prepareUserOperation({
        ...args,
        account: parameters.client.account,
      }),
    estimateErc20PaymasterCost: (args) => parameters.client.pimlicoClient.estimateErc20PaymasterCost(args),
  });
  return preview.costInToken;
}

export async function quoteWithdrawMorphoFee(parameters: { client: PaymasterFeeClient; amount: bigint }) {
  const usdc = getTokenContract("USDC", "base");
  if (!usdc || usdc.kind !== "erc20") throw new Error("Base USDC is not configured.");
  const preview = await parseErc20PaymasterFee({
    token: usdc.address,
    tokenDecimals: usdc.decimals,
    calls: withdrawCalls(parameters.client.account.address, parameters.amount),
    prepareUserOperation: (args) =>
      parameters.client.smartAccountClient.prepareUserOperation({
        ...args,
        account: parameters.client.account,
      }),
    estimateErc20PaymasterCost: (args) => parameters.client.pimlicoClient.estimateErc20PaymasterCost(args),
  });
  return preview.costInToken;
}

async function readDepositShares(parameters: { client: PaymasterFeeClient; hash: Hash; kernel: Address }) {
  const receipt = await parameters.client.publicClient.getTransactionReceipt({ hash: parameters.hash });
  const deposits = parseEventLogs({ abi: vaultAbi, logs: receipt.logs, eventName: "Deposit" });
  const kernel = parameters.kernel.toLowerCase();
  const minted = deposits.find(
    (log) =>
      log.address.toLowerCase() === STEAKHOUSE_PRIME_USDC.toLowerCase() &&
      log.args.owner.toLowerCase() === kernel,
  );
  if (!minted) return null;
  return { amount: minted.args.shares, symbol: "steakUSDC", decimals: 18 };
}

export async function depositMorphoUsdc(parameters: { client: PaymasterFeeClient; amount: bigint }) {
  const usdc = getTokenContract("USDC", "base");
  if (!usdc || usdc.kind !== "erc20") throw new Error("Base USDC is not configured.");
  const kernel = parameters.client.account.address;
  const hash = await parameters.client.smartAccountClient.sendTransaction({
    calls: depositCalls(usdc.address, kernel, parameters.amount),
    paymasterContext: { token: usdc.address },
  });
  try {
    return { hash, received: await readDepositShares({ client: parameters.client, hash, kernel }) };
  } catch (cause) {
    console.error(cause);
    return { hash, received: null };
  }
}

export async function withdrawMorphoUsdc(parameters: { client: PaymasterFeeClient; amount: bigint }) {
  const usdc = getTokenContract("USDC", "base");
  if (!usdc || usdc.kind !== "erc20") throw new Error("Base USDC is not configured.");
  const kernel = parameters.client.account.address;
  const hash = await parameters.client.smartAccountClient.sendTransaction({
    calls: withdrawCalls(kernel, parameters.amount),
    paymasterContext: { token: usdc.address },
  });
  const receipt = await parameters.client.publicClient.getTransactionReceipt({ hash });
  const withdrawals = parseEventLogs({ abi: vaultAbi, logs: receipt.logs, eventName: "Withdraw" });
  const withdrawn = withdrawals.find(
    (log) =>
      log.address.toLowerCase() === STEAKHOUSE_PRIME_USDC.toLowerCase() &&
      log.args.owner.toLowerCase() === kernel.toLowerCase(),
  );
  return { hash, received: withdrawn?.args.assets ?? parameters.amount };
}

export async function getMorphoVaultV2Assets(owner: string) {
  const rpcUrl = process.env.NEXT_PUBLIC_BASE_RPC_URL;
  if (!isAddress(owner) || !rpcUrl) return undefined;

  const client = createPublicClient({ chain: base, transport: http(rpcUrl) });
  try {
    const shares = await client.readContract({
      address: STEAKHOUSE_PRIME_USDC,
      abi: [
        {
          name: "balanceOf",
          type: "function",
          stateMutability: "view",
          inputs: [{ name: "account", type: "address" }],
          outputs: [{ name: "", type: "uint256" }],
        },
        {
          name: "convertToAssets",
          type: "function",
          stateMutability: "view",
          inputs: [{ name: "shares", type: "uint256" }],
          outputs: [{ name: "", type: "uint256" }],
        },
      ] as const,
      functionName: "balanceOf",
      args: [owner],
    });
    if (shares === BigInt(0)) return BigInt(0);
    return client.readContract({
      address: STEAKHOUSE_PRIME_USDC,
      abi: [
        {
          name: "convertToAssets",
          type: "function",
          stateMutability: "view",
          inputs: [{ name: "shares", type: "uint256" }],
          outputs: [{ name: "", type: "uint256" }],
        },
      ] as const,
      functionName: "convertToAssets",
      args: [shares],
    });
  } catch (cause) {
    console.error(cause);
    return undefined;
  }
}
