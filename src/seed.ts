import { prisma } from './lib/prisma';

async function main() {
  // Product types
  const types = [
    { name: 'Cups', slug: 'cups', description: 'Naturally degradable cups' },
    { name: 'Buckets', slug: 'buckets', description: 'Eco-friendly buckets' },
    { name: 'Plates', slug: 'plates', description: 'Biodegradable plates' },
    { name: 'Bowls', slug: 'bowls', description: 'Compostable bowls' },
  ];

  for (const t of types) {
    await prisma.productType.upsert({
      where: { slug: t.slug },
      create: t,
      update: t,
    });
  }

  const cups = await prisma.productType.findUniqueOrThrow({ where: { slug: 'cups' } });
  const buckets = await prisma.productType.findUniqueOrThrow({ where: { slug: 'buckets' } });

  const products = [
    {
      name: 'AgriWaste Cup 250ml',
      slug: 'cup-250ml',
      description: 'Degradable cup made from sugarcane bagasse',
      madeFrom: 'Sugarcane bagasse',
      compostableDays: 90,
      priceCents: 199,
      stock: 100,
      imageUrl: '',
      typeId: cups.id,
    },
    {
      name: 'AgriWaste Cup 350ml',
      slug: 'cup-350ml',
      description: 'Compostable cup made from rice husk',
      madeFrom: 'Rice husk',
      compostableDays: 120,
      priceCents: 249,
      stock: 80,
      imageUrl: '',
      typeId: cups.id,
    },
    {
      name: 'Eco Bucket 5L',
      slug: 'bucket-5l',
      description: 'Durable bucket from agricultural fibers',
      madeFrom: 'Agricultural fiber blend',
      compostableDays: 180,
      priceCents: 1299,
      stock: 30,
      imageUrl: '',
      typeId: buckets.id,
    },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { slug: p.slug },
      create: p,
      update: {
        description: p.description,
        stock: p.stock,
        priceCents: p.priceCents,
        imageUrl: p.imageUrl,
        madeFrom: p.madeFrom,
        compostableDays: p.compostableDays,
        typeId: p.typeId,
      },
    });
  }

  console.log('Seed complete');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
