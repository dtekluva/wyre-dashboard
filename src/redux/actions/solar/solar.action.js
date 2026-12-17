import { APIService } from "../../../config/api/apiConfig";
import { jwtDecode } from 'jwt-decode';
import { getMonthYear } from "../../../helpers/genericHelpers";
import {
  getWeatherReadingsLoading,
  getWeatherReadingsSuccess,
  getComponentsTableLoading,
  getComponentsTableSuccess,
  getInverterGridsLoading,
  getInverterGridsSuccess,
  getConsumptionChartLoading,
  getConsumptionChartSuccess,
  getPvProductionChartLoading,
  getPvProductionChartSuccess,
  getBatteryChartLoading,
  getBatteryChartSuccess,
  getSolarLiveLoading,
  getSolarLiveSuccess,
} from "./actionCreators";

const getSolarBranchId = () => {
  const loggedUserJSON = localStorage.getItem('loggedWyreUser');
  if (!loggedUserJSON) return null;
  const userToken = JSON.parse(loggedUserJSON);
  const user = jwtDecode(userToken.access);
  return user.branch_id;
};

// Latest-request-wins guards: a newer request for the same card makes older
// responses stale, so a slow reply can never overwrite a newer selection.
const requestSeq = { yield: 0, consumption: 0, pv: 0, battery: 0 };

const unwrapSolarPayload = (response) => response.data?.data ?? response.data;

export const fetchWeatherReadingsData = () => async (dispatch) => {
  dispatch(getWeatherReadingsLoading());
  const branchId = getSolarBranchId();
  if (!branchId) {
    dispatch(getWeatherReadingsLoading(false));
    return;
  }
  const requestUrl = `solar/overview/${branchId}/`;
  try {
    const response = await APIService.get(requestUrl);
    dispatch(getWeatherReadingsSuccess(response.data));
    dispatch(getWeatherReadingsLoading(false));
  } catch (error) {
    dispatch(getWeatherReadingsLoading(false));
  }
};

const yieldQueryFromFilter = (filter) => {
  if (!filter) return "";

  const year = Number(filter.year);
  const month = Number(filter.month);
  const hasDay = filter.day != null && filter.day !== "";
  const day = hasDay ? Number(filter.day) : null;

  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return null;
  }
  if (hasDay) {
    if (!Number.isInteger(day) || day < 1 || day > 31) return null;
    const probe = new Date(year, month - 1, day);
    if (
      probe.getFullYear() !== year
      || probe.getMonth() !== month - 1
      || probe.getDate() !== day
    ) {
      return null;
    }
  }

  const params = new URLSearchParams();
  params.set("year", String(year));
  params.set("month", String(month));
  if (hasDay) params.set("day", String(day));
  return `?${params.toString()}`;
};

const readYieldError = (error) => {
  const apiError = error?.response?.data?.error;
  if (typeof apiError === "string" && apiError.trim()) return apiError.trim();
  return "That date could not be loaded.";
};

export const fetchComponentsTableData = (filter) => async (dispatch) => {
  const query = yieldQueryFromFilter(filter);
  if (query == null) {
    return { ok: false, message: "Choose a valid month or day." };
  }

  dispatch(getComponentsTableLoading());
  const branchId = getSolarBranchId();
  if (!branchId) {
    dispatch(getComponentsTableLoading(false));
    return { ok: false, message: "No branch selected." };
  }
  const requestUrl = `solar/yield/${branchId}/${query}`;
  const seq = ++requestSeq.yield;
  try {
    const response = await APIService.get(requestUrl);
    if (seq !== requestSeq.yield) return { ok: true, stale: true };
    dispatch(getComponentsTableSuccess(unwrapSolarPayload(response)));
    dispatch(getComponentsTableLoading(false));
    return { ok: true };
  } catch (error) {
    if (seq !== requestSeq.yield) return { ok: true, stale: true };
    dispatch(getComponentsTableLoading(false));
    return { ok: false, message: readYieldError(error) };
  }
};

