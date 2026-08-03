const inputEl = document.getElementById("input");
const statusEl = document.getElementById("status");
const fieldsEl = document.getElementById("fields");

function setStatus(text, tone = "") {
  statusEl.textContent = text;
  statusEl.dataset.tone = tone;
}

function ipToInt(ip) {
  const parts = ip.split(".").map((x) => Number(x));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    throw new Error(`無效 IPv4：${ip}`);
  }
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function intToIp(n) {
  return [
    (n >>> 24) & 255,
    (n >>> 16) & 255,
    (n >>> 8) & 255,
    n & 255,
  ].join(".");
}

function maskFromPrefix(prefix) {
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    throw new Error(`無效 prefix：${prefix}`);
  }
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
}

function prefixFromMask(maskIp) {
  const m = ipToInt(maskIp);
  const bits = m.toString(2).padStart(32, "0");
  if (!/^1*0*$/.test(bits)) throw new Error(`無效遮罩：${maskIp}`);
  return bits.indexOf("0") === -1 ? 32 : bits.indexOf("0");
}

function parseInput(text) {
  const t = text.trim();
  const slash = t.match(/^([\d.]+)\/(\d{1,2})$/);
  if (slash) return { ip: slash[1], prefix: Number(slash[2]) };
  const spaced = t.match(/^([\d.]+)\s*\/\s*([\d.]+)$/);
  if (spaced) return { ip: spaced[1], prefix: prefixFromMask(spaced[2]) };
  throw new Error("格式：a.b.c.d/24 或 a.b.c.d/255.255.255.0");
}

function calc() {
  try {
    const { ip, prefix } = parseInput(inputEl.value);
    const ipInt = ipToInt(ip);
    const mask = maskFromPrefix(prefix);
    const network = (ipInt & mask) >>> 0;
    const broadcast = (network | (~mask >>> 0)) >>> 0;
    const size = 2 ** (32 - prefix);
    const usable =
      prefix >= 31 ? size : Math.max(0, size - 2);
    const first = prefix >= 31 ? network : (network + 1) >>> 0;
    const last = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0;
    const rows = [
      ["Address", ip],
      ["Prefix", `/${prefix}`],
      ["Netmask", intToIp(mask)],
      ["Network", intToIp(network)],
      ["Broadcast", intToIp(broadcast)],
      ["Host range", prefix >= 31 ? "—" : `${intToIp(first)} – ${intToIp(last)}`],
      ["Addresses", String(size)],
      ["Usable hosts", String(usable)],
      ["Wildcard", intToIp((~mask) >>> 0)],
    ];
    fieldsEl.innerHTML = rows
      .map(([k, v]) => `<div><strong>${k}</strong>${v}</div>`)
      .join("");
    setStatus("已計算", "ok");
  } catch (e) {
    fieldsEl.innerHTML = "";
    setStatus(e instanceof Error ? e.message : String(e), "bad");
  }
}

document.getElementById("btn-calc").addEventListener("click", calc);
document.getElementById("btn-sample").addEventListener("click", () => {
  inputEl.value = "192.168.1.10/24";
  calc();
});
inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter") calc();
});
inputEl.value = "10.0.0.15/22";
calc();
