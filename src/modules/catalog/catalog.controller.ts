import type { Request, Response } from "express";
import { listDistributors, listOutlets, listProducts, listReps } from "./catalog.service";

export async function listDistributorsHandler(_req: Request, res: Response): Promise<void> {
  res.json(await listDistributors());
}

export async function listRepsHandler(_req: Request, res: Response): Promise<void> {
  res.json(await listReps());
}

export async function listProductsHandler(_req: Request, res: Response): Promise<void> {
  res.json(await listProducts());
}

export async function listOutletsHandler(_req: Request, res: Response): Promise<void> {
  res.json(await listOutlets());
}
