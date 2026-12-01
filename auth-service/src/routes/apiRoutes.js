import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../utils/asyncHandler.js';
import { execute, queryAll, queryOne } from '../db/database.js';

const simulateSchema = z.object({
  product_id: z.string().min(1),
  amount: z.number().positive(),
  months: z.number().int().positive(),
});

const simulationCreateSchema = z.object({
  name: z.string().min(1).max(120),
  product_id: z.string().optional().nullable(),
  product_name: z.string().optional().nullable(),
  product_type: z.string().optional().nullable(),
  issuer: z.string().optional().nullable(),
  amount: z.number().positive(),
  months: z.number().int().positive(),
  gross_value: z.number().optional().nullable(),
  net_value: z.number().optional().nullable(),
  ir_amount: z.number().optional().nullable(),
  b3_fee: z.number().optional().nullable(),
  is_tax_exempt: z.boolean().optional().default(false),
  result_json: z.any().optional().nullable(),
  photo_data: z.string().optional().nullable(),
  is_favorite: z.boolean().optional().default(false),
});

const simulationUpdateSchema = simulationCreateSchema.partial();

function mapSimulation(row) {
  if (!row) return null;
  let result = null;
  try { result = row.result_json ? JSON.parse(row.result_json) : null; } catch { result = null; }
  return {
    ...row,
    is_tax_exempt: !!row.is_tax_exempt,
    is_favorite: !!row.is_favorite,
    result_json: result,
  };
}

