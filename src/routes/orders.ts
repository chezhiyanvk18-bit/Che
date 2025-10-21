import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { z } from 'zod';

export const ordersRouter = Router();

const orderItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().positive().max(100),
});

const orderSchema = z.object({
  customer: z.object({
    name: z.string().min(1),
    email: z.string().email(),
    phone: z.string().optional(),
    addressLine1: z.string().min(1),
    addressLine2: z.string().optional(),
    city: z.string().min(1),
    state: z.string().optional(),
    postalCode: z.string().min(1),
    country: z.string().min(1),
  }),
  items: z.array(orderItemSchema).min(1),
});

// List all orders (simple admin view)
ordersRouter.get('/', async (_req, res) => {
  const orders = await prisma.order.findMany({
    include: {
      customer: true,
      items: { include: { product: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ data: orders });
});

// Create an order
ordersRouter.post('/', async (req, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid payload', details: parsed.error.flatten() });
  }
  const { customer, items } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Get products used in this order
      const productIds = items.map((i) => i.productId);
      const products = await tx.product.findMany({ where: { id: { in: productIds } } });
      const productById = new Map(products.map((p) => [p.id, p] as const));

      // Validate and compute totals
      let subtotalCents = 0;
      for (const item of items) {
        const product = productById.get(item.productId);
        if (!product) throw new Error(`Product ${item.productId} not found`);
        if (product.stock < item.quantity) throw new Error(`Insufficient stock for ${product.name}`);
        subtotalCents += product.priceCents * item.quantity;
      }

      const taxCents = 0; // can be computed by region
      const shippingCents = 0;
      const totalCents = subtotalCents + taxCents + shippingCents;

      // Upsert customer by email
      const dbCustomer = await tx.customer.upsert({
        where: { email: customer.email },
        update: {
          name: customer.name,
          phone: customer.phone,
          addressLine1: customer.addressLine1,
          addressLine2: customer.addressLine2,
          city: customer.city,
          state: customer.state,
          postalCode: customer.postalCode,
          country: customer.country,
        },
        create: {
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          addressLine1: customer.addressLine1,
          addressLine2: customer.addressLine2,
          city: customer.city,
          state: customer.state,
          postalCode: customer.postalCode,
          country: customer.country,
        },
      });

      // Create order
      const order = await tx.order.create({
        data: {
          customerId: dbCustomer.id,
          subtotalCents,
          taxCents,
          shippingCents,
          totalCents,
          items: {
            create: items.map((i) => {
              const product = productById.get(i.productId)!;
              return {
                productId: i.productId,
                quantity: i.quantity,
                unitPriceCents: product.priceCents,
                lineTotalCents: product.priceCents * i.quantity,
              };
            }),
          },
        },
        include: { items: { include: { product: true } }, customer: true },
      });

      // Decrement stock
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      return order;
    });

    res.status(201).json({ data: result });
  } catch (err: any) {
    console.error('Order creation failed', err);
    res.status(400).json({ error: err?.message ?? 'Order creation failed' });
  }
});
