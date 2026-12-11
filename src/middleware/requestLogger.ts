import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { pinoHttp } from "pino-http";
import { logger } from "../lib/logger";

export const requestLogger = pinoHttp({
  logger,
  genReqId: (req: IncomingMessage, res: ServerResponse) => {
    const incoming = req.headers["x-request-id"];
    if (typeof incoming === "string" && incoming.length > 0 && incoming.length <= 128) {
      return incoming;
    }
    const id = randomUUID();
    res.setHeader("x-request-id", id);
    return id;
  },
});
