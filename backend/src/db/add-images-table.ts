import { sequelize } from '@/config/database';
import { Image } from '@/features/images/image.model';

/** Creates the images table if it is missing, and touches nothing else. */
async function migrate() {
  await sequelize.authenticate();
  await Image.sync();
  console.log(`  images table ready, ${await Image.count()} rows`);
  await sequelize.close();
}

migrate().catch((error) => {
  console.error('  failed:', error.message);
  process.exit(1);
});
