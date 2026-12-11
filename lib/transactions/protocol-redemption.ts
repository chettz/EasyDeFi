import { encodeAbiParameters, encodeEventTopics, parseEventLogs, type Log } from "viem";

const aaveWithdrawEvent = {
  type: "event",
  name: "Withdraw",
  inputs: [
    { indexed: true, name: "reserve", type: "address" },
    { indexed: true, name: "user", type: "address" },
    { indexed: true, name: "to", type: "address" },
    { indexed: false, name: "amount", type: "uint256" },
  ],
} as const;

const morphoWithdrawEvent = {
  type: "event",
  name: "Withdraw",
  inputs: [
    { indexed: true, name: "sender", type: "address" },
    { indexed: true, name: "receiver", type: "address" },
    { indexed: true, name: "owner", type: "address" },
    { indexed: false, name: "assets", type: "uint256" },
    { indexed: false, name: "shares", type: "uint256" },
  ],
} as const;

/** Aave·Morpho에서 빼 돌아온 토큰은 외부 입금이 아니다. */
export function isProtocolRedemption(parameters: {
  logs: Log[];
  recipient: string;
  token: string;
  aavePool: string | null;
  morphoVault: string | null;
}) {
  const recipient = parameters.recipient.toLowerCase();
  const token = parameters.token.toLowerCase();
  const aave =
    parameters.aavePool !== null &&
    parseEventLogs({
      abi: [aaveWithdrawEvent],
      logs: parameters.logs,
      eventName: "Withdraw",
    }).some(
      (log) =>
        log.address.toLowerCase() === parameters.aavePool!.toLowerCase() &&
        log.args.reserve.toLowerCase() === token &&
        log.args.to.toLowerCase() === recipient,
    );
  const morpho =
    parameters.morphoVault !== null &&
    parseEventLogs({
      abi: [morphoWithdrawEvent],
      logs: parameters.logs,
      eventName: "Withdraw",
    }).some(
      (log) =>
        log.address.toLowerCase() === parameters.morphoVault!.toLowerCase() &&
        log.args.receiver.toLowerCase() === recipient,
    );
  return aave || morpho;
}

function eventLog(
  address: `0x${string}`,
  abi: readonly [{ type: "event"; name: string; inputs: readonly { indexed: boolean; name: string; type: string }[] }],
  args: Record<string, unknown>,
  dataArgs: readonly { type: string }[],
  dataValues: readonly bigint[],
): Log {
  const encoded = encodeEventTopics({ abi, eventName: "Withdraw", args });
  const topics = encoded.filter((topic): topic is `0x${string}` => typeof topic === "string");
  const signature = topics[0];
  if (!signature || topics.length !== encoded.length) {
    throw new Error("Withdraw event topics could not be encoded.");
  }
  return {
    address,
    topics: [signature, ...topics.slice(1)],
    data: encodeAbiParameters(dataArgs, [...dataValues]),
    blockHash: null,
    blockNumber: null,
    logIndex: null,
    transactionHash: null,
    transactionIndex: null,
    removed: false,
  };
}

function demo() {
  const kernel = "0x1111111111111111111111111111111111111111";
  const other = "0x2222222222222222222222222222222222222222";
  const usdc = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
  const aavePool = "0xA238Dd80C259a72e81d7e4664a9801593F98d1c5";
  const morphoVault = "0xbeef0e0834849aCC03f0089F01f4F1Eeb06873C9";
  const base = { recipient: kernel, token: usdc, aavePool, morphoVault };

  const morphoLog = eventLog(morphoVault, [morphoWithdrawEvent], { sender: morphoVault, receiver: kernel, owner: kernel }, [{ type: "uint256" }, { type: "uint256" }], [BigInt(1), BigInt(1)]);
  const aaveLog = eventLog(aavePool, [aaveWithdrawEvent], { reserve: usdc, user: kernel, to: kernel }, [{ type: "uint256" }], [BigInt(1)]);
  const elsewhere = eventLog(morphoVault, [morphoWithdrawEvent], { sender: morphoVault, receiver: other, owner: kernel }, [{ type: "uint256" }, { type: "uint256" }], [BigInt(1), BigInt(1)]);

  console.assert(isProtocolRedemption({ ...base, logs: [morphoLog] }), "morpho withdraw");
  console.assert(isProtocolRedemption({ ...base, logs: [aaveLog] }), "aave withdraw");
  console.assert(!isProtocolRedemption({ ...base, morphoVault: null, logs: [morphoLog] }), "morpho ignored without vault");
  console.assert(!isProtocolRedemption({ ...base, logs: [elsewhere] }), "withdraw to someone else");
  console.log("protocol-redemption ok");
}

if (process.argv[1]?.endsWith("protocol-redemption.ts")) demo();
