import {
  fetchEnergyConsumptionLoading,
  fetchEnergyConsumptionSuccess,
  fetchLastReadingLoading,
  fetchLastReadingSuccess,
  fetchPowerDemandLoading,
  fetchPowerDemandSuccess,
  fetchPowerQualityLoading,
  fetchPowerQualitySuccess,
  fetchTimeOfUseLoading,
  fetchTimeOfUseSuccess,
  fetchDeviceUsageLoading,
  fetchDeviceUsageSuccess,
} from "./actionCreators";
import dataHttpServices from '../../../services/devices';
import moment from 'moment';
import { jwtDecode } from 'jwt-decode';
import { APIService } from "../../../config/api/apiConfig";

const getJwtBranchId = () => {
  const loggedUserJSON = localStorage.getItem('loggedWyreUser');
  if (!loggedUserJSON) return undefined;
  const userToken = JSON.parse(loggedUserJSON);
  const user = jwtDecode(userToken.access);
  return user.branch_id;
};

const formatDateRange = (userDateRange) =>
  userDateRange && userDateRange.length > 0
    ? `${moment(userDateRange[0]).format('DD-MM-YYYY HH:mm')}/${moment(userDateRange[1]).format('DD-MM-YYYY HH:mm')}`
    : dataHttpServices.getEndpointDateRange();

const resolveBranchId = (options = {}) => options.branchId || getJwtBranchId();

const resolveFrequency = (options = {}) =>
  options.frequency || dataHttpServices.endpointDataTimeInterval;

export const fetchEnergyConsumptionData = (userDateRange) => async (dispatch) => {
  dispatch(fetchEnergyConsumptionLoading());

  const branchId = getJwtBranchId();
  const dateToUse = formatDateRange(userDateRange);
  const requestUrl = `dashboard/energy_consumption/${branchId}/${dateToUse}/${dataHttpServices.endpointDataTimeInterval}`;
  try {
    const response = await APIService.get(requestUrl);
    dispatch(fetchEnergyConsumptionSuccess(response.data.authenticatedData));
    dispatch(fetchEnergyConsumptionLoading(false));
  } catch (error) {
    dispatch(fetchEnergyConsumptionLoading(false));
  }
};

export const fetchPowerQualityData = (userDateRange, options = {}) => async (dispatch) => {
  dispatch(fetchPowerQualityLoading());

  const branchId = resolveBranchId(options);
  const frequency = resolveFrequency(options);
  const dateToUse = formatDateRange(userDateRange);

  if (!branchId) {
    dispatch(fetchPowerQualitySuccess(null));
    dispatch(fetchPowerQualityLoading(false));
    return;
  }

  // Trailing slash required by backend. Flat authenticatedData.devices[].
  const requestUrl = `dashboard/power_quality/${branchId}/${dateToUse}/${frequency}/`;
  try {
    const response = await APIService.get(requestUrl);
    const payload = response?.data?.authenticatedData;
    dispatch(fetchPowerQualitySuccess(payload && typeof payload === 'object' ? payload : null));
    dispatch(fetchPowerQualityLoading(false));
  } catch (error) {
    dispatch(fetchPowerQualitySuccess(null));
    dispatch(fetchPowerQualityLoading(false));
  }
};

export const fetchPowerDemandData = (userDateRange, options = {}) => async (dispatch) => {
  dispatch(fetchPowerDemandLoading());

  const branchId = resolveBranchId(options);
  const frequency = resolveFrequency(options);
  const dateToUse = formatDateRange(userDateRange);

  if (!branchId) {
    dispatch(fetchPowerDemandSuccess(null));
    dispatch(fetchPowerDemandLoading(false));
    return;
  }

  // Trailing slash required by backend. Flat authenticatedData.devices[].
  const requestUrl = `dashboard/power_demand/${branchId}/${dateToUse}/${frequency}/`;
  try {
    const response = await APIService.get(requestUrl);
    const payload = response?.data?.authenticatedData;
    dispatch(fetchPowerDemandSuccess(payload && typeof payload === 'object' ? payload : null));
    dispatch(fetchPowerDemandLoading(false));
  } catch (error) {
    dispatch(fetchPowerDemandSuccess(null));
    dispatch(fetchPowerDemandLoading(false));
  }
};

export const fetchLastReadingData = (userDate, options = {}) => async (dispatch) => {
  dispatch(fetchLastReadingLoading());

  const branchId = resolveBranchId(options);

  // Accept either a formatted date string or a [start, end] range (uses start only).
  let singleDateToUse;
  if (typeof userDate === 'string' && userDate.trim()) {
    singleDateToUse = userDate.trim();
  } else if (Array.isArray(userDate) && userDate.length > 0) {
    singleDateToUse = moment(userDate[0]).format('DD-MM-YYYY HH:mm');
  } else {
    singleDateToUse = moment().format('DD-MM-YYYY HH:mm');
  }

  if (!branchId) {
    dispatch(fetchLastReadingSuccess(null));
    dispatch(fetchLastReadingLoading(false));
    return;
  }

  // Path has only a start date; no trailing slash. Source devices only.
  const requestUrl = `dashboard/last_reading/${branchId}/${singleDateToUse}`;
  try {
    const response = await APIService.get(requestUrl);
    const payload = response?.data?.authenticatedData;
    dispatch(fetchLastReadingSuccess(payload && typeof payload === 'object' ? payload : null));
    dispatch(fetchLastReadingLoading(false));
  } catch (error) {
    dispatch(fetchLastReadingSuccess(null));
    dispatch(fetchLastReadingLoading(false));
  }
};

export const fetchTimeOfUseData = (userDateRange, options = {}) => async (dispatch) => {
  dispatch(fetchTimeOfUseLoading());

  const branchId = resolveBranchId(options);
  const dateToUse = formatDateRange(userDateRange);

  if (!branchId) {
    dispatch(fetchTimeOfUseSuccess(null));
    dispatch(fetchTimeOfUseLoading(false));
    return;
  }

  // Trailing slash required. No frequency. Returns authenticatedData.time_of_use_table.
  const requestUrl = `dashboard/time_of_use/${branchId}/${dateToUse}/`;
  try {
    const response = await APIService.get(requestUrl);
    const payload = response?.data?.authenticatedData;
    dispatch(fetchTimeOfUseSuccess(payload && typeof payload === 'object' ? payload : null));
    dispatch(fetchTimeOfUseLoading(false));
  } catch (error) {
    dispatch(fetchTimeOfUseSuccess(null));
    dispatch(fetchTimeOfUseLoading(false));
  }
};

export const fetchDeviceUsageData = (userDateRange, options = {}) => async (dispatch) => {
  dispatch(fetchDeviceUsageLoading());

  const branchId = resolveBranchId(options);
  const frequency = resolveFrequency(options);
  const dateToUse = formatDateRange(userDateRange);

  if (!branchId) {
    dispatch(fetchDeviceUsageSuccess(null));
    dispatch(fetchDeviceUsageLoading(false));
    return;
  }

  // No trailing slash. Usage hours live under branches[0].
  const requestUrl = `dashboard/device_usage/${branchId}/${dateToUse}/${frequency}`;
  try {
    const response = await APIService.get(requestUrl);
    const payload = response?.data?.authenticatedData;
    dispatch(fetchDeviceUsageSuccess(payload && typeof payload === 'object' ? payload : null));
    dispatch(fetchDeviceUsageLoading(false));
  } catch (error) {
    dispatch(fetchDeviceUsageSuccess(null));
    dispatch(fetchDeviceUsageLoading(false));
  }
};
