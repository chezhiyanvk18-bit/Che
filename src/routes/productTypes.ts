import { Router } from 'express';
import { prisma } from '../lib/prisma';

export const productTypesRouter = Router();

productTypesRouter.get('/', async (_req, res) => {
  const types = await prisma.productType.findMany({ orderBy: { name: 'asc' } });
  res.json({ data: types });
});
