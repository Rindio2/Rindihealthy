import net from "node:net";
import { readFileSync } from "node:fs";

const action = process.argv[2];

function getConfiguredMongoTarget() {
  const envFile = readFileSync("backend/.env.local", "utf8");
  const match = envFile.match(/^DATABASE_URL\s*=\s*["']?([^"'\r\n]+)["']?\s*$/m);
  if (!match) throw new Error("backend/.env.local chưa có DATABASE_URL.");
  const url = new URL(match[1]);
  return {
    host: url.hostname === "localhost" ? "127.0.0.1" : url.hostname,
    port: Number(url.port || 27017),
    database: decodeURIComponent(url.pathname.replace(/^\//, "")),
  };
}

function canConnect(host, port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    const finish = (connected) => {
      socket.destroy();
      resolve(connected);
    };
    socket.setTimeout(1_000);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

const target = getConfiguredMongoTarget();
if (action === "up" || action === "check") {
  if (await canConnect(target.host, target.port)) {
    console.log(
      `MongoDB đang lắng nghe tại ${target.host}:${target.port}; database=${target.database}.`,
    );
  } else {
    console.error(
      `Không kết nối được MongoDB tại ${target.host}:${target.port}. ` +
        "Hãy khởi động Windows service MongoDB rồi chạy lại.",
    );
    process.exitCode = 1;
  }
} else if (action === "down") {
  console.log(
    "Không dừng Windows service MongoDB vì đây là dịch vụ dùng chung. " +
      "Có thể dừng thủ công trong Services nếu thực sự cần.",
  );
} else {
  console.error("Usage: node scripts/local-mongo.mjs <up|check|down>");
  process.exitCode = 2;
}
