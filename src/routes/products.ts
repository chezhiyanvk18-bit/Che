import { Router } from 'express';
import { prisma } from '../lib/prisma';

export const productsRouter = Router();

// GET /api/products?type=slug
productsRouter.get('/', async (req, res) => {
  const typeSlug = (req.query.type as string | undefined) ?? undefined;
  const where = typeSlug
    ? { type: { slug: typeSlug } }
    : {};
  const products = await prisma.product.findMany({
    where,
    include: { type: true },
    orderBy: { name: 'asc' },
  });
  res.json({ data: products });
});

// GET /api/products/:slug
productsRouter.get('/:slug', async (req, res) => {
  const { slug } = req.params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: { type: true },
  });
  if (!product) return res.status(404).json({ error: 'Not found' });
  res.json({ data: product });
});
