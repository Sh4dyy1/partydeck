import { Test } from '@nestjs/testing';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { PartyVisibility } from '@partydeck/database';
import { PartiesService } from './parties.service';
import { PrismaService } from '../prisma/prisma.service';

describe('PartiesService', () => {
  let service: PartiesService;
  // Loosely-typed mock: PrismaClient exposes model delegates as read-only
  // getters, so we use `any` to keep the test setup ergonomic.
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      party: {
        create: jest.fn().mockResolvedValue({ id: 'p1', code: 'ABC123' }),
        findUnique: jest.fn(),
      },
      stream: { upsert: jest.fn() },
      partyMember: { findUnique: jest.fn() },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [PartiesService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = moduleRef.get(PartiesService);
  });

  it('rejects password parties created without a password', async () => {
    await expect(
      service.create('u1', { name: 'Test', visibility: PartyVisibility.PASSWORD } as any),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('creates a public party with a generated join code', async () => {
    const party = await service.create('u1', {
      name: 'Public Watch',
      visibility: PartyVisibility.PUBLIC,
    } as any);
    expect(party.code).toBe('ABC123');
    expect(prisma.party!.create).toHaveBeenCalled();
  });

  it('blocks a non-member from mod actions', async () => {
    prisma.party.findUnique.mockResolvedValue({ id: 'p1' });
    prisma.partyMember.findUnique.mockResolvedValue(null);
    await expect(service.kick('intruder', 'ABC123', 'victim')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
