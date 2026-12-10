import { useContext, useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import CompleteDataContext from '../../Context';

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

// Compact bars so more of the range fits before horizontal scroll.
const PX_PER_POINT = 8;

const colorsArray = [
  '#FF3DA1',
  '#00C7E6',
  '#6C00FA',
  '#82ca9d',
  '#ff9b3d',
  '#360259',
  '#0371b5',
  '#D90000',
  '#757575',
  '#FFE11A',
];

/**
 * Drop timestamps where every device is 0/empty. Those slots were creating the
 * large blank gaps between real consumption bars.
 */
const compactNonZeroPoints = (dates = [], seriesList = []) => {
  const keptIndexes = [];

  dates.forEach((_, index) => {
    const hasConsumption = seriesList.some((series) => {
      const value = Number(series?.[index]);
      return Number.isFinite(value) && value !== 0;
    });
    if (hasConsumption) keptIndexes.push(index);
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

const EnergyConsumptionBarChart = ({
  chartConsumptionValues = [],
  chartDeviceNames = [],
  chartDates = [],
  energyConsumptionUnit,
}) => {
  const {
    isMediumScreen,
    numberOfCheckedItems,
    numberOfCheckedBranches,
  } = useContext(CompleteDataContext);

  const { labels, seriesList } = useMemo(
    () => compactNonZeroPoints(chartDates, chartConsumptionValues),
    [chartDates, chartConsumptionValues]
  );

  const pointCount = labels.length;
  const chartCanvasWidth = `max(100%, ${Math.max(pointCount, 1) * PX_PER_POINT}px)`;

  const isChartStacked =
    numberOfCheckedItems < 1 ||
    numberOfCheckedBranches > 0 ||
    numberOfCheckedItems > 3;

  const maxTicksLimit = Math.min(
    Math.max(8, Math.ceil(pointCount / 20)),
    isMediumScreen ? 16 : 36
  );

  const options = {
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    layout: {
      padding: {
        left: isMediumScreen ? 8 : 16,
        right: isMediumScreen ? 16 : 28,
        top: 8,
        bottom: isMediumScreen ? 10 : 20,
      },
    },
    // Fill most of each category so thin columns don't leave big gaps.
    categoryPercentage: 0.95,
    barPercentage: 0.95,
    plugins: {
      // Legend is rendered outside the scroll area so it stays fixed.
      legend: {
        display: false,
      },
      tooltip: {
        enabled: true,
      },
      datalabels: {
        display: false,
      },
    },
    scales: {
      y: {
        stacked: isChartStacked,
        beginAtZero: true,
        display: true,
        grid: {
          color: '#f0f0f0',
          drawBorder: false,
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
        // Axis title is rendered outside the scroll area so it stays fixed.
        title: {
          display: false,
        },
      },
      x: {
        stacked: isChartStacked,
        grid: {
          drawTicks: false,
          color: '#f0f0f0',
        },
        ticks: {
          padding: 10,
          maxTicksLimit,
          autoSkip: true,
          maxRotation: 45,
          minRotation: 45,
          color: '#A3A3A3',
          font: {
            size: 10,
            family: 'Roboto',
          },
        },
        title: {
          display: true,
          text:
            pointCount > 60
              ? `Date and Time (scroll → · ${pointCount} readings with usage)`
              : 'Date and Time',
          padding: {
            top: isMediumScreen ? 8 : 16,
          },
          color: 'black',
          font: {
            size: isMediumScreen ? 14 : 18,
          },
        },
      },
    },
  };

  const datasets = chartDeviceNames.map((name, index) => ({
    label: name,
    maxBarThickness: 10,
    data: seriesList[index] || [],
    backgroundColor: colorsArray[index % colorsArray.length],
  }));

  const data = {
    labels,
    datasets,
  };

  return (
    <div className="energy-consumption-chart">
      <div className="energy-consumption-chart__legend">
        {chartDeviceNames.map((name, index) => (
          <div className="energy-consumption-chart__legend-item" key={`${name}-${index}`}>
            <span
              className="energy-consumption-chart__legend-swatch"
              style={{ backgroundColor: colorsArray[index % colorsArray.length] }}
            />
            <span className="energy-consumption-chart__legend-label">{name}</span>
          </div>
        ))}
      </div>

      <div className="energy-consumption-chart__body">
        <div className="energy-consumption-chart__y-title">
          {`Energy Consumption (${energyConsumptionUnit || 'kWh'})`}
        </div>

        <div className="energy-consumption-chart-scroll">
          <div
            className="energy-consumption-chart-canvas-wrap"
            style={{ width: chartCanvasWidth, height: '100%' }}
          >
            <Bar redraw data={data} options={options} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnergyConsumptionBarChart;
