import { useContext, useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import CompleteDataContext from '../../Context';
import ParametersChartEmptyState from '../parameters/ParametersChartEmptyState';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
);

const VerticalLinePlugin = {
  id: 'verticalLineAcrossDataPoints',
  afterDraw(chart) {
    const tooltip = chart.tooltip;
    if (tooltip && tooltip.getActiveElements().length) {
      const ctx = chart.ctx;
      const activePoint = tooltip.getActiveElements()[0];
      const x = activePoint.element.x;
      const topY = chart.scales.y.top;
      const bottomY = chart.scales.y.bottom;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x, topY);
      ctx.lineTo(x, bottomY);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#E5E5E5';
      ctx.stroke();
      ctx.restore();
    }
  },
};

const PX_PER_POINT = 8;

const colorsArray = [
  '#6C00FA',
  '#00C7E6',
  '#FF3DA1',
  '#82ca9d',
  '#ff9b3d',
  '#360259',
  '#0371b5',
  '#D90000',
  '#757575',
  '#FFE11A',
];

/**
 * Drop timestamps where every device demand is 0/empty so long ranges stay dense.
 */
const compactNonZeroPoints = (dates = [], seriesList = []) => {
  const keptIndexes = [];

  dates.forEach((_, index) => {
    const hasDemand = seriesList.some((series) => {
      const value = Number(series?.[index]);
      return Number.isFinite(value) && value !== 0;
    });
    if (hasDemand) keptIndexes.push(index);
  });

  return {
    labels: keptIndexes.map((index) => dates[index]),
    seriesList: seriesList.map((series) =>
      keptIndexes.map((index) => {
        const value = Number(series?.[index]);
        return Number.isFinite(value) ? value : 0;
      })
    ),
  };
};

const PowerDemandStackedBarChart = ({
  chartDemandValues = [],
  chartDeviceNames = [],
  chartDates = [],
  powerDemandUnit,
}) => {
  const { isMediumScreen } = useContext(CompleteDataContext);

  const { labels, seriesList } = useMemo(
    () => compactNonZeroPoints(chartDates, chartDemandValues),
    [chartDates, chartDemandValues]
  );

  const pointCount = labels.length;
  const chartCanvasWidth = `max(100%, ${Math.max(pointCount, 1) * PX_PER_POINT}px)`;

  const maxTicksLimit = Math.min(
    Math.max(8, Math.ceil(pointCount / 20)),
    isMediumScreen ? 16 : 36
  );

  const datasets = chartDeviceNames.map((name, index) => ({
    label: name,
    data: seriesList[index] || [],
    backgroundColor: colorsArray[index % colorsArray.length],
    maxBarThickness: 10,
  }));

  const data = {
    labels,
    datasets,
  };

  const options = {
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    categoryPercentage: 0.95,
    barPercentage: 0.95,
    layout: {
      padding: {
        left: isMediumScreen ? 8 : 16,
        right: isMediumScreen ? 16 : 28,
        top: 8,
        bottom: isMediumScreen ? 10 : 20,
      },
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        enabled: true,
        mode: 'index',
      },
      datalabels: {
        display: false,
      },
    },
    scales: {
      x: {
        stacked: true,
        grid: {
          color: '#f0f0f0',
          drawTicks: false,
        },
        ticks: {
          font: { family: 'Roboto', size: 10 },
          padding: 10,
          maxTicksLimit,
          autoSkip: true,
          maxRotation: 45,
          minRotation: 45,
          color: '#A3A3A3',
        },
        // X title lives outside the scroll canvas so it stays viewport-centered.
        title: {
          display: false,
        },
      },
      y: {
        stacked: true,
        beginAtZero: true,
        grid: {
          color: '#f0f0f0',
          drawTicks: false,
        },
        ticks: {
          padding: 8,
          maxTicksLimit: 6,
          color: '#A3A3A3',
          font: {
            size: 10,
            family: 'Roboto',
          },
        },
        title: {
          display: false,
        },
      },
    },
  };

  if (!pointCount) {
    return (
      <ParametersChartEmptyState
        title="No chart data"
        message="No power demand readings for this branch in the selected date range."
      />
    );
  }

  const xAxisLabel =
    pointCount > 60
      ? `Date and Time (scroll → · ${pointCount} readings with demand)`
      : 'Date and Time';

  return (
    <div className="parameters-scroll-chart">
      <div className="parameters-scroll-chart__legend">
        {chartDeviceNames.map((name, index) => (
          <div className="parameters-scroll-chart__legend-item" key={`${name}-${index}`}>
            <span
              className="parameters-scroll-chart__legend-swatch"
              style={{ backgroundColor: colorsArray[index % colorsArray.length] }}
            />
            <span className="parameters-scroll-chart__legend-label">{name}</span>
          </div>
        ))}
      </div>

      <div className="parameters-scroll-chart__body">
        <div className="parameters-scroll-chart__y-title">
          {`Demand (${powerDemandUnit || 'kW'})`}
        </div>

        <div className="parameters-scroll-chart__plot">
          <div className="parameters-scroll-chart__scroll">
            <div
              className="parameters-scroll-chart__canvas-wrap"
              style={{ width: chartCanvasWidth, height: '100%' }}
            >
              <Bar data={data} options={options} plugins={[VerticalLinePlugin]} redraw />
            </div>
          </div>
          <div className="parameters-scroll-chart__x-title">{xAxisLabel}</div>
        </div>
      </div>
    </div>
  );
};

export default PowerDemandStackedBarChart;
