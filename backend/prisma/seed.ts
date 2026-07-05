/**
 * Seeds the database with a demo user and a starter document so the app
 * can be explored immediately after setup. Safe to re-run: uses upsert.
 *
 * Usage: npm run seed
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const BCRYPT_SALT_ROUNDS = 12;

async function main() {
  const passwordHash = await bcrypt.hash('password123', BCRYPT_SALT_ROUNDS);

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@syncedit.dev' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'demo@syncedit.dev',
      password: passwordHash,
    },
  });

  const existingDoc = await prisma.document.findFirst({
    where: { ownerId: demoUser.id, title: 'Welcome to SyncEdit' },
  });

  if (!existingDoc) {
    const doc = await prisma.document.create({
      data: {
        title: 'Welcome to SyncEdit',
        ownerId: demoUser.id,
        content:
          '# Welcome to SyncEdit\n\nThis is a demo document.\n\n- Try editing this text\n- Open it in two browser tabs to see real-time sync\n- Check out the Share and History buttons in the toolbar\n',
      },
    });

    await prisma.version.create({
      data: { documentId: doc.id, content: doc.content, authorId: demoUser.id, label: 'Seeded' },
    });
  }

  // eslint-disable-next-line no-console
  console.log('✅ Seed complete. Login with demo@syncedit.dev / password123');
}

main()
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
