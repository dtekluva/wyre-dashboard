import { useEffect, useContext, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import CompleteDataContext from '../Context';

import BreadCrumb from '../components/BreadCrumb';
import PowerQualityPageSection from '../components/parameterPagesSections/PowerQualityPageSection';
import Loader from '../components/Loader';

import { fetchPowerQualityData } from '../redux/actions/parameters/parameter.action';
import { devicesArray } from '../helpers/v2/organizationDataHelpers';

const breadCrumbRoutes = [
  { url: '/', name: 'Home', id: 1 },
  { url: '#', name: 'Parameters', id: 2 },
  { url: '#', name: 'Power Quality', id: 3 },
];

function PowerQuality({ match }) {
  const dispatch = useDispatch();
  const parametersData = useSelector((state) => state.parametersReducer);
  const isLoading = parametersData?.getPowerQualityLoading;

  const {
    userDateRange,
    checkedBranchId,
    checkedDevicesId,
    parametersDataTimeInterval,
    setCurrentUrl,
  } = useContext(CompleteDataContext);

  useEffect(() => {
    if (match?.url) {
      setCurrentUrl(match.url);
    }
  }, [match?.url, setCurrentUrl]);

  // Branch endpoint only — never the big /dashboard/<user_id>/ payload.
  useEffect(() => {
    dispatch(
      fetchPowerQualityData(userDateRange, {
        branchId: checkedBranchId || undefined,
        frequency: parametersDataTimeInterval || undefined,
      })
    );
  }, [
    dispatch,
    userDateRange,
    checkedBranchId,
    parametersDataTimeInterval,
  ]);

  const fetchedPowerQuality = parametersData?.fetchedPowerQuality;

  const powerQualityData = useMemo(() => {
    if (!fetchedPowerQuality || !Array.isArray(fetchedPowerQuality.devices)) {
      return [];
    }

    const devicesArrayData = devicesArray(
      fetchedPowerQuality,
      checkedBranchId,
      checkedDevicesId
    );

    return devicesArrayData?.devices || [];
  }, [fetchedPowerQuality, checkedBranchId, checkedDevicesId]);

  const powerQualitySectionsData = useMemo(
    () =>
      powerQualityData
        .filter((eachDevice) => eachDevice?.power_quality)
        .map((eachDevice) => {
          const { name, power_quality } = eachDevice;
          const {
            active_power,
            current,
            dates: { dates } = {},
            frequency,
            power_factor,
            power_factor123,
            reactive_power,
            voltage,
          } = power_quality;

          return {
            name,
            active_power,
            current,
            dates: dates || [],
            frequency,
            power_factor,
            power_factor123,
            reactive_power,
            voltage,
          };
        }),
    [powerQualityData]
  );

  if (isLoading || (!powerQualitySectionsData.length && fetchedPowerQuality === false)) {
    return <Loader />;
  }

  if (!powerQualitySectionsData.length) {
    return (
      <>
        <div className="breadcrumb-and-print-buttons">
          <BreadCrumb routesArray={breadCrumbRoutes} />
        </div>
        <p className="empty-data-message">No power quality data for this branch and date range.</p>
      </>
    );
  }

  return (
    <>
      <div className="breadcrumb-and-print-buttons">
        <BreadCrumb routesArray={breadCrumbRoutes} />
      </div>

      <div>
        {powerQualitySectionsData.map((eachDevice) => (
          <PowerQualityPageSection
            key={eachDevice.name}
            pqData={eachDevice}
          />
        ))}
      </div>
    </>
  );
}

export default PowerQuality;
