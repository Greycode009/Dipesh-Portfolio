import { sequelize } from '@/config/database';
import { ContactMessage } from '@/features/messages/contactMessage.model';

/**
 * Creates the contact_messages table. A plain sync() is CREATE TABLE IF NOT EXISTS: it
 * touches no other table and changes nothing when this one is already there.
 */
async function migrate() {
  await sequelize.authenticate();
  await ContactMessage.sync();
  console.log(`  contact_messages table ready, ${await ContactMessage.count()} rows`);
  await sequelize.close();
}

migrate().catch((error) => {
  console.error('  failed:', error.message);
  process.exit(1);
});
