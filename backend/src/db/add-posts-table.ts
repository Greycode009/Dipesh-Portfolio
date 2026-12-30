import { sequelize } from '@/config/database';
import { Post } from '@/features/posts/post.model';

/**
 * Creates the posts table. A plain sync() is CREATE TABLE IF NOT EXISTS: it
 * touches no other table and changes nothing when this one is already there.
 */
async function migrate() {
  await sequelize.authenticate();
  await Post.sync();
  console.log(`  posts table ready, ${await Post.count()} rows`);
  await sequelize.close();
}

migrate().catch((error) => {
  console.error('  failed:', error.message);
  process.exit(1);
});
