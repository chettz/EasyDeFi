/**
 * Privy embedded EOA signer → Kernel EIP-1193 provider.
 * Eth/Base(+test): LI.FI Widget eth_sendTransaction → Pimlico UserOp.
 * Kaia: Kernel 없이 동일 provider가 EOA로 패스스루 (리마운트 없이 체인 전환).
 */

import type { EIP1193Provider, Hex } from "viem";
import { createPublicClient, http, numberToHex } from "viem";
import { base, baseSepolia, kaia, mainnet, sepolia, type Chain } from "viem/chains";
import { createPaymasterFeeClient, type PaymasterFeeClient } from "@/lib/paymaster/fee-client";
import { getPaymasterToken } from "@/lib/paymaster/tokens";

type EthereumRequest = EIP1193Provider["request"];

type Listener = (...args: unknown[]) => void;

const CHAIN_BY_ID: Record<number, Chain> = {
  [mainnet.id]: mainnet,
  [base.id]: base,
  [sepolia.id]: sepolia,
  [baseSepolia.id]: baseSepolia,
  [kaia.id]: kaia,
};

/** Kernel+Paymaster 지원 체인 */
const NETWORK_BY_CHAIN_ID: Record<number, "이더리움" | "base" | "sepolia" | "baseSepolia"> = {
  [mainnet.id]: "이더리움",
  [base.id]: "base",
  [sepolia.id]: "sepolia",
  [baseSepolia.id]: "baseSepolia",
};

/** Privy EOA로 직접 전송하는 체인 (Kernel 없음) */
const EOA_CHAIN_IDS = new Set<number>([kaia.id]);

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

  const eoaAccounts = (await request({ method: "eth_accounts" })) as string[];
  const eoaAddress = eoaAccounts[0];
  if (!eoaAddress || !isHexAddress(eoaAddress)) {
    throw new Error("Privy embedded EOA 주소를 가져오지 못했습니다.");
  }

  const clients = new Map<number, PaymasterFeeClient>();
  for (const chainId of Object.keys(NETWORK_BY_CHAIN_ID).map(Number)) {
    const network = NETWORK_BY_CHAIN_ID[chainId];
    if (!network) continue;
    const client = await createPaymasterFeeClient(network, request);
    if (client) clients.set(chainId, client);
  }

  if (clients.size === 0) {
    throw new Error("Kernel+Pimlico client를 만들 수 없습니다. RPC/Pimlico 키를 확인하세요.");
  }

  const kaiaPublicClient = createPublicClient({
    chain: kaia,
    transport: http(process.env.NEXT_PUBLIC_KAIA_RPC_URL || "https://public-en.node.kaia.io"),
  });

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

  function isEoaChain(id = chainId) {
    return EOA_CHAIN_IDS.has(id);
  }

  function activeClient() {
    const client = clients.get(chainId);
    if (!client) throw new Error(`Unsupported Kernel chain: ${chainId}`);
    return client;
  }

  function kernelAddress() {
    return activeClient().account.address;
  }

  function activeAddress() {
    return isEoaChain() ? eoaAddress : kernelAddress();
  }

  function supportsChain(id: number) {
    return clients.has(id) || EOA_CHAIN_IDS.has(id);
  }

  async function switchSignerChain(target: number) {
    try {
      await request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: numberToHex(target) }],
      } as never);
    } catch {
      // Privy/embedded가 이미 해당 체인이거나 add 필요한 경우 — 전송 시 재시도
    }
  }

  async function getReceiptOnAnyChain(hash: Hex) {
    if (isEoaChain() || chainId === kaia.id) {
      try {
        const receipt = await kaiaPublicClient.getTransactionReceipt({ hash });
        return { receiptChainId: kaia.id, receipt };
      } catch {
        // continue
      }
    }

    const order = [chainId, ...[...clients.keys()].filter((id) => id !== chainId)];
    for (const idCandidate of order) {
      const client = clients.get(idCandidate);
      if (!client) continue;
      try {
        const receipt = await client.publicClient.getTransactionReceipt({ hash });
        return { receiptChainId: idCandidate, receipt };
      } catch {
        // wrong chain / not mined yet
      }
    }

    if (!isEoaChain()) {
      try {
        const receipt = await kaiaPublicClient.getTransactionReceipt({ hash });
        return { receiptChainId: kaia.id, receipt };
      } catch {
        // ignore
      }
    }

    return undefined;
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
          return [activeAddress()];

        case "eth_chainId":
          return numberToHex(chainId);

        case "net_version":
          return String(chainId);

        case "wallet_switchEthereumChain": {
          const target = Number((params as [{ chainId?: string }])?.[0]?.chainId);
          if (!Number.isFinite(target) || !supportsChain(target) || !CHAIN_BY_ID[target]) {
            const error = new Error(`Unrecognized chain ID: ${target}`) as Error & { code: number };
            error.code = 4902;
            throw error;
          }
          if (target !== chainId) {
            await switchSignerChain(target);
            chainId = target;
            emit("chainChanged", numberToHex(chainId));
            emit("accountsChanged", [activeAddress()]);
          }
          return null;
        }

        case "eth_sendTransaction": {
          if (isEoaChain()) {
            await switchSignerChain(chainId);
            const tx = (params as [{ to?: string; data?: string; value?: string; from?: string }])?.[0];
            return request({
              method: "eth_sendTransaction",
              params: [{ ...tx, from: eoaAddress }],
            } as never);
          }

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
          const payload = (params as [{ calls?: Array<{ to?: string; data?: string; value?: string }> }])?.[0];
          const calls = (payload?.calls ?? [])
            .filter((call) => call.to && isHexAddress(call.to))
            .map((call) => ({
              to: call.to as `0x${string}`,
              data: (call.data as Hex | undefined) ?? "0x",
              value: call.value ? BigInt(call.value) : BigInt(0),
            }));
          if (calls.length === 0) throw new Error("wallet_sendCalls requires at least one call.");

          if (isEoaChain()) {
            await switchSignerChain(chainId);
            try {
              return await request({ method: "wallet_sendCalls", params } as never);
            } catch {
              let lastHash: Hex | undefined;
              for (const call of calls) {
                lastHash = (await request({
                  method: "eth_sendTransaction",
                  params: [
                    {
                      from: eoaAddress,
                      to: call.to,
                      data: call.data,
                      value: call.value ? numberToHex(call.value) : undefined,
                    },
                  ],
                } as never)) as Hex;
              }
              if (!lastHash) throw new Error("Kaia EOA sendCalls produced no hash.");
              return { id: lastHash };
            }
          }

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
          const id = (params as [string])?.[0];
          if (!isTxHash(id)) {
            throw new Error("wallet_getCallsStatus requires a 32-byte tx hash id.");
          }

          const found = await getReceiptOnAnyChain(id);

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
            [numberToHex(chainId)]: isEoaChain()
              ? { atomicBatch: { supported: false }, paymasterService: { supported: false } }
              : { atomicBatch: { supported: true }, paymasterService: { supported: true } },
          };

        case "personal_sign":
        case "eth_sign":
        case "eth_signTypedData":
        case "eth_signTypedData_v4":
        case "eth_signTransaction":
          return request({ method, params } as never);

        default:
          try {
            if (isEoaChain()) {
              return await kaiaPublicClient.request({ method, params } as never);
            }
            return await activeClient().publicClient.request({ method, params } as never);
          } catch {
            return request({ method, params } as never);
          }
      }
    },
  } as EIP1193Provider;

  return provider;
}
