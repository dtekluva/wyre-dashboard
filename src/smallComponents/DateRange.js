import { useContext } from 'react';
import dayjs from 'dayjs';
import moment from 'moment';
import CompleteDataContext from '../Context';

const DateRange = () => {
  const { selectedDateRange, userDateRange } = useContext(CompleteDataContext);

  const dateRangeStyles = {
    color: '#646464',
    width: '260px',
  };

  const rangeStyles = {
    fontSize: '13px',
    width: 'auto',
  };

  const convertStartDate = (dateRangeStart) => {
    if (dateRangeStart && dateRangeStart.length > 0) {
      const dateString = moment(dateRangeStart, 'DD-MM-YYYY HH:mm').format('YYYY-MM');
      return dayjs(dateString).format('MMMM-YYYY');
    }
  };
  const convertEndDate = (dateRangeEnd) => {
    if (dateRangeEnd && dateRangeEnd.length > 0) {
      const dateString = moment(dateRangeEnd, 'DD-MM-YYYY HH:mm').format('YYYY-MM');
      return dayjs(dateString).format('MMMM-YYYY');
    }
  };

  const hasSelectedRange =
    Array.isArray(selectedDateRange) &&
    selectedDateRange.length === 2 &&
    selectedDateRange[0] &&
    selectedDateRange[1];

  const hasUserRange =
    Array.isArray(userDateRange) && userDateRange.length === 2 && userDateRange[0];

  const fallbackLabel = hasUserRange
    ? `${dayjs(userDateRange[0]).format('MMMM-YYYY')} — ${dayjs(userDateRange[1]).format('MMMM-YYYY')}`
    : dayjs().format('MMMM-YYYY');

  return (
    <div style={dateRangeStyles}>
      {!hasSelectedRange && (userDateRange === null || userDateRange.length === 0) ? (
        <div style={rangeStyles}>
          <span>{fallbackLabel}</span>
        </div>
      ) : (
        <div style={rangeStyles}>
          <span>(</span>
          <span>{convertStartDate(selectedDateRange?.[0]) || fallbackLabel}</span>
          <span style={{ marginLeft: '10px', marginRight: '10px' }}> — </span>
          <span>{convertEndDate(selectedDateRange?.[1]) || fallbackLabel}</span>
          <span>)</span>
        </div>
      )}
    </div>
  );
};

export default DateRange;
