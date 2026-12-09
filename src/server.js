import { createApp } from './app.js';
import { loadConfig } from './config.js';

let config;
try {
  config = loadConfig();
} catch (error) {
  console.error(`Invalid configuration: ${error.message}`);
  process.exit(1);
}

const server = createApp(config).listen(config.port, () => {
  console.log(
    `Instagram API listening on port ${server.address().port} (${config.nodeEnv})`,
  );
});

// Graceful shutdown: stop accepting connections, let in-flight requests finish, then exit.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    console.log(`${signal} received, shutting down`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
