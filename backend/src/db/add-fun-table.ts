import { sequelize } from '@/config/database';
import { FunProject } from '@/features/fun/funProject.model';

/**
 * Creates the fun_projects table. A plain sync() is CREATE TABLE IF NOT EXISTS: it
 * touches no other table and changes nothing when this one is already there.
 */
async function migrate() {
  await sequelize.authenticate();
  await FunProject.sync();
  console.log(`  fun_projects table ready, ${await FunProject.count()} rows`);
  await sequelize.close();
}

migrate().catch((error) => {
  console.error('  failed:', error.message);
  process.exit(1);
});
