import { useEffect, useContext, useState } from 'react';

import CompleteDataContext from '../Context';

import {
  formatParametersDatetimes,
  formatParametersDates,
  formatParametersTimes,
  formatParameterTableData,
  convertDateStringsToObjects,
} from '../helpers/genericHelpers';
import { numberFormatter } from '../helpers/numberFormatter';

import BreadCrumb from '../components/BreadCrumb';
import EnergyConsumptionBarChart from '../components/barCharts/EnergyConsumptionBarChart';
import EnergyConsumptionTable from '../components/tables/EnergyConsumptionTable';
import Loader from '../components/Loader';

import ExcelIcon from '../icons/ExcelIcon';
import ExportToCsv from '../components/ExportToCsv';
import { fetchEnergyConsumptionData } from '../redux/actions/parameters/parameter.action';
import { connect, useSelector } from 'react-redux';
import { devicesArray } from '../helpers/v2/organizationDataHelpers';

const breadCrumbRoutes = [
  { url: '/', name: 'Home', id: 1 },
  { url: '#', name: 'Parameters', id: 2 },
  { url: '#', name: 'Energy Consumption', id: 3 },
];

function EnergyConsumption({ match, fetchEnergyConsumptionData: fetchEnergyConsumption }) {
  const [energyConsumptionData, setEnergyConsumptionData] = useState([]);
  const {
    userDateRange,
    checkedBranchId,
    checkedDevicesId,
    parametersDataTimeInterval,
    setCurrentUrl,
  } = useContext(CompleteDataContext);

  const parametersData = useSelector((state) => state.parametersReducer);
  const isLoading = parametersData?.getEnergyConsumptionLoading;

  useEffect(() => {
    if (match && match.url) {
      setCurrentUrl(match.url);
    }
  }, [match, setCurrentUrl]);

  // Fetch only the branch energy_consumption endpoint — never the big /dashboard/<user_id>/ payload.
  useEffect(() => {
    fetchEnergyConsumption(userDateRange, {
      branchId: checkedBranchId || undefined,
      frequency: parametersDataTimeInterval || undefined,
    });
  }, [
    fetchEnergyConsumption,
    userDateRange,
    checkedBranchId,
    parametersDataTimeInterval,
  ]);

  const fetchedEnergyConsumption = parametersData?.fetchedEnergyConsumption;
  useEffect(() => {
    if (fetchedEnergyConsumption && Array.isArray(fetchedEnergyConsumption.devices)) {
      const devicesArrayData = devicesArray(
        fetchedEnergyConsumption,
        checkedBranchId,
        checkedDevicesId
      );
      setEnergyConsumptionData(devicesArrayData?.devices ?? []);
    } else {
      setEnergyConsumptionData([]);
    }
  }, [fetchedEnergyConsumption, checkedBranchId, checkedDevicesId]);

  const useEnergyConsumptionData = energyConsumptionData
    .filter((deviceDetails) => deviceDetails?.energy_consumption)
    .map((deviceDetails) => {
      const { name, energy_consumption } = deviceDetails;
      const {
        dates: { dates } = {},
        energy_consumption_values: { value, units } = {},
        previous,
        current,
        usage,
      } = energy_consumption;

      return {
        name,
        dates: dates || [],
        value: value || [],
        units,
        previous: previous || 0,
        current: current || 0,
        usage: usage || 0,
      };
    });

  let chartConsumptionValues, allDeviceNames, chartDates, energyConsumptionUnit;
  let tableHeadings, formattedTableData, dataForEnergyConsumptionColumns;
  let deviceNames, energyConsumptionColumns, energyConsumptionValuesTableDataClone;
  let tableEnergyConsumptionValues, tableValues, csvHeaders;

  const energy_consumption_previous = useEnergyConsumptionData.reduce(
    (sum, item) => sum + item.previous,
    0
  );
  const energy_consumption_current = useEnergyConsumptionData.reduce(
    (sum, item) => sum + item.current,
    0
  );
  const energy_consumption_usage = useEnergyConsumptionData.reduce(
    (sum, item) => sum + item.usage,
    0
  );

  if (useEnergyConsumptionData.length > 0) {
    // Branch endpoint can return devices with empty series (e.g. gens idle).
    // Never assume a fixed device name — pick the richest date axis available.
    const dateSourceDevice = [...useEnergyConsumptionData].sort(
      (a, b) => (b.dates?.length || 0) - (a.dates?.length || 0)
    )[0];
    const dateSource = dateSourceDevice?.dates || [];
    const axisLength = dateSource.length;
    const dateObjects = convertDateStringsToObjects(dateSource);

    chartDates = dateObjects && formatParametersDatetimes(dateObjects);
    const tableDates = dateObjects && formatParametersDates(dateObjects);
    const tableTimes = dateObjects && formatParametersTimes(dateObjects);

    // Pad missing points to the shared axis so Chart.js and the table stay aligned.
    const normalizedDevices = useEnergyConsumptionData.map((eachDevice) => {
      const values = Array.isArray(eachDevice.value) ? eachDevice.value : [];
      const paddedValues =
        axisLength === 0
          ? []
          : values.length === axisLength
            ? values
            : Array.from({ length: axisLength }, (_, index) =>
                Number.isFinite(values[index]) ? values[index] : 0
              );

      return {
        ...eachDevice,
        value: paddedValues,
      };
    });

    chartConsumptionValues = normalizedDevices.map((eachDevice) => eachDevice.value);
    allDeviceNames = normalizedDevices.map((eachDevice) => eachDevice.name);
    energyConsumptionUnit =
      normalizedDevices.find((device) => device.units)?.units ||
      useEnergyConsumptionData[0].units;

    energyConsumptionValuesTableDataClone = normalizedDevices.map((eachDevice) => ({
      [eachDevice.name]: eachDevice.value,
    }));

    tableEnergyConsumptionValues =
      energyConsumptionValuesTableDataClone &&
      Object.assign(...energyConsumptionValuesTableDataClone);

    tableHeadings = Object.keys({
      date: '',
      time: '',
      ...tableEnergyConsumptionValues,
    });

    tableValues = Object.values({
      date: tableDates,
      time: tableTimes,
      ...tableEnergyConsumptionValues,
    });

    formattedTableData = formatParameterTableData(tableHeadings, tableValues);

    dataForEnergyConsumptionColumns =
      formattedTableData &&
      formattedTableData.map((eachRow) => {
        return eachRow;
      });

    deviceNames =
      dataForEnergyConsumptionColumns &&
      Object.keys(dataForEnergyConsumptionColumns[0] || {});

    energyConsumptionColumns =
      deviceNames &&
      deviceNames.map((eachName) => {
        return {
          label: `${eachName}`,
          key: `${eachName}`,
        };
      });
    csvHeaders = energyConsumptionColumns;
  }

  if (isLoading || (!useEnergyConsumptionData.length && fetchedEnergyConsumption === false)) {
    return <Loader />;
  }

  if (!useEnergyConsumptionData.length) {
    return (
      <>
        <div className="breadcrumb-and-print-buttons">
          <BreadCrumb routesArray={breadCrumbRoutes} />
        </div>
        <p className="empty-data-message">No energy consumption data for this branch and date range.</p>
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
            <EnergyConsumptionBarChart
              chartConsumptionValues={chartConsumptionValues}
              chartDeviceNames={allDeviceNames}
              chartDates={chartDates}
              energyConsumptionUnit={energyConsumptionUnit}
            />
          </article>

          <div className="energy-consumption-middle-cards-container">
            <p className="energy-consumption-middle-card">
              <span className="energy-consumption-middle-card-heading">
                Previous
              </span>
              <span className="energy-consumption-middle-card-body">
                {numberFormatter(energy_consumption_previous)}kWh
              </span>
            </p>
            <p className="energy-consumption-middle-card">
              <span className="energy-consumption-middle-card-heading">
                Current
              </span>
              <span className="energy-consumption-middle-card-body">
                {numberFormatter(energy_consumption_current)}kWh
              </span>
            </p>
            <p className="energy-consumption-middle-card">
              <span className="energy-consumption-middle-card-heading">Usage</span>
              <span className="energy-consumption-middle-card-body">
                {numberFormatter(energy_consumption_usage)}kWh
              </span>
            </p>
          </div>

          <article className="table-with-header-container">
            <div className="table-header">
              <div className="h-hidden-medium-down">
                <ExportToCsv
                  filename={'energy-consumption-logs.csv'}
                  csvData={formattedTableData}
                  csvHeaders={csvHeaders}
                >
                  <button type="button" className="table-header__left-button">
                    CSV
                  </button>
                </ExportToCsv>
              </div>

              <h3 className="table-header__heading">Raw Logs</h3>

              <button
                type="button"
                className="table-header__right-button h-hidden-medium-down"
              >
                <ExcelIcon />
                <span>Download in Excel</span>
              </button>
            </div>

            <div className="energy-consumption-table-wrapper">
              <EnergyConsumptionTable
                energyConsumptionUnit={energyConsumptionUnit}
                energyConsumptionData={formattedTableData}
              />
            </div>
          </article>
        </>
      )}
    </>
  );
}

const mapDispatchToProps = {
  fetchEnergyConsumptionData,
};
const mapStateToProps = (state) => ({
  parameters: state.parametersReducer,
  sideBar: state.sideBar,
  powerFactor: state.powerFactor,
  dashboard: state.dashboard,
});

export default connect(mapStateToProps, mapDispatchToProps)(EnergyConsumption);
