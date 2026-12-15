import { useContext, useMemo, useState } from 'react';
import { DatePicker, Button } from 'antd';
import dayjs from 'dayjs';
import moment from 'moment';

import CompleteDataContext from '../../Context';
import dataHttpServices from '../../services/devices';

const { RangePicker } = DatePicker;

const toDayjsRange = (userDateRange) => {
  if (Array.isArray(userDateRange) && userDateRange.length === 2 && userDateRange[0] && userDateRange[1]) {
    return [dayjs(userDateRange[0]), dayjs(userDateRange[1])];
  }
  return [dayjs().startOf('month').startOf('day'), dayjs()];
};

function ParametersChartEmptyState({
  title = 'No chart data',
  message = 'No readings for this device in the selected date range.',
}) {
  const {
    userDateRange,
    setUserDateRange,
    setSelectedDateRange,
  } = useContext(CompleteDataContext);

  const initialRange = useMemo(() => toDayjsRange(userDateRange), [userDateRange]);
  const [draftRange, setDraftRange] = useState(initialRange);

  const applyRange = () => {
    if (!draftRange?.[0] || !draftRange?.[1]) return;

    const start = moment(draftRange[0].toISOString());
    const end = moment(draftRange[1].toISOString());

    dataHttpServices.setEndpointDateRange([start, end]);
    setUserDateRange([start, end]);
    setSelectedDateRange([
      draftRange[0].format('DD-MM-YYYY HH:mm'),
      draftRange[1].format('DD-MM-YYYY HH:mm'),
    ]);
  };

  return (
    <div className="parameters-chart-empty">
      <p className="parameters-chart-empty__title">{title}</p>
      <p className="parameters-chart-empty__message">{message}</p>

      <div className="parameters-chart-empty__query">
        <p className="parameters-chart-empty__query-label">Try another date range</p>
        <div className="parameters-chart-empty__query-controls">
          <RangePicker
            className="parameters-chart-empty__range-picker"
            value={draftRange}
            showTime={{ format: 'HH:mm' }}
            format="DD-MM-YYYY HH:mm"
            allowClear={false}
            onChange={(value) => {
              if (value?.[0] && value?.[1]) {
                setDraftRange(value);
              }
            }}
            presets={[
              {
                label: 'Today',
                value: [dayjs().startOf('day'), dayjs()],
              },
              {
                label: 'Past Week',
                value: [dayjs().subtract(7, 'day').startOf('day'), dayjs()],
              },
              {
                label: 'Past Month',
                value: [dayjs().subtract(1, 'month').startOf('day'), dayjs()],
              },
              {
                label: 'This Month',
                value: [dayjs().startOf('month').startOf('day'), dayjs()],
              },
            ]}
          />
          <Button
            type="primary"
            className="parameters-chart-empty__apply-button"
            onClick={applyRange}
          >
            Apply
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ParametersChartEmptyState;
