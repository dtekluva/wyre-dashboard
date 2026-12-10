import {fetchEnergyConsumptionLoading, fetchEnergyConsumptionSuccess, fetchLastReadingLoading, fetchLastReadingSuccess, fetchPowerDemandLoading, fetchPowerDemandSuccess, fetchPowerQualityLoading, fetchPowerQualitySuccess} from "./actionCreators";
import dataHttpServices from '../../../services/devices';
import moment from 'moment';
import { jwtDecode } from 'jwt-decode';
import { APIService } from "../../../config/api/apiConfig";

export const fetchEnergyConsumptionData = (userDateRange, options = {}) => async (dispatch) => {
  dispatch(fetchEnergyConsumptionLoading());

  const loggedUserJSON = localStorage.getItem('loggedWyreUser');
  let jwtBranchId;
  const dateToUse = userDateRange && userDateRange.length > 0
    ? `${moment(userDateRange[0]).format('DD-MM-YYYY HH:mm')}/${moment(userDateRange[1]).format('DD-MM-YYYY HH:mm')}`
    : dataHttpServices.endpointDateRange;

  if (loggedUserJSON) {
    const userToken = JSON.parse(loggedUserJSON);
    const user = jwtDecode(userToken.access);
    jwtBranchId = user.branch_id;
  }

  // Prefer the branch the user is viewing; fall back to JWT branch_id.
  const branchId = options.branchId || jwtBranchId;
  const frequency = options.frequency || dataHttpServices.endpointDataTimeInterval;

  if (!branchId) {
    dispatch(fetchEnergyConsumptionSuccess(null));
    dispatch(fetchEnergyConsumptionLoading(false));
    return;
  }

  // Branch endpoint: flat authenticatedData.devices[] (not the big /dashboard/<user_id>/... payload).
  const requestUrl = `dashboard/energy_consumption/${branchId}/${dateToUse}/${frequency}`;
  try {
    const response = await APIService.get(requestUrl);
    const payload = response?.data?.authenticatedData;
    // Backend may return 200 {} when the branch has no client attached.
    dispatch(fetchEnergyConsumptionSuccess(payload && typeof payload === 'object' ? payload : null));
    dispatch(fetchEnergyConsumptionLoading(false));
  } catch (error) {
    dispatch(fetchEnergyConsumptionSuccess(null));
    dispatch(fetchEnergyConsumptionLoading(false));
  }
};

export const fetchPowerQualityData = (userDateRange) => async (dispatch) => {
  dispatch(fetchPowerQualityLoading());

  const loggedUserJSON = localStorage.getItem('loggedWyreUser');
  let branchId;
  const dateToUse = userDateRange && userDateRange.length > 0 ? `${moment(userDateRange[0]).format('DD-MM-YYYY HH:mm') + '/' + moment(userDateRange[1]).format('DD-MM-YYYY HH:mm')}` : dataHttpServices.endpointDateRange
  if (loggedUserJSON) {
    const userToken = JSON.parse(loggedUserJSON);
    const user = jwtDecode(userToken.access)
    branchId = user.branch_id;
  }
  const requestUrl = `dashboard/power_quality/${branchId}/${dateToUse}/${dataHttpServices.endpointDataTimeInterval}`;
  try {
    const response = await APIService.get(requestUrl);
    dispatch(fetchPowerQualitySuccess(response.data));
    dispatch(fetchPowerQualityLoading(false))
  } catch (error) {
    dispatch(fetchPowerQualityLoading(false));
  }
};

export const fetchPowerDemandData = (userDateRange) => async (dispatch) => {
  dispatch(fetchPowerDemandLoading());

  const loggedUserJSON = localStorage.getItem('loggedWyreUser');
  let branchId;
  const dateToUse = userDateRange && userDateRange.length > 0 ? `${moment(userDateRange[0]).format('DD-MM-YYYY HH:mm') + '/' + moment(userDateRange[1]).format('DD-MM-YYYY HH:mm')}` : dataHttpServices.endpointDateRange
  if (loggedUserJSON) {
    const userToken = JSON.parse(loggedUserJSON);
    const user = jwtDecode(userToken.access)
    branchId = user.branch_id;
  }
  const requestUrl = `dashboard/power_demand/${branchId}/${dateToUse}/${dataHttpServices.endpointDataTimeInterval}`;
  try {
    const response = await APIService.get(requestUrl);
    dispatch(fetchPowerDemandSuccess(response.data));
    dispatch(fetchPowerDemandLoading(false))
  } catch (error) {
    dispatch(fetchPowerDemandLoading(false));
  }
};

export const fetchLastReadingData = (userDate) => async (dispatch) => {
  dispatch(fetchLastReadingLoading());

  const loggedUserJSON = localStorage.getItem('loggedWyreUser');
  let branchId;
  const singleDateToUse = userDate && userDate.length > 0 && `${moment(userDate[0]).format('DD-MM-YYYY HH:mm')}`
  if (loggedUserJSON) {
    const userToken = JSON.parse(loggedUserJSON);
    const user = jwtDecode(userToken.access)
    branchId = user.branch_id;
  }
  const requestUrl = `dashboard/last_reading/${branchId}/${singleDateToUse}`;
  try {
    const response = await APIService.get(requestUrl);
    dispatch(fetchLastReadingSuccess(response.data.authenticatedData));
    dispatch(fetchLastReadingLoading(false))
  } catch (error) {
    dispatch(fetchLastReadingLoading(false));
  }
};