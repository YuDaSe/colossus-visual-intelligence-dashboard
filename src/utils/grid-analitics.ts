import { TradeSetupAdviceCorridor } from "@/app/data/database/db-services/grid-setup-advice.service";
import { max, min } from "lodash";

export interface GridBetAnalytics {
  winByTp: number;
  wins: number;
  loses: number;
  liquidation: number;
  total: number;
}

export interface GridAnalyticsTotal {
  liquidations: number;
  wins: number;
  total: number;
  rate: number;
  liquidationRate: number;
}

const emptyGridBetAnalytics = (): GridBetAnalytics => ({
  winByTp: 0,
  wins: 0,
  loses: 0,
  liquidation: 0,
  total: 0,
});

export const calculateShortBets = (
  corridors: TradeSetupAdviceCorridor[],
  dropPercentages: number[] = [],
): GridBetAnalytics =>
  corridors.reduce((acc, corridor) => {
    const firstCandle = corridor.candles[0];
    const lastCandle = corridor.candles[corridor.candles.length - 1];

    if (!firstCandle || !lastCandle) return acc;

    const lowest = min(corridor.candles.map((candle) => candle.low))!;
    const apexPriceDropPercent =
      ((firstCandle.close - lowest) / firstCandle.close) * 100;

    if (apexPriceDropPercent > 4) {
      acc.winByTp++;
      acc.wins++;
      acc.total++;
      return acc;
    }

    if (firstCandle.open > lastCandle.close) {
      acc.wins++;
    } else {
      dropPercentages.push(
        ((firstCandle.close - lastCandle.close) / firstCandle.close) * 100,
      );
      acc.loses++;
    }

    if (corridor.hightBoundaryPrice < lastCandle.high) acc.liquidation++;

    acc.total++;

    return acc;
  }, emptyGridBetAnalytics());

export const calculateLongBets = (
  corridors: TradeSetupAdviceCorridor[],
  dropPercentages: number[] = [],
): GridBetAnalytics =>
  corridors.reduce((acc, corridor) => {
    const firstCandle = corridor.candles[0];
    const lastCandle = corridor.candles[corridor.candles.length - 1];

    if (!firstCandle || !lastCandle) return acc;

    const highest = max(corridor.candles.map((candle) => candle.high))!;
    const apexPriceGrowPercent =
      ((highest - firstCandle.close) / firstCandle.close) * 100;

    if (apexPriceGrowPercent > 4) {
      acc.winByTp++;
      acc.wins++;
      acc.total++;
      return acc;
    }

    if (firstCandle.open < lastCandle.close) {
      acc.wins++;
    } else {
      dropPercentages.push(
        ((firstCandle.close - lastCandle.close) / firstCandle.close) * 100,
      );
      acc.loses++;
    }

    if (corridor.lowBoundaryPrice > lastCandle.low) acc.liquidation++;

    acc.total++;

    return acc;
  }, emptyGridBetAnalytics());

export const calculateGridAnalytics = (
  longCorridors: TradeSetupAdviceCorridor[],
  shortCorridors: TradeSetupAdviceCorridor[],
) => {
  const dropPercentage: number[] = [];
  const shortBets = calculateShortBets(shortCorridors, dropPercentage);
  const longBets = calculateLongBets(longCorridors, dropPercentage);
  const totalBets = longBets.total + shortBets.total;
  const total: GridAnalyticsTotal = {
    liquidations: longBets.liquidation + shortBets.liquidation,
    wins: longBets.wins + shortBets.wins,
    total: totalBets,
    rate: ((longBets.wins + shortBets.wins) / totalBets) * 100,
    liquidationRate:
      ((longBets.liquidation + shortBets.liquidation) / totalBets) * 100,
  };

  return { longBets, shortBets, total, dropPercentage };
};
