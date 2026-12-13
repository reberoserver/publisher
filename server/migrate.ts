import 'dotenv/config';
import { getDb } from './db.ts';

async function main() {
  // This command is the explicit, operator-controlled migration entry point.
  const db = await getDb({ runMigrationsOnInit: true });
  console.log(`Migrations verified and applied successfully using ${db.dialect} dialect.`);
  await db.close();
}

main().catch((err) => {
  console.error('Migration failed:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
