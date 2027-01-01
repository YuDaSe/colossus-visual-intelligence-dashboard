import { OhlcData, UTCTimestamp } from "lightweight-charts";
import { TCandleStick } from "../app/data/database/schemas/candle-stick";
import { TGridSetupAdvice } from "../app/data/database/schemas/grid-setup-advice";
import { RectangleMarker } from "../app/components/ColossusChart/primitives/RectangleSeriesPrimitive";
import { NewsSentiment } from "../app/data/database/db-services/news-aggregation-service";
import {
  CANDLE_INTERVALS,
  CANDLE_INTERVALS_SECONDS,
  SENTIMENTS,
  CHART_COLORS,
} from "../constants";

export function mapCandlesToOhlc(candles: TCandleStick[]): OhlcData[] {
  return candles.map((candle: TCandleStick) => {
    return {
      time: getChartTime(candle.openTime),
      open: parseFloat(candle.openPrice),
      high: parseFloat(candle.highPrice),
      low: parseFloat(candle.lowPrice),
      close: parseFloat(candle.closePrice),
    };
  });
}

export function mapGridSetupAdvicesToChart(
  gridSetupAdvices: TGridSetupAdvice[],
) {
  return gridSetupAdvices.map((advice, index) => {
    const nextAdvice = gridSetupAdvices[index + 1];
    
    const gridSettings =
      advice.canGoShortRecommendationFrom1to10 > 7
        ? advice.shortGridSettings
        : advice.longGridSettings;

    return {
      adviceId: advice._id.toString(),
      hightBoundaryPrice: Number(gridSettings?.hightBoundaryPrice) || 0,
      lowBoundaryPrice: Number(gridSettings?.lowBoundaryPrice) || 0,
      numGrids: Number(gridSettings?.numberOfGridLevels) || 0,
      startTime: getChartTime(advice.createdAt),
      endTime: nextAdvice
        ? getChartTime(nextAdvice.createdAt)
        : getChartTime(
            advice.createdAt.getTime() +
              CANDLE_INTERVALS_SECONDS[CANDLE_INTERVALS.FOUR_HOURS] * 1000,
          ),
      sentiment:
        advice.canGoShortRecommendationFrom1to10 > 7
          ? SENTIMENTS.BEARISH
          : advice.canGoLongRecommendationFrom1to10 > 7
            ? SENTIMENTS.BULLISH
            : SENTIMENTS.NEUTRAL,
    };
  });
}

export const getChartTime = (time: Date | number): UTCTimestamp => {
  const date = new Date(time);

  return (date.getTime() / 1000) as UTCTimestamp;
};

/**
 * Maps news sentiment data to rectangle markers for chart visualization
 */
export function mapNewsSentimentsToRectangleMarkers(
  newsSentiments: NewsSentiment[],
  priceRange: { lowestPrice: number; highestPrice: number },
): RectangleMarker[] {
  return newsSentiments.map((sentiment: NewsSentiment) => {
    const color =
      CHART_COLORS.sentimentMarkers[sentiment.sentiment] ||
      CHART_COLORS.sentimentMarkers[SENTIMENTS.NEUTRAL];

    return {
      p1: {
        time: getChartTime(sentiment.timeRange.start),
        price: priceRange.lowestPrice,
      },
      p2: {
        time: getChartTime(sentiment.timeRange.end),
        price: priceRange.highestPrice,
      },
      color,
    };
  });
}

/**
 * Maps trade setup advice data to rectangle markers for chart visualization
 */
export function mapTradeAdviceToRectangleMarkers(
  gridSetupAdvices: Array<{
    adviceId?: string;
    hightBoundaryPrice: number;
    lowBoundaryPrice: number;
    startTime: number;
    endTime: number;
    sentiment: string;
  }>,
  colors?: {
    [SENTIMENTS.BULLISH]?: string;
    [SENTIMENTS.NEUTRAL]?: string;
    [SENTIMENTS.BEARISH]?: string;
  },
): RectangleMarker[] {
  const mergedColors = {
    ...CHART_COLORS.tradeAdviceMarkers,
    ...colors,
  };

  return gridSetupAdvices.map((advice) => {
    const color =
      mergedColors[advice.sentiment as keyof typeof mergedColors] ||
      mergedColors[SENTIMENTS.NEUTRAL]!;

    return {
      adviceId: advice.adviceId,
      p1: {
        time: advice.startTime as UTCTimestamp,
        price: advice.lowBoundaryPrice,
      },
      p2: {
        time: advice.endTime as UTCTimestamp,
        price: advice.hightBoundaryPrice,
      },
      color,
    };
  });
}
