import { useEffect, useContext, useState } from 'react';
import CompleteDataContext from '../Context';
import {
  formatParametersDatetimes,
  formatParametersDates,
  formatParametersTimes,
  formatParameterTableData,
  convertDateStringsToObjects,
} from '../helpers/genericHelpers';

import BreadCrumb from '../components/BreadCrumb';
import PowerDemandStackedBarChart from '../components/barCharts/PowerDemandStackedBarChart';
import PowerDemandTable from '../components/tables/PowerDemandTable';
import Loader from '../components/Loader';

import ExcelIcon from '../icons/ExcelIcon';
import ExportToCsv from '../components/ExportToCsv';
import { exportToExcel } from '../helpers/exportToFile';
import { connect, useSelector } from 'react-redux';
import { fetchPowerDemandData } from '../redux/actions/parameters/parameter.action';
import { devicesArray } from '../helpers/v2/organizationDataHelpers';
import dayjs from 'dayjs';

const breadCrumbRoutes = [
  { url: '/', name: 'Home', id: 1 },
  { url: '#', name: 'Parameters', id: 2 },
  { url: '#', name: 'Power Demand', id: 3 },
];

function PowerDemand({ match, fetchPowerDemandData: fetchPowerDemand }) {
  const [powerDemandData, setPowerDemandData] = useState([]);
  const parametersData = useSelector((state) => state.parametersReducer);
  const isLoading = parametersData?.getPowerDemandLoading;

  const {
    userDateRange,
    checkedBranchId,
    checkedDevicesId,
    parametersDataTimeInterval,
    setCurrentUrl,
  } = useContext(CompleteDataContext);

  useEffect(() => {
    if (match && match.url) {
      setCurrentUrl(match.url);
    }
  }, [match, setCurrentUrl]);

  // Branch endpoint only — never the big /dashboard/<user_id>/ payload.
  useEffect(() => {
    fetchPowerDemand(userDateRange, {
      branchId: checkedBranchId || undefined,
      frequency: parametersDataTimeInterval || undefined,
    });
  }, [
    fetchPowerDemand,
    userDateRange,
    checkedBranchId,
    parametersDataTimeInterval,
  ]);

  const fetchedPowerDemand = parametersData?.fetchedPowerDemand;
  useEffect(() => {
    if (fetchedPowerDemand && Array.isArray(fetchedPowerDemand.devices)) {
      const devicesArrayData = devicesArray(
        fetchedPowerDemand,
        checkedBranchId,
        checkedDevicesId
      );
      setPowerDemandData(devicesArrayData?.devices ?? []);
    } else {
      setPowerDemandData([]);
    }
  }, [fetchedPowerDemand, checkedBranchId, checkedDevicesId]);

  const power_demand = powerDemandData
    .filter((deviceDetails) => deviceDetails?.power_demand)
    .map((deviceDetails) => {
      const { name, power_demand: demandData } = deviceDetails;
      const {
        dates: { dates } = {},
        power_demand_values: { min, avg, max, demand, units } = {},
      } = demandData;

      return {
        name,
        dates: dates || [],
        min: min || [],
        avg: avg || [],
        max: max || [],
        demand: demand || [],
        units,
      };
    });

  const dateSourceDevice = [...power_demand].sort(
    (a, b) => (b.dates?.length || 0) - (a.dates?.length || 0)
  )[0];
  const dateObjects =
    dateSourceDevice?.dates?.length > 0 &&
    convertDateStringsToObjects(dateSourceDevice.dates);

  let chartDemandValues, chartDates, chartDeviceNames, chartTooltipValues;
  let powerDemandUnit, powerDemandTableDataClone, arrayOfTableValues, formattedTableDataWithIndex;
  let tableHeadings, csvHeaders, XLSXHeaders, arrayOfFormattedTableData, formattedTableData;

  if (power_demand.length > 0) {
    chartDemandValues = power_demand.map((eachDevice) => eachDevice.demand);
    chartDeviceNames = power_demand.map((eachDevice) => eachDevice.name);

    chartTooltipValues = power_demand.map((eachDevice) => ({
      source: eachDevice.name,
      avg: eachDevice.avg,
      min: eachDevice.min,
      max: eachDevice.max,
    }));

    chartDates = dateObjects && formatParametersDatetimes(dateObjects);
    powerDemandUnit =
      power_demand.find((device) => device.units)?.units || power_demand[0]?.units;

    powerDemandTableDataClone = power_demand.map((eachDevice) => {
      const arrayOfDeviceName = Array(eachDevice.avg.length).fill(eachDevice.name);
      const { units, demand, ...dataWithoutUnitsAndDemand } = eachDevice;
      return { ...dataWithoutUnitsAndDemand, source: arrayOfDeviceName };
    });

    tableHeadings = Object.keys({
      date: '',
      time: '',
      ...(powerDemandTableDataClone
        ? {
            min: powerDemandTableDataClone[0]?.min,
            max: powerDemandTableDataClone[0]?.max,
            avg: powerDemandTableDataClone[0]?.avg,
            demand: powerDemandTableDataClone[0]?.demand,
            name: powerDemandTableDataClone[0]?.name,
          }
        : {}),
    });

    arrayOfTableValues = powerDemandTableDataClone.map((eachDevice) => {
      const { name, source, dates, ...others } = eachDevice;
      const convertEachDate = dates.map((date) => dayjs(date));
      return Object.values({
        date: formatParametersDates(convertEachDate),
        time: formatParametersTimes(convertEachDate),
        ...others,
      });
    });

    arrayOfFormattedTableData = arrayOfTableValues.map((eachDeviceTableValues) =>
      formatParameterTableData(tableHeadings, eachDeviceTableValues)
    );

    formattedTableData = arrayOfFormattedTableData && arrayOfFormattedTableData.flat(1);

    formattedTableDataWithIndex =
      formattedTableData &&
      formattedTableData.map(function (currentValue, index) {
        const { date, time, source, ...others } = currentValue;
        return { index: index + 1, date, time, source, ...others };
      });

    csvHeaders = [
      { label: 'Index', key: 'index' },
      { label: 'Date', key: 'date' },
      { label: 'Time', key: 'time' },
      { label: 'Source', key: 'source' },
      { label: `Minimum ${powerDemandUnit}`, key: 'min' },
      { label: `Maximum ${powerDemandUnit}`, key: 'max' },
      { label: `Average ${powerDemandUnit}`, key: 'avg' },
    ];
    XLSXHeaders = [
      [
        'Index',
        'Date',
        'Time',
        'Source',
        `Minimum ${powerDemandUnit}`,
        `Maximum ${powerDemandUnit}`,
        `Average ${powerDemandUnit}`,
      ],
    ];
  }

  if (isLoading || (!power_demand.length && fetchedPowerDemand === false)) {
    return <Loader />;
  }

  if (!power_demand.length) {
    return (
      <>
        <div className="breadcrumb-and-print-buttons">
          <BreadCrumb routesArray={breadCrumbRoutes} />
        </div>
        <p className="empty-data-message">No power demand data for this branch and date range.</p>
      </>
    );
  }

  return (
    <>
      <div className="breadcrumb-and-print-buttons">
        <BreadCrumb routesArray={breadCrumbRoutes} />
      </div>
      {chartDates && (
        <>
          <article className="parameters-stacked-bar-container">
            <PowerDemandStackedBarChart
              chartDemandValues={chartDemandValues}
              chartDeviceNames={chartDeviceNames}
              chartTooltipValues={chartTooltipValues}
              chartDates={chartDates}
              powerDemandUnit={powerDemandUnit}
            />
          </article>

          <article className="table-with-header-container">
            <div className="table-header">
              <div className="h-hidden-medium-down">
                <ExportToCsv
                  filename={'power-demand.csv'}
                  csvHeaders={csvHeaders}
                  csvData={formattedTableDataWithIndex}
                >
                  <button type="button" className="table-header__left-button">
                    CSV
                  </button>
                </ExportToCsv>
              </div>

              <h3 className="table-header__heading">Raw Logs</h3>

              <button
                type="button"
                onClick={() =>
                  exportToExcel({
                    data: formattedTableDataWithIndex,
                    header: XLSXHeaders,
                  })
                }
                className="table-header__right-button h-hidden-medium-down"
              >
                <ExcelIcon />
                <span>Download in Excel</span>
              </button>
            </div>

            <div className="power-demand-table-wrapper">
              <PowerDemandTable
                powerDemandUnit={powerDemandUnit}
                powerDemandData={formattedTableDataWithIndex}
              />
            </div>
          </article>
        </>
      )}
    </>
  );
}

const mapDispatchToProps = {
  fetchPowerDemandData,
};
const mapStateToProps = () => ({});

export default connect(mapStateToProps, mapDispatchToProps)(PowerDemand);
