import { weekdayIndexOf, parseBusinessDate } from "../../common/businessDate";
import { notFound } from "../../common/errors";
import { haversineMeters } from "../../common/geo";
import { DayOfWeek } from "../../generated/prisma/enums";
import type { BeatPlanQuery } from "./beat.schema";
import * as repo from "./beat.repository";

const WEEKDAY_TO_DAY_OF_WEEK: DayOfWeek[] = [
  DayOfWeek.SUNDAY,
  DayOfWeek.MONDAY,
  DayOfWeek.TUESDAY,
  DayOfWeek.WEDNESDAY,
  DayOfWeek.THURSDAY,
  DayOfWeek.FRIDAY,
  DayOfWeek.SATURDAY,
];

function roundDistance(meters: number): number {
  return Math.round(meters * 100) / 100;
}

export async function getBeatPlan(repId: string, query: BeatPlanQuery) {
  const rep = await repo.findSalesRepById(repId);
  if (!rep) {
    throw notFound("Sales representative not found");
  }

  const dayOfWeek = WEEKDAY_TO_DAY_OF_WEEK[weekdayIndexOf(query.date)]!;
  const beat = await repo.findBeatWithOutlets(repId, dayOfWeek);

  const hasCoordinates = query.lat !== undefined && query.lng !== undefined;
  const businessDate = parseBusinessDate(query.date);
  const visits =
    beat && beat.outlets.length > 0
      ? await repo.findVisitedOutletIds(repId, businessDate)
      : [];
  const visitedOutletIds = new Set(visits.map((v) => v.outletId));

  const outlets = (beat?.outlets ?? []).map((outlet) => {
    const lat = Number(outlet.lat);
    const lng = Number(outlet.lng);
    return {
      id: outlet.id,
      name: outlet.name,
      lat,
      lng,
      distance_meters: hasCoordinates
        ? roundDistance(haversineMeters(query.lat!, query.lng!, lat, lng))
        : null,
      visited_today: visitedOutletIds.has(outlet.id),
    };
  });

  outlets.sort((a, b) => {
    if (hasCoordinates) {
      const diff = a.distance_meters! - b.distance_meters!;
      if (diff !== 0) return diff;
    }
    if (a.id < b.id) return -1;
    if (a.id > b.id) return 1;
    return 0;
  });

  return {
    rep: { id: rep.id, name: rep.name },
    date: query.date,
    day_of_week: dayOfWeek,
    beat: beat
      ? { id: beat.id, name: beat.name, day_of_week: beat.dayOfWeek }
      : null,
    outlets,
  };
}
