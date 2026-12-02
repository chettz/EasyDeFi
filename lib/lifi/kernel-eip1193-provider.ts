/**
 * Privy embedded EOA signer → Kernel EIP-1193 provider.
 * LI.FI Widget/wagmi가 eth_sendTransaction 하면 Pimlico UserOp로 나간다.
 */

import type { EIP1193Provider, Hex } from "viem";
import { numberToHex } from "viem";
import { base, baseSepolia, mainnet, sepolia, type Chain } from "viem/chains";
import { createPaymasterFeeClient, type PaymasterFeeClient } from "@/lib/paymaster/fee-client";
import { getPaymasterToken } from "@/lib/paymaster/tokens";

type EthereumRequest = EIP1193Provider["request"];

type Listener = (...args: unknown[]) => void;

const CHAIN_BY_ID: Record<number, Chain> = {
  [mainnet.id]: mainnet,
  [base.id]: base,
  [sepolia.id]: sepolia,
  [baseSepolia.id]: baseSepolia,
};

const NETWORK_BY_CHAIN_ID: Record<number, "이더리움" | "base" | "sepolia" | "baseSepolia"> = {
  [mainnet.id]: "이더리움",
  [base.id]: "base",
  [sepolia.id]: "sepolia",
  [baseSepolia.id]: "baseSepolia",
};

function paymasterTokenForChain(chainId: number) {
  const network = NETWORK_BY_CHAIN_ID[chainId];
  if (!network) return null;
  return getPaymasterToken(network, "USDC") ?? getPaymasterToken(network, "USDT");
}

function isHexAddress(value: unknown): value is `0x${string}` {
  return typeof value === "string" && /^0x[0-9a-fA-F]{40}$/.test(value);
}

function isTxHash(value: unknown): value is Hex {
  return typeof value === "string" && /^0x[0-9a-fA-F]{64}$/.test(value);
}

