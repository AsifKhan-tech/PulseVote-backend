import "dotenv/config";
import http from "node:http";
import mongoose from "mongoose";

import app from "./src/app.js";
import connectDB from "./src/common/config/db.js";
import { initSocketHub } from "./src/realtime/socket-hub.js";

const PORT = Number(process.env.PORT) || 3000;
let server;

const start = async () => {
  await connectDB();

  const httpServer = http.createServer(app);
  initSocketHub(httpServer);

  // 0.0.0.0: required on Railway/Docker so the proxy can reach the process
  server = httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(
      `Listening on 0.0.0.0:${PORT} (set public domain target port to ${PORT})`,
    );
  });
};

start().catch((err) => {
  console.error("Failed to start server", err);
  process.exit(1);
});

const gracefulShutdown = async (signal) => {
  console.log(`\n[${signal}] signal received. Shutting down gracefully...`);

  if (server) {
    server.close(async () => {
      console.log("HTTP server closed. No longer accepting new requests.");

      try {
        await mongoose.connection.close();
        console.log("MongoDB connection closed successfully.");
        process.exit(0);
      } catch (error) {
        console.error("Error while closing MongoDB connection:", error);
        process.exit(1);
      }
    });
  } else {
    process.exit(0);
  }
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
