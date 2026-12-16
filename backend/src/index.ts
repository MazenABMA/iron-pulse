import { env } from './config/env';
import { prisma } from './config/prisma';
import { createApp } from './app';
import { getSettings } from './services/settingsService';

async function main() {
  await prisma.$connect();
  await getSettings(); // make sure the settings row exists
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`IRON PULSE API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });
  const shutdown = async () => {
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