export async function createKernelEip1193Provider(signer: EIP1193Provider): Promise<EIP1193Provider> {
  const request = signer.request.bind(signer) as EthereumRequest;

  const clients = new Map<number, PaymasterFeeClient>();
  for (const chainId of Object.keys(CHAIN_BY_ID).map(Number)) {
    const network = NETWORK_BY_CHAIN_ID[chainId];
    if (!network) continue;
    const client = await createPaymasterFeeClient(network, request);
    if (client) clients.set(chainId, client);
  }

  if (clients.size === 0) {
    throw new Error("Kernel+Pimlico client를 만들 수 없습니다. RPC/Pimlico 키를 확인하세요.");
  }

  let chainId = clients.has(base.id)
    ? base.id
    : clients.has(mainnet.id)
      ? mainnet.id
      : [...clients.keys()][0]!;

  const listeners = new Map<string, Set<Listener>>();

  function emit(event: string, ...args: unknown[]) {
    const set = listeners.get(event);
    if (!set) return;
    for (const listener of set) listener(...args);
  }

  function activeClient() {
    const client = clients.get(chainId);
    if (!client) throw new Error(`Unsupported Kernel chain: ${chainId}`);
    return client;
  }

  function kernelAddress() {
    return activeClient().account.address;
  }

  const provider = {
    on(event: string, listener: Listener) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)!.add(listener);
      return provider;
    },
    removeListener(event: string, listener: Listener) {
      listeners.get(event)?.delete(listener);
      return provider;
    },
    async request({ method, params }: { method: string; params?: unknown }) {
      switch (method) {
        case "eth_requestAccounts":
        case "eth_accounts":
          return [kernelAddress()];

        case "eth_chainId":
          return numberToHex(chainId);

        case "net_version":
          return String(chainId);

        case "wallet_switchEthereumChain": {
          const target = Number((params as [{ chainId?: string }])?.[0]?.chainId);
          if (!Number.isFinite(target) || !clients.has(target)) {
            const error = new Error(`Unrecognized chain ID: ${target}`) as Error & { code: number };
            error.code = 4902;
            throw error;
          }
          if (target !== chainId) {
            chainId = target;
            emit("chainChanged", numberToHex(chainId));
            emit("accountsChanged", [kernelAddress()]);
          }
          return null;
        }

        case "eth_sendTransaction": {
          const tx = (params as [{ to?: string; data?: string; value?: string; from?: string }])?.[0];
          if (!tx?.to || !isHexAddress(tx.to)) {
            throw new Error("eth_sendTransaction requires a to address.");
          }
          const client = activeClient();
          const paymaster = paymasterTokenForChain(chainId);
          const hash = await client.smartAccountClient.sendTransaction({
            calls: [
              {
                to: tx.to,
                data: (tx.data as Hex | undefined) ?? "0x",
                value: tx.value ? BigInt(tx.value) : BigInt(0),
              },
            ],
            ...(paymaster?.address
              ? { paymasterContext: { token: paymaster.address } }
              : {}),
          });
          return hash;
        }

        case "wallet_sendCalls": {
          // EIP-5792 batch → 하나의 UserOp로 묶어 전송
          // id는 sendTransaction이 돌려주는 tx hash (이미 UserOp inclusion 대기 후)
          const payload = (params as [{ calls?: Array<{ to?: string; data?: string; value?: string }> }])?.[0];
          const calls = (payload?.calls ?? [])
            .filter((call) => call.to && isHexAddress(call.to))
            .map((call) => ({
              to: call.to as `0x${string}`,
              data: (call.data as Hex | undefined) ?? "0x",
              value: call.value ? BigInt(call.value) : BigInt(0),
            }));
          if (calls.length === 0) throw new Error("wallet_sendCalls requires at least one call.");
          const client = activeClient();
          const paymaster = paymasterTokenForChain(chainId);
          const hash = await client.smartAccountClient.sendTransaction({
            calls,
            ...(paymaster?.address
              ? { paymasterContext: { token: paymaster.address } }
              : {}),
          });
          return { id: hash };
        }

        case "wallet_getCallsStatus": {
          // EIP-5792: Widget/wagmi가 sendCalls 이후 폴링. id = tx hash (위 sendCalls와 동일 계약)
          const id = (params as [string])?.[0];
          if (!isTxHash(id)) {
            throw new Error("wallet_getCallsStatus requires a 32-byte tx hash id.");
          }

          let found:
            | { receiptChainId: number; receipt: Awaited<ReturnType<PaymasterFeeClient["publicClient"]["getTransactionReceipt"]>> }
            | undefined;
          const order = [chainId, ...[...clients.keys()].filter((id) => id !== chainId)];
          for (const idCandidate of order) {
            const client = clients.get(idCandidate);
            if (!client) continue;
            try {
              const receipt = await client.publicClient.getTransactionReceipt({ hash: id });
              found = { receiptChainId: idCandidate, receipt };
              break;
            } catch {
              // wrong chain / not mined yet
            }
          }

          if (!found) {
            return {
              version: "2.0.0",
              id,
              chainId: numberToHex(chainId),
              atomic: true,
              status: 100,
            };
          }

          const { receipt, receiptChainId } = found;
          const ok = receipt.status === "success";
          return {
            version: "2.0.0",
            id,
            chainId: numberToHex(receiptChainId),
            atomic: true,
            status: ok ? 200 : 500,
            receipts: [
              {
                transactionHash: receipt.transactionHash,
                status: ok ? "0x1" : "0x0",
                blockHash: receipt.blockHash,
                blockNumber: numberToHex(receipt.blockNumber),
                gasUsed: numberToHex(receipt.gasUsed),
                logs: receipt.logs.map((log) => ({
                  address: log.address,
                  data: log.data,
                  topics: log.topics,
                })),
              },
            ],
          };
        }

        case "wallet_getCapabilities":
          return {
            [numberToHex(chainId)]: {
              atomicBatch: { supported: true },
              paymasterService: { supported: true },
            },
          };

        case "personal_sign":
        case "eth_sign":
        case "eth_signTypedData":
        case "eth_signTypedData_v4":
        case "eth_signTransaction":
          // 메시지/트랜잭션 서명 요청은 Kernel owner(EOA)로 위임
          return request({ method, params } as never);

        default:
          // eth_call, eth_getBalance 등은 RPC로 위임 (signer 또는 public)
          try {
            return await activeClient().publicClient.request({ method, params } as never);
          } catch {
            return request({ method, params } as never);
          }
      }
    },
  } as EIP1193Provider;

  return provider;
}
