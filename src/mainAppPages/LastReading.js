import { useEffect, useContext, useState } from 'react';

import CompleteDataContext from '../Context';

import BreadCrumb from '../components/BreadCrumb';
import LastReadingPageSection from '../components/parameterPagesSections/LastReadingPageSection';
import Loader from '../components/Loader';
import { fetchLastReadingData } from '../redux/actions/parameters/parameter.action';
import { devicesArray } from '../helpers/v2/organizationDataHelpers';
import { connect, useSelector } from 'react-redux';
import moment from 'moment';

const breadCrumbRoutes = [
  { url: '/', name: 'Home', id: 1 },
  { url: '#', name: 'Parameters', id: 2 },
  { url: '#', name: 'Last Reading', id: 3 },
];

function LastReading({ match, fetchLastReadingData: fetchLastReading }) {
  const [lastReadingData, setLastReadingData] = useState([]);
  const parametersData = useSelector((state) => state.parametersReducer);
  const isLoading = parametersData?.getLastReadingLoading;

  const {
    checkedBranchId,
    checkedDevicesId,
    setCurrentUrl,
  } = useContext(CompleteDataContext);

  // last_reading path only takes a start datetime.
  const singleDateToUse = moment().format('DD-MM-YYYY HH:mm');

  useEffect(() => {
    if (match && match.url) {
      setCurrentUrl(match.url);
    }
  }, [match, setCurrentUrl]);

  // Branch endpoint only — never the big /dashboard/<user_id>/ payload.
  useEffect(() => {
    fetchLastReading(singleDateToUse, {
      branchId: checkedBranchId || undefined,
    });
  }, [fetchLastReading, singleDateToUse, checkedBranchId]);

  const fetchedLastReading = parametersData?.fetchedLastReading;
  useEffect(() => {
    if (fetchedLastReading && Array.isArray(fetchedLastReading.devices)) {
      const devicesArrayData = devicesArray(
        fetchedLastReading,
        checkedBranchId,
        checkedDevicesId
      );
      setLastReadingData(devicesArrayData?.devices ?? []);
    } else {
      setLastReadingData([]);
    }
  }, [fetchedLastReading, checkedBranchId, checkedDevicesId]);

  const last_reading = lastReadingData
    .filter((eachDevice) => eachDevice?.last_reading)
    .map((eachDevice) => {
      const { name, last_reading: reading } = eachDevice;
      const { data, date } = reading;
      return { name, data, date };
    });

  if (isLoading || (!last_reading.length && fetchedLastReading === false)) {
    return <Loader />;
  }

  if (!last_reading.length) {
    return (
      <>
        <div className="breadcrumb-and-print-buttons">
          <BreadCrumb routesArray={breadCrumbRoutes} />
        </div>
        <p className="empty-data-message">
          No last reading data for this branch. Source devices only are returned.
        </p>
      </>
    );
  }

  return (
    <>
      <div className="breadcrumb-and-print-buttons">
        <BreadCrumb routesArray={breadCrumbRoutes} />
      </div>

      {last_reading.map((eachDevice) => (
        <LastReadingPageSection key={eachDevice.name} lrData={eachDevice} />
      ))}
    </>
  );
}

const mapDispatchToProps = {
  fetchLastReadingData,
};
const mapStateToProps = (state) => ({
  parameters: state.parametersReducer,
  sideBar: state.sideBar,
  powerFactor: state.powerFactor,
  dashboard: state.dashboard,
});

export default connect(mapStateToProps, mapDispatchToProps)(LastReading);
