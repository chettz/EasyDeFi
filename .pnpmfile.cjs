/**
 * registry에 viem@2.58.x가 아직 없는데 일부 패키지가 ^2.58.0을 요구할 때
 * 설치 가능한 최신 2.57.16으로 치환한다.
 */
function rewriteViem(range) {
  if (typeof range !== "string") return range;
  if (range.includes("2.58") || range === "latest") return "2.57.16";
  return range;
}

function readPackage(pkg) {
  for (const field of ["dependencies", "optionalDependencies", "peerDependencies", "devDependencies"]) {
    if (!pkg[field]?.viem) continue;
    pkg[field].viem = rewriteViem(pkg[field].viem);
  }
  return pkg;
}

module.exports = {
  hooks: {
    readPackage,
  },
};
