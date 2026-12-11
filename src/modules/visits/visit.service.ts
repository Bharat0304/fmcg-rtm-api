import { Prisma } from "../../generated/prisma/client";
import { env } from "../../config/env";
import { businessDateForInstant, parseBusinessDate } from "../../common/businessDate";
import { AppError, conflict, forbidden, notFound } from "../../common/errors";
import { haversineMeters } from "../../common/geo";
import {
  findOutletById,
  findSalesRepById,
} from "../../repositories/reference.repository";
import type { CheckInBody, ListVisitsQuery } from "./visit.schema";
import { createVisit, findVisits } from "./visit.repository";

const CHECK_IN_RADIUS_METERS = 500;

function roundToMillimetres(meters: number): number {
  return Math.round(meters * 1000) / 1000;
}

function toDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function checkIn(body: CheckInBody) {
  const rep = await findSalesRepById(body.sales_rep_id);
  if (!rep) {
    throw notFound("Sales representative not found");
  }

  const outlet = await findOutletById(body.outlet_id);
  if (!outlet) {
    throw notFound("Outlet not found");
  }

  if (outlet.beat.salesRepId !== rep.id) {
    throw forbidden(
      "Sales representative is not assigned to this outlet",
      "OUTLET_NOT_ASSIGNED",
    );
  }

  const distanceMeters = roundToMillimetres(
    haversineMeters(body.lat, body.lng, Number(outlet.lat), Number(outlet.lng)),
  );

  if (distanceMeters > CHECK_IN_RADIUS_METERS) {
    throw new AppError(
      403,
      "OUTSIDE_GEOFENCE",
      `Check-in rejected: outlet is ${distanceMeters.toFixed(1)}m away (maximum ${CHECK_IN_RADIUS_METERS}m)`,
    );
  }

  const now = new Date();
  const businessDate = businessDateForInstant(now, env.BUSINESS_TIMEZONE);

  try {
    const visit = await createVisit({
      salesRepId: rep.id,
      outletId: outlet.id,
      lat: body.lat,
      lng: body.lng,
      distanceMeters,
      businessDate,
    });

    return {
      visit: {
        id: visit.id,
        sales_rep_id: visit.salesRepId,
        outlet_id: visit.outletId,
        distance_meters: Number(visit.distanceMeters),
        business_date: toDateOnly(visit.businessDate),
        checked_in_at: visit.checkedInAt.toISOString(),
      },
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw conflict(
        "Check-in already recorded for this representative, outlet and business date",
        "DUPLICATE_CHECK_IN",
      );
    }
    throw error;
  }
}

export async function listVisits(query: ListVisitsQuery) {
  const visits = await findVisits({
    salesRepId: query.sales_rep_id,
    outletId: query.outlet_id,
    businessDate: query.business_date ? parseBusinessDate(query.business_date) : undefined,
  });

  return {
    visits: visits.map((visit) => ({
      id: visit.id,
      sales_rep_id: visit.salesRepId,
      outlet_id: visit.outletId,
      lat: Number(visit.lat),
      lng: Number(visit.lng),
      distance_meters: Number(visit.distanceMeters),
      business_date: visit.businessDate.toISOString().slice(0, 10),
      checked_in_at: visit.checkedInAt.toISOString(),
    })),
  };
}
