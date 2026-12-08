export * from '../scripts/seed-clinical-lot5';
import { main } from '../scripts/seed-clinical-lot5';

if (process.argv[1] && process.argv[1].includes('seed-clinical-lot5')) {
  main().catch((e) => {
    console.error('Erreur lors du seed Prisma Lot 5 :', e);
    process.exit(1);
  });
}
