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