export function createApiRoutes(financialDataClient) {
  const router = Router();

  router.get('/products', asyncHandler(async (_req, res) => {
    const products = await financialDataClient.listProducts();
    res.json(products);
  }));

  router.post('/simulate', asyncHandler(async (req, res) => {
    const body = simulateSchema.parse(req.body);
    const result = await financialDataClient.simulate(body);
    res.json(result);
  }));

  // Simulations CRUD
  router.get('/simulations', asyncHandler(async (req, res) => {
    const userId = req.user.sub;
    const rows = queryAll(
      'SELECT * FROM simulations WHERE user_id = ? ORDER BY is_favorite DESC, datetime(updated_at) DESC, id DESC',
      [userId]
    );
    res.json(rows.map(mapSimulation));
  }));

  router.post('/simulations', asyncHandler(async (req, res) => {
    const userId = req.user.sub;
    const body = simulationCreateSchema.parse(req.body);
    const resultJson = body.result_json ? JSON.stringify(body.result_json) : null;
    execute(
      `INSERT INTO simulations
       (user_id, name, product_id, product_name, product_type, issuer, amount, months, gross_value, net_value, ir_amount, b3_fee, is_tax_exempt, result_json, photo_data, is_favorite, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
      [
        userId,
        body.name,
        body.product_id ?? null,
        body.product_name ?? null,
        body.product_type ?? null,
        body.issuer ?? null,
        body.amount,
        body.months,
        body.gross_value ?? null,
        body.net_value ?? null,
        body.ir_amount ?? null,
        body.b3_fee ?? null,
        body.is_tax_exempt ? 1 : 0,
        resultJson,
        body.photo_data ?? null,
        body.is_favorite ? 1 : 0,
      ]
    );
    const row = queryOne('SELECT * FROM simulations WHERE user_id = ? ORDER BY id DESC LIMIT 1', [userId]);
    res.status(201).json(mapSimulation(row));
  }));

  router.put('/simulations/:id', asyncHandler(async (req, res) => {
    const userId = req.user.sub;
    const id = Number(req.params.id);
    const existing = queryOne('SELECT * FROM simulations WHERE id = ? AND user_id = ?', [id, userId]);
    if (!existing) return res.status(404).json({ error: 'Simulação não encontrada.' });
    const body = simulationUpdateSchema.parse(req.body);

    const merged = {
      name: body.name ?? existing.name,
      product_id: body.product_id !== undefined ? body.product_id : existing.product_id,
      product_name: body.product_name !== undefined ? body.product_name : existing.product_name,
      product_type: body.product_type !== undefined ? body.product_type : existing.product_type,
      issuer: body.issuer !== undefined ? body.issuer : existing.issuer,
      amount: body.amount ?? existing.amount,
      months: body.months ?? existing.months,
      gross_value: body.gross_value !== undefined ? body.gross_value : existing.gross_value,
      net_value: body.net_value !== undefined ? body.net_value : existing.net_value,
      ir_amount: body.ir_amount !== undefined ? body.ir_amount : existing.ir_amount,
      b3_fee: body.b3_fee !== undefined ? body.b3_fee : existing.b3_fee,
      is_tax_exempt: body.is_tax_exempt !== undefined ? (body.is_tax_exempt ? 1 : 0) : existing.is_tax_exempt,
      result_json: body.result_json !== undefined ? (body.result_json ? JSON.stringify(body.result_json) : null) : existing.result_json,
      photo_data: body.photo_data !== undefined ? body.photo_data : existing.photo_data,
      is_favorite: body.is_favorite !== undefined ? (body.is_favorite ? 1 : 0) : existing.is_favorite,
    };

    execute(
      `UPDATE simulations SET
        name=?, product_id=?, product_name=?, product_type=?, issuer=?, amount=?, months=?,
        gross_value=?, net_value=?, ir_amount=?, b3_fee=?, is_tax_exempt=?, result_json=?, photo_data=?, is_favorite=?,
        updated_at=datetime('now')
       WHERE id=? AND user_id=?`,
      [
        merged.name, merged.product_id, merged.product_name, merged.product_type, merged.issuer,
        merged.amount, merged.months, merged.gross_value, merged.net_value, merged.ir_amount, merged.b3_fee,
        merged.is_tax_exempt, merged.result_json, merged.photo_data, merged.is_favorite,
        id, userId,
      ]
    );
    const row = queryOne('SELECT * FROM simulations WHERE id = ? AND user_id = ?', [id, userId]);
    res.json(mapSimulation(row));
  }));

  router.patch('/simulations/:id/favorite', asyncHandler(async (req, res) => {
    const userId = req.user.sub;
    const id = Number(req.params.id);
    const existing = queryOne('SELECT * FROM simulations WHERE id = ? AND user_id = ?', [id, userId]);
    if (!existing) return res.status(404).json({ error: 'Simulação não encontrada.' });
    const next = existing.is_favorite ? 0 : 1;
    execute('UPDATE simulations SET is_favorite=?, updated_at=datetime(\'now\') WHERE id=? AND user_id=?', [next, id, userId]);
    const row = queryOne('SELECT * FROM simulations WHERE id = ? AND user_id = ?', [id, userId]);
    res.json(mapSimulation(row));
  }));

  router.delete('/simulations/:id', asyncHandler(async (req, res) => {
    const userId = req.user.sub;
    const id = Number(req.params.id);
    const existing = queryOne('SELECT * FROM simulations WHERE id = ? AND user_id = ?', [id, userId]);
    if (!existing) return res.status(404).json({ error: 'Simulação não encontrada.' });
    execute('DELETE FROM simulations WHERE id = ? AND user_id = ?', [id, userId]);
    res.status(204).send();
  }));

  router.post('/simulations/parse-photo', asyncHandler(async (req, res) => {
    const schema = z.object({ imageData: z.string().min(10) });
    const { imageData } = schema.parse(req.body);
    // Basic implementation: accept photo and return no extracted fields.
    // The frontend attaches the photo and lets the user fill/confirm the simulation.
    // If a vision extraction service is configured in the future, plug it here.
    res.json({
      ok: true,
      extracted: null,
      photo_data: imageData,
      message: 'Foto recebida. Preencha os dados da simulação para salvar.',
    });
  }));

  return router;
}
