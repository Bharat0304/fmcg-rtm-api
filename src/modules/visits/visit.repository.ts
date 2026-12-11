import { prisma } from "../../lib/prisma";

export function createVisit(data: {
  salesRepId: string;
  outletId: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  businessDate: Date;
}) {
  return prisma.visit.create({
    data: {
      salesRepId: data.salesRepId,
      outletId: data.outletId,
      lat: data.lat,
      lng: data.lng,
      distanceMeters: data.distanceMeters,
      businessDate: data.businessDate,
    },
    select: {
      id: true,
      salesRepId: true,
      outletId: true,
      lat: true,
      lng: true,
      distanceMeters: true,
      businessDate: true,
      checkedInAt: true,
    },
  });
}

export function findVisits(filters: {
  salesRepId?: string;
  outletId?: string;
  businessDate?: Date;
}) {
  return prisma.visit.findMany({
    where: {
      ...(filters.salesRepId ? { salesRepId: filters.salesRepId } : {}),
      ...(filters.outletId ? { outletId: filters.outletId } : {}),
      ...(filters.businessDate ? { businessDate: filters.businessDate } : {}),
    },
    orderBy: { checkedInAt: "desc" },
    take: 200,
  });
}
