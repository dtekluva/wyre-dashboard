import dayjs from 'dayjs';

// Handle determination of token
let token = undefined;

const setToken = (newToken) => {
  token = `bearer ${newToken}`;
};

// Handle determination of userID
let userId = '';

const setUserId = (newUserId) => {
  userId = newUserId;
};

// Method for converting dates to endpoint format
const convertDateRangeToEndpointFormat = (dateObjects) =>
  dateObjects
    .map((eachDateObject) => eachDateObject.format('DD-MM-YYYY HH:mm'))
    .join('/');

const getDefaultEndpointDateRange = () =>
  convertDateRangeToEndpointFormat([dayjs().startOf('month'), dayjs()]);

// null means "use a fresh start-of-month → now" on every read.
// Avoids freezing yesterday's "now" for the life of a long-running tab/HMR session.
let endpointDateRangeOverride = null;

const getEndpointDateRange = () =>
  endpointDateRangeOverride || getDefaultEndpointDateRange();

const setEndpointDateRange = (newEndpointDateRange) => {
  endpointDateRangeOverride = newEndpointDateRange
    ? convertDateRangeToEndpointFormat(newEndpointDateRange)
    : null;
};

// Handle Manipulation of time interval for url
let endpointDataTimeInterval = 'hourly';

const setEndpointDataTimeInterval = (newEndpointDataTimeInterval) => {
  endpointDataTimeInterval = newEndpointDataTimeInterval;
};

// eslint-disable-next-line
export default {
  setToken,
  setUserId,
  setEndpointDateRange,
  getEndpointDateRange,
  setEndpointDataTimeInterval,
  convertDateRangeToEndpointFormat,
  // Getter so callers of `.endpointDateRange` always see a live value.
  get endpointDateRange() {
    return getEndpointDateRange();
  },
  userId,
  token,
  endpointDataTimeInterval,
};
