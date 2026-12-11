import * as repo from "./catalog.repository";

export async function listDistributors() {
  const distributors = await repo.listDistributors();
  return {
    distributors: distributors.map((d) => ({
      id: d.id,
      name: d.name,
      region_code: d.regionCode,
      created_at: d.createdAt.toISOString(),
    })),
  };
}

export async function listReps() {
  const reps = await repo.listSalesReps();
  return {
    reps: reps.map((rep) => ({
      id: rep.id,
      name: rep.name,
      phone: rep.phone,
      distributor_id: rep.distributorId,
    })),
  };
}

export async function listProducts() {
  const products = await repo.listProducts();
  return {
    products: products.map((product) => ({
      id: product.id,
      sku_code: product.skuCode,
      name: product.name,
      unit_price: product.unitPrice.toFixed(2),
      stock_qty: product.stockQty,
      distributor_id: product.distributorId,
    })),
  };
}

export async function listOutlets() {
  const outlets = await repo.listOutlets();
  return {
    outlets: outlets.map((outlet) => ({
      id: outlet.id,
      name: outlet.name,
      lat: Number(outlet.lat),
      lng: Number(outlet.lng),
      credit_limit: outlet.creditLimit.toFixed(2),
      current_due: outlet.currentDue.toFixed(2),
      beat: {
        id: outlet.beat.id,
        name: outlet.beat.name,
        day_of_week: outlet.beat.dayOfWeek,
        sales_rep_id: outlet.beat.salesRepId,
      },
    })),
  };
}
