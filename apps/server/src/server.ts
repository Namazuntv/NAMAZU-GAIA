import { createApp } from "./app.js";
import { loadEnv } from "./config/env.js";
import { logger } from "./core/logger.js";

const env = loadEnv();
const app = createApp(env);

app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, "Servidor escuchando");
});
