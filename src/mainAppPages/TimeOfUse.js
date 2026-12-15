import { useEffect, useContext, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import CompleteDataContext from '../Context';
import BreadCrumb from '../components/BreadCrumb';
import TimeOfUseTable from '../components/tables/TimeOfUseTable';
import Loader from '../components/Loader';
import TimeOfUseCard from '../smallComponents/TimeOfUseCard';
import ExcelIcon from '../icons/ExcelIcon';
import ExportToCsv from '../components/ExportToCsv';
import ParametersChartEmptyState from '../components/parameters/ParametersChartEmptyState';
import {
  fetchTimeOfUseData,
  fetchDeviceUsageData,
} from '../redux/actions/parameters/parameter.action';

const breadCrumbRoutes = [
  { url: '/', name: 'Home', id: 1 },
  { url: '#', name: 'Parameters', id: 2 },
  { url: '#', name: 'Time of Use', id: 3 },
];

function TimeOfUse({ match }) {
  const dispatch = useDispatch();
  const parametersData = useSelector((state) => state.parametersReducer);

  const {
    setCurrentUrl,
    userDateRange,
    checkedBranchId,
    parametersDataTimeInterval,
  } = useContext(CompleteDataContext);

  const isLoading =
    parametersData?.getTimeOfUseLoading || parametersData?.getDeviceUsageLoading;
  const fetchedTimeOfUse = parametersData?.fetchedTimeOfUse;
  const fetchedDeviceUsage = parametersData?.fetchedDeviceUsage;

  useEffect(() => {
    if (match && match.url) {
      setCurrentUrl(match.url);
    }
  }, [match, setCurrentUrl]);

  // Branch endpoints only — never the big /dashboard/<user_id>/ payload.
  useEffect(() => {
    const options = {
      branchId: checkedBranchId || undefined,
      frequency: parametersDataTimeInterval || undefined,
    };
    dispatch(fetchTimeOfUseData(userDateRange, options));
    dispatch(fetchDeviceUsageData(userDateRange, options));
  }, [
    dispatch,
    userDateRange,
    checkedBranchId,
    parametersDataTimeInterval,
  ]);

  const branchView = useMemo(() => {
    const timeOfUseTable = fetchedTimeOfUse?.time_of_use_table || {
      titles: [],
      values: [],
      sums: {},
    };

    const usageBranch = fetchedDeviceUsage?.branches?.[0];
    const usageDevices = usageBranch?.devices || [];

    return {
      name:
        fetchedTimeOfUse?.branch_name ||
        usageBranch?.name ||
        'Branch',
      usage_hours: {
        devices: usageDevices.map((device) => device.name),
        hours: usageDevices.map((device) => Number(device.usage_hours) || 0),
      },
      time_of_use_table: timeOfUseTable,
    };
  }, [fetchedTimeOfUse, fetchedDeviceUsage]);

  const csvHeaders = useMemo(() => {
    const titles = branchView.time_of_use_table?.titles || [];
    if (!titles.length) {
      return [{ label: 'post_datetime', key: 'post_datetime' }];
    }
    return titles.map((title) => ({ label: title, key: title }));
  }, [branchView.time_of_use_table]);

  const hasTableRows = (branchView.time_of_use_table?.values || []).length > 0;
  const hasUsageHours = (branchView.usage_hours?.devices || []).length > 0;

  if (isLoading || (fetchedTimeOfUse === false && fetchedDeviceUsage === false)) {
    return <Loader />;
  }

  if (!hasTableRows && !hasUsageHours) {
    return (
      <>
        <div className="breadcrumb-and-print-buttons">
          <BreadCrumb routesArray={breadCrumbRoutes} />
        </div>
        <article className="parameters-stacked-bar-container">
          <ParametersChartEmptyState
            title="No time-of-use data"
            message="No time-of-use readings for this branch in the selected date range."
          />
        </article>
      </>
    );
  }

  return (
    <>
      <div className="breadcrumb-and-print-buttons">
        <BreadCrumb routesArray={breadCrumbRoutes} />
      </div>

      {hasUsageHours && <TimeOfUseCard data={branchView} />}

      <article className="table-with-header-container">
        <div className="table-header">
          <div className="h-hidden-medium-down">
            <ExportToCsv
              filename={`${branchView.name} time-of-use.csv`}
              csvHeaders={csvHeaders}
              csvData={branchView.time_of_use_table.values || []}
            >
              <button
                type="button"
                className="table-header__left-button"
                disabled={!hasTableRows}
              >
                CSV
              </button>
            </ExportToCsv>
          </div>

          <h3 className="table-header__heading">
            Raw Logs for {branchView.name}
          </h3>

          <button
            type="button"
            className="table-header__right-button h-hidden-medium-down"
            disabled={!hasTableRows}
          >
            <ExcelIcon />
            <span>Download in Excel</span>
          </button>
        </div>

        <div className="time-of-use-table-wrapper">
          {hasTableRows ? (
            <TimeOfUseTable timeOfUseData={branchView} />
          ) : (
            <p className="empty-data-message">
              No time-of-use table rows for this date range.
            </p>
          )}
        </div>
      </article>
    </>
  );
}

export default TimeOfUse;
