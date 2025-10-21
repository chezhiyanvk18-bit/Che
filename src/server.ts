import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

import { productTypesRouter } from './routes/productTypes';
import { productsRouter } from './routes/products';
import { ordersRouter } from './routes/orders';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'eco-store', version: '1.0.0' });
});

app.use('/api/types', productTypesRouter);
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);

const staticDir = path.resolve(__dirname, '../public');
app.use(express.static(staticDir));

app.get('/', (_req, res) => {
  res.sendFile(path.join(staticDir, 'index.html'));
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Eco Store server running on http://localhost:${PORT}`);
});
