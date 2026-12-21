import { PrismaClient } from '@prisma/client';
import { readFile } from 'node:fs/promises';

type Entry = { code: string; name: string };
type Row = { province: Entry; canton: Entry; district: Entry };

function readEntry(value: unknown, pattern: RegExp): Entry {
  if (
    !value ||
    typeof value !== 'object' ||
    !('code' in value) ||
    typeof value.code !== 'string' ||
    !pattern.test(value.code) ||
    !('name' in value) ||
    typeof value.name !== 'string' ||
    !value.name.trim()
  ) {
    throw new Error('Invalid territorial entry');
  }
  return { code: value.code, name: value.name.trim() };
}

export function readCatalog(value: unknown): Row[] {
  if (!Array.isArray(value)) throw new Error('Invalid catalog');
  const provinces = new Map<string, string>();
  const cantons = new Map<string, string>();
  const districts = new Set<string>();
  const rows = value.map((row: unknown) => {
    if (
      !row ||
      typeof row !== 'object' ||
      !('province' in row) ||
      !('canton' in row) ||
      !('district' in row)
    )
      throw new Error('Invalid catalog row');
    const province = readEntry(row.province, /^[1-7]$/);
    const canton = readEntry(row.canton, /^[1-7](?!00)\d{2}$/);
    const district = readEntry(row.district, /^[1-7](?!00)\d{2}(?!00)\d{2}$/);
    if (
      !canton.code.startsWith(province.code) ||
      !district.code.startsWith(canton.code) ||
      districts.has(district.code) ||
      (provinces.has(province.code) &&
        provinces.get(province.code) !== province.name) ||
      (cantons.has(canton.code) && cantons.get(canton.code) !== canton.name)
    ) {
      throw new Error('Inconsistent territorial hierarchy');
    }
    provinces.set(province.code, province.name);
    cantons.set(canton.code, canton.name);
    districts.add(district.code);
    return { province, canton, district };
  });
  if (provinces.size !== 7 || cantons.size !== 84 || districts.size !== 494) {
    throw new Error('Unexpected coverage for DTA 2026');
  }
  return rows;
}

export async function seedLocations(prisma: PrismaClient, rows: Row[]) {
  await prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(20261208, 1)`;
      const provinces = new Map<string, number>();
      const cantons = new Map<string, number>();
      for (const row of rows) {
        const { province, canton, district } = row;
        let provinceId = provinces.get(province.code);
        if (!provinceId) {
          const saved = await tx.province.upsert({
            where: { code: province.code },
            create: province,
            update: { name: province.name },
            select: { id: true },
          });
          provinceId = saved.id;
          provinces.set(province.code, provinceId);
        }
        let cantonId = cantons.get(canton.code);
        if (!cantonId) {
          const saved = await tx.canton.upsert({
            where: { code: canton.code },
            create: { ...canton, provinceId },
            update: { name: canton.name, provinceId },
            select: { id: true },
          });
          cantonId = saved.id;
          cantons.set(canton.code, cantonId);
        }
        await tx.district.upsert({
          where: { code: district.code },
          create: { ...district, cantonId },
          update: { name: district.name, cantonId },
        });
      }
    },
    { timeout: 60_000 },
  );
}

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error('Pass the verified DTA 2026 catalog path');
  const rows = readCatalog(JSON.parse(await readFile(file, 'utf8')));
  const prisma = new PrismaClient();
  try {
    await seedLocations(prisma, rows);
    console.log('Territorial catalog imported.');
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  void main().catch(() => {
    console.error(
      'Catalog import failed. Review the input format, coverage and database connection.',
    );
    process.exitCode = 1;
  });
}
