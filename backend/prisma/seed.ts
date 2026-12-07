/**
 * Database seed script for initial Hotel PMS staff accounts.
 * Creates: 1 SUPER_ADMIN, 1 MANAGER, 2 RECEPTIONISTs, 2 HOUSEKEEPERs, and 1 ACCOUNTANT.
 * All credentials are loaded strictly from environment variables (no hardcoded real passwords).
 */
import 'dotenv/config';
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const BCRYPT_ROUNDS = 12;

interface SeedAccountInput {
  fullNameEnv: string;
  defaultName: string;
  emailEnv: string;
  passwordEnv: string;
  phoneEnv: string;
  role: Role;
}

const SEED_ACCOUNTS: SeedAccountInput[] = [
  {
    fullNameEnv: 'SEED_SUPER_ADMIN_NAME',
    defaultName: 'System Super Admin',
    emailEnv: 'SEED_SUPER_ADMIN_EMAIL',
    passwordEnv: 'SEED_SUPER_ADMIN_PASSWORD',
    phoneEnv: 'SEED_SUPER_ADMIN_PHONE',
    role: Role.SUPER_ADMIN,
  },
  {
    fullNameEnv: 'SEED_MANAGER_NAME',
    defaultName: 'Operations Manager',
    emailEnv: 'SEED_MANAGER_EMAIL',
    passwordEnv: 'SEED_MANAGER_PASSWORD',
    phoneEnv: 'SEED_MANAGER_PHONE',
    role: Role.MANAGER,
  },
  {
    fullNameEnv: 'SEED_RECEPTIONIST_1_NAME',
    defaultName: 'Front Desk Receptionist 1',
    emailEnv: 'SEED_RECEPTIONIST_1_EMAIL',
    passwordEnv: 'SEED_RECEPTIONIST_1_PASSWORD',
    phoneEnv: 'SEED_RECEPTIONIST_1_PHONE',
    role: Role.RECEPTIONIST,
  },
  {
    fullNameEnv: 'SEED_RECEPTIONIST_2_NAME',
    defaultName: 'Front Desk Receptionist 2',
    emailEnv: 'SEED_RECEPTIONIST_2_EMAIL',
    passwordEnv: 'SEED_RECEPTIONIST_2_PASSWORD',
    phoneEnv: 'SEED_RECEPTIONIST_2_PHONE',
    role: Role.RECEPTIONIST,
  },
  {
    fullNameEnv: 'SEED_HOUSEKEEPER_1_NAME',
    defaultName: 'Housekeeping Staff 1',
    emailEnv: 'SEED_HOUSEKEEPER_1_EMAIL',
    passwordEnv: 'SEED_HOUSEKEEPER_1_PASSWORD',
    phoneEnv: 'SEED_HOUSEKEEPER_1_PHONE',
    role: Role.HOUSEKEEPER,
  },
  {
    fullNameEnv: 'SEED_HOUSEKEEPER_2_NAME',
    defaultName: 'Housekeeping Staff 2',
    emailEnv: 'SEED_HOUSEKEEPER_2_EMAIL',
    passwordEnv: 'SEED_HOUSEKEEPER_2_PASSWORD',
    phoneEnv: 'SEED_HOUSEKEEPER_2_PHONE',
    role: Role.HOUSEKEEPER,
  },
  {
    fullNameEnv: 'SEED_ACCOUNTANT_NAME',
    defaultName: 'Hotel Accountant',
    emailEnv: 'SEED_ACCOUNTANT_EMAIL',
    passwordEnv: 'SEED_ACCOUNTANT_PASSWORD',
    phoneEnv: 'SEED_ACCOUNTANT_PHONE',
    role: Role.ACCOUNTANT,
  },
];

function getRequiredEnv(key: string): string {
  const value = process.env[key]?.trim();
  if (!value) {
    throw new Error(
      `Missing required environment variable "${key}" for database seeding.`
    );
  }
  return value;
}

async function main(): Promise<void> {
  console.log('Starting Hotel PMS database seed...');

  for (const account of SEED_ACCOUNTS) {
    const email = getRequiredEnv(account.emailEnv).toLowerCase();
    const rawPassword = getRequiredEnv(account.passwordEnv);
    const fullName = process.env[account.fullNameEnv]?.trim() || account.defaultName;
    const phone = process.env[account.phoneEnv]?.trim() || null;

    const passwordHash = await bcrypt.hash(rawPassword, BCRYPT_ROUNDS);

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        fullName,
        phone,
        role: account.role,
        isActive: true,
        passwordHash,
      },
      create: {
        fullName,
        email,
        phone,
        role: account.role,
        isActive: true,
        passwordHash,
      },
      select: {
        id: true,
        email: true,
        role: true,
      },
    });

    console.log(`Seeded ${user.role}: ${user.email} (${user.id})`);
  }

  console.log('Hotel PMS seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