export const fetchInverterGridsData = () => async (dispatch) => {
  dispatch(getInverterGridsLoading());
  const branchId = getSolarBranchId();
  if (!branchId) {
    dispatch(getInverterGridsLoading(false));
    return;
  }
  const requestUrl = `solar/site-status/${branchId}/`;
  try {
    const response = await APIService.get(requestUrl);
    dispatch(getInverterGridsSuccess(response.data));
    dispatch(getInverterGridsLoading(false));
  } catch (error) {
    dispatch(getInverterGridsLoading(false));
  }
};

export const fetchSolarLiveData = ({ silent = false } = {}) => async (dispatch) => {
  if (!silent) {
    dispatch(getSolarLiveLoading(true));
  }
  const branchId = getSolarBranchId();
  if (!branchId) {
    if (!silent) dispatch(getSolarLiveLoading(false));
    return;
  }
  const requestUrl = `solar/live/${branchId}/`;
  try {
    const response = await APIService.get(requestUrl);
    dispatch(getSolarLiveSuccess(unwrapSolarPayload(response)));
    if (!silent) dispatch(getSolarLiveLoading(false));
  } catch (error) {
    if (!silent) dispatch(getSolarLiveLoading(false));
  }
};

export const fetchConsumptionsData = (date, day) => async (dispatch) => {
  dispatch(getConsumptionChartLoading());
  const { month, year } = getMonthYear(date);
  const branchId = getSolarBranchId();
  if (!branchId) {
    dispatch(getConsumptionChartLoading(false));
    return;
  }
  const initUrl = `solar/${branchId}/consumption-hourly-plot/?month=${month}&year=${year}`;
  const reqUrl = day ? `${initUrl}&day=${day}` : initUrl;
  const seq = ++requestSeq.consumption;
  try {
    const response = await APIService.get(reqUrl);
    if (seq !== requestSeq.consumption) return;
    dispatch(getConsumptionChartSuccess(unwrapSolarPayload(response)));
    dispatch(getConsumptionChartLoading(false));
  } catch (error) {
    if (seq !== requestSeq.consumption) return;
    dispatch(getConsumptionChartLoading(false));
  }
};

export const fetchPvProductionData = (date, day) => async (dispatch) => {
  dispatch(getPvProductionChartLoading());
  const { month, year } = getMonthYear(date);
  const branchId = getSolarBranchId();
  if (!branchId) {
    dispatch(getPvProductionChartLoading(false));
    return;
  }
  const initUrl = `solar/${branchId}/pv-production-hourly-plot/?month=${month}&year=${year}`;
  const reqUrl = day ? `${initUrl}&day=${day}` : initUrl;
  const seq = ++requestSeq.pv;
  try {
    const response = await APIService.get(reqUrl);
    if (seq !== requestSeq.pv) return;
    dispatch(getPvProductionChartSuccess(unwrapSolarPayload(response)));
    dispatch(getPvProductionChartLoading(false));
  } catch (error) {
    if (seq !== requestSeq.pv) return;
    dispatch(getPvProductionChartLoading(false));
  }
};

export const fetchBatterySystemData = (date, day) => async (dispatch) => {
  dispatch(getBatteryChartLoading());
  const { month, year } = getMonthYear(date);
  const branchId = getSolarBranchId();
  if (!branchId) {
    dispatch(getBatteryChartLoading(false));
    return;
  }
  const initUrl = `solar/${branchId}/battery-backup-hourly-plot/?month=${month}&year=${year}`;
  const reqUrl = day ? `${initUrl}&day=${day}` : initUrl;
  const seq = ++requestSeq.battery;
  try {
    const response = await APIService.get(reqUrl);
    if (seq !== requestSeq.battery) return;
    dispatch(getBatteryChartSuccess(unwrapSolarPayload(response)));
    dispatch(getBatteryChartLoading(false));
  } catch (error) {
    if (seq !== requestSeq.battery) return;
    dispatch(getBatteryChartLoading(false));
  }
};
