import { sequelize } from '@/config/database';
import { BannedWord } from '@/features/chat/bannedWord.model';

/**
 * Creates the banned_words table. A plain sync() is CREATE TABLE IF NOT EXISTS: it
 * touches no other table and changes nothing when this one is already there.
 */
async function migrate() {
  await sequelize.authenticate();
  await BannedWord.sync();
  console.log(`  banned_words table ready, ${await BannedWord.count()} rows`);
  await sequelize.close();
}

migrate().catch((error) => {
  console.error('  failed:', error.message);
  process.exit(1);
});
