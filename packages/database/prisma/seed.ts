import { PrismaClient, GlobalRole, PartyVisibility } from '@prisma/client';

const prisma = new PrismaClient();

/** Deterministic dev seed: an admin, a couple members, a demo stream + party. */
async function main() {
  const admin = await prisma.user.upsert({
    where: { username: 'partydeck_admin' },
    update: {},
    create: {
      username: 'partydeck_admin',
      email: 'admin@partydeck.dev',
      displayName: 'PartyDeck Admin',
      role: GlobalRole.ADMIN,
      stats: { create: {} },
    },
  });

  const nova = await prisma.user.upsert({
    where: { username: 'nova' },
    update: {},
    create: { username: 'nova', displayName: 'Nova', role: GlobalRole.MEMBER, stats: { create: {} } },
  });

  const stream = await prisma.stream.upsert({
    where: { channelLogin: 'esl_csgo' },
    update: { isLive: true, viewerCount: 48213 },
    create: {
      twitchUserId: '30234988',
      channelLogin: 'esl_csgo',
      title: 'IEM Cologne — Grand Final',
      category: 'Counter-Strike 2',
      language: 'en',
      viewerCount: 48213,
      isLive: true,
      startedAt: new Date(),
    },
  });

  await prisma.party.upsert({
    where: { code: 'DEMO01' },
    update: {},
    create: {
      code: 'DEMO01',
      name: 'IEM Cologne Grand Final Watch',
      description: 'Team review + live reactions. Grab a seat.',
      visibility: PartyVisibility.PUBLIC,
      game: 'Counter-Strike 2',
      language: 'en',
      maxUsers: 100,
      hostId: admin.id,
      streamId: stream.id,
      members: {
        create: [
          { userId: admin.id, role: 'HOST' },
          { userId: nova.id, role: 'MEMBER' },
        ],
      },
    },
  });

  const achievements = [
    { key: 'FIRST_PARTY', name: 'First Watch', description: 'Joined your first party', points: 10 },
    { key: 'HOST_HERO', name: 'Host Hero', description: 'Hosted 10 parties', points: 50 },
    { key: 'NIGHT_OWL', name: 'Night Owl', description: 'Watched past 2am', points: 20 },
  ];
  for (const a of achievements) {
    await prisma.achievement.upsert({ where: { key: a.key }, update: {}, create: a });
  }

  console.log('✔ Seed complete');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
