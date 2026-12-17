import { useEffect, useRef, useState } from "react";
import { Card, Row, Col, Select, Tabs, DatePicker, Spin, Modal, notification } from "antd";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
} from "recharts";
import productionImg from "../assets/icons/production.png";
import capacityImg from "../assets/icons/capacity.png";
import parametersImg from "../assets/icons/parameterIcon.png";
import batteryImg from "../assets/icons/battery.png";
import gridImg from "../assets/icons/grid.png";
import usageImg from "../assets/icons/usage.png";
import generatorImg from "../assets/icons/generator.svg";
import locationLogo from "../assets/icons/locationIcon.png";
import sunLogo from "../assets/icons/sunIcon.png";
import { motion } from "framer-motion"; // Node12-safe import
import BreadCrumb from "../components/BreadCrumb";
import {
  fetchBatterySystemData,
  fetchComponentsTableData,
  fetchConsumptionsData,
  fetchPvProductionData,
  fetchSolarLiveData,
  fetchWeatherReadingsData,
} from "../redux/actions/solar/solar.action";
import { connect } from "react-redux";
import dayjs from "dayjs";

const breadCrumbRoutes = [
  { url: "/", name: "Home", id: 1 },
  { url: "#", name: "Solar Overview", id: 2 },
];

const SOLAR_LIVE_POLL_DEFAULT_SECONDS = 5 * 60;
const SOLAR_LIVE_INACTIVITY_MS = 15 * 60 * 1000;

const getSolarLivePollIntervalMs = (refreshIntervalSeconds) => {
  const seconds = Number(refreshIntervalSeconds);
  if (Number.isFinite(seconds) && seconds > 0) {
    return seconds * 1000;
  }
  return SOLAR_LIVE_POLL_DEFAULT_SECONDS * 1000;
};

const { Option } = Select;

  //  CircleGauge (Segmented SVG)
const CircleGauge = ({ value, max, percentage, size = 200, segments = 48 }) => {
  const cx = size / 2;
  const cy = size / 2;
  const inner = size * 0.34; // inner radius for ticks start
  const outer = size * 0.45; // outer radius for ticks end
  const activeSegments = Math.round((percentage / 100) * segments);

  return (
    <svg
      className="circle-gauge"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-label={`Gauge ${percentage}%`}
    >
      <defs>
        <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#7B61FF" stopOpacity="1" />
          <stop offset="100%" stopColor="#6C4CFF" stopOpacity="1" />
        </linearGradient>

        <filter id="gaugeShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="8" stdDeviation="12" floodColor="#7B61FF" floodOpacity="0.07" />
        </filter>
      </defs>

      <g transform={`translate(${cx},${cy})`} filter="url(#gaugeShadow)">
        {Array.from({ length: segments }).map((_, i) => {
          const angle = (i / segments) * Math.PI * 2 - Math.PI / 2; // start top
          const x1 = inner * Math.cos(angle);
          const y1 = inner * Math.sin(angle);
          const x2 = outer * Math.cos(angle);
          const y2 = outer * Math.sin(angle);
          const active = i < activeSegments;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={active ? "url(#gaugeGrad)" : "#E6E9EE"}
              strokeWidth={active ? 6 : 4}
              strokeLinecap="round"
              opacity={active ? 1 : 0.6}
            />
          );
        })}

        <circle r={inner - 12} fill="#fff" />
        <text y={-6} textAnchor="middle" fontSize="22" fontWeight="700" fill="#111827">
          {percentage}%
        </text>
        <text y={16} textAnchor="middle" fontSize="12" fill="#6B7280">
          Power
        </text>
      </g>
    </svg>
  );
};

const formatSummaryNumber = (val, decimals = 0) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return "0";
  return num.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

const lagosTodayParts = () => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const read = (type) => Number(parts.find((part) => part.type === type)?.value);
  return { year: read("year"), month: read("month"), day: read("day") };
};

const isAfterLagosToday = (current, granularity) => {
  if (!current) return false;
  const today = lagosTodayParts();
  const year = current.year();
  const month = current.month() + 1;
  if (year > today.year) return true;
  if (year < today.year) return false;
  if (month > today.month) return true;
  if (granularity === "month" || month < today.month) return false;
  return current.date() > today.day;
};

const isYieldDateFiltered = (yieldData) => {
  const year = Number(yieldData?.filter?.year);
  const month = Number(yieldData?.filter?.month);
  return Number.isInteger(year) && year > 0 && Number.isInteger(month) && month >= 1 && month <= 12;
};

const isYieldDayFiltered = (yieldData) => {
  if (!isYieldDateFiltered(yieldData)) return false;
  const day = Number(yieldData.filter.day);
  return Number.isInteger(day) && day >= 1 && day <= 31;
};

const formatYieldWindowFromFilter = (filter) => {
  if (!filter?.year || !filter?.month) return "";
  const start = dayjs(new Date(filter.year, filter.month - 1, 1));
  if (!start.isValid()) return "";
  if (filter.day) {
    return dayjs(new Date(filter.year, filter.month - 1, filter.day)).format("DD MMM YYYY");
  }
  const today = lagosTodayParts();
  const lastDay = start.daysInMonth();
  const endDay = filter.year === today.year && filter.month === today.month
    ? Math.min(lastDay, today.day)
    : lastDay;
  const end = dayjs(new Date(filter.year, filter.month - 1, endDay));
  return `${start.format("DD MMM YYYY")} – ${end.format("DD MMM YYYY")}`;
};

const getYieldWindowLabel = (yieldData) => {
  const fromApi = yieldData?.generation?.total?.period_label;
  if (typeof fromApi === "string" && fromApi.trim()) return fromApi.trim();
  return formatYieldWindowFromFilter(yieldData?.filter);
};

const formatDemandAt = (value, timeOnly) => {
  if (value == null || value === "") return null;
  const raw = String(value).trim();
  const timeMatch = raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (timeMatch) {
    return `${timeMatch[1].padStart(2, "0")}:${timeMatch[2]}`;
  }
  const parsed = dayjs(raw);
  if (!parsed.isValid()) return null;
  return timeOnly ? parsed.format("HH:mm") : parsed.format("DD MMM, HH:mm");
};

const sameYieldFilter = (left, right) => {
  if (!left && !right) return true;
  if (!left || !right) return false;
  return left.year === right.year
    && left.month === right.month
    && (left.day ?? null) === (right.day ?? null);
};

const isBatteryPlotPayload = (payload) =>
  payload != null && typeof payload === "object" && !Array.isArray(payload);

const getBatteryHourChargeKw = (hour) => {
  if (!isBatteryPlotPayload(hour)) return 0;
  return (
    hour.battery_charge_kW
    ?? hour.battery_charge_kw
    ?? hour.battery_charge_kwh
    ?? 0
  );
};

const getBatteryHourDischargeKw = (hour) => {
  if (!isBatteryPlotPayload(hour)) return 0;
  return (
    hour.battery_discharge_kW
    ?? hour.battery_discharge_kw
    ?? hour.battery_discharge_kwh
    ?? 0
  );
};

const getBatteryDayTotalChargeKw = (payload) => {
  if (!isBatteryPlotPayload(payload)) return null;
  if (payload.total_battery_charge_kW != null) return payload.total_battery_charge_kW;
  if (payload.total_battery_charge_kw != null) return payload.total_battery_charge_kw;
  if (payload.total_battery_charge_kwh != null) return payload.total_battery_charge_kwh;
  return null;
};

const getBatteryDayTotalDischargeKw = (payload) => {
  if (!isBatteryPlotPayload(payload)) return null;
  if (payload.total_battery_discharge_kW != null) return payload.total_battery_discharge_kW;
  if (payload.total_battery_discharge_kw != null) return payload.total_battery_discharge_kw;
  if (payload.total_battery_discharge_kwh != null) return payload.total_battery_discharge_kwh;
  return null;
};

const mapLiveToFlowData = (live) => {
  if (!live) return {};
  return {
    pv: live.pv,
    battery: live.battery,
    grid: live.grid,
    load: live.load,
    generator_power: live.generator_power,
  };
};

const ChartDayStatBadge = ({ label, value, unit, subLabel, variant = "default" }) => (
  <div className={`solar-chart-stat-badge solar-chart-stat-badge--${variant}`}>
    <div className="solar-chart-stat-badge__label">{label}</div>
    <div className="solar-chart-stat-badge__value">
      {value} <span>{unit}</span>
    </div>
    {subLabel ? <div className="solar-chart-stat-badge__sub">{subLabel}</div> : null}
  </div>
);

const BatteryChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;

  const point = payload[0]?.payload ?? {};
  const chargeEntry = payload.find((entry) => entry.dataKey === "battery_charge");
  const dischargeEntry = payload.find((entry) => entry.dataKey === "battery_discharge");

  return (
    <div className="solar-battery-chart-tooltip">
      <div className="solar-battery-chart-tooltip__time">{label}</div>
      {chargeEntry ? (
        <div className="solar-battery-chart-tooltip__row solar-battery-chart-tooltip__row--charge">
          battery_charge: {formatSummaryNumber(chargeEntry.value, 1)} kW
        </div>
      ) : null}
      {dischargeEntry ? (
        <div className="solar-battery-chart-tooltip__row solar-battery-chart-tooltip__row--discharge">
          battery_discharge: {formatSummaryNumber(dischargeEntry.value, 1)} kW
        </div>
      ) : null}
      {point.soc_pct != null ? (
        <div className="solar-battery-chart-tooltip__soc">
          SOC (State of Charge): {formatSummaryNumber(point.soc_pct, 1)}%
        </div>
      ) : null}
    </div>
  );
};

const BatteryFlowIcon = ({ direction = "down", color = "#7B61FF" }) => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
    <rect x="0.5" y="0.5" width="13" height="13" rx="2" fill={color} stroke={color} />
    <path
      d={direction === "down" ? "M7 3.5 L7 10.5 M4.5 8 L7 10.5 L9.5 8" : "M7 10.5 L7 3.5 M4.5 6 L7 3.5 L9.5 6"}
      fill="none"
      stroke="#fff"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const getBatteryFlowMetric = (item, flow) => {
  const prefix = flow === "charged" ? "charge" : "discharge";
  return {
    kwh: item?.[`${prefix}_kwh`] ?? 0,
    cost: item?.[`${prefix}_cost`] ?? 0,
  };
};

const parseBatteryReferenceDate = (value) => {
  if (value == null || value === "") return null;

  const direct = dayjs(value);
  if (direct.isValid()) return direct;

  if (typeof value === "string") {
    const trimmed = value.trim();
    const parsedFromNative = dayjs(new Date(trimmed));
    if (parsedFromNative.isValid()) return parsedFromNative;
  }

  return null;
};

const formatBatterySinceLabel = (value) => {
  if (value == null || value === "") return "";

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^since\s/i.test(trimmed)) {
      return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    }

    const startPart = trimmed.split(/\s*[\u2010-\u2015\u2212–—-]\s*/)[0]?.trim();
    const parsed = parseBatteryReferenceDate(startPart || trimmed);
    if (parsed) {
      return `Since ${parsed.format("DD MMM YYYY")}`;
    }
  }

  const parsed = parseBatteryReferenceDate(value);
  if (parsed) {
    return `Since ${parsed.format("DD MMM YYYY")}`;
  }

  return "";
};

const resolveYieldPayload = (tableContentsData) => {
  if (!tableContentsData) return {};
  if (tableContentsData.battery) return tableContentsData;
  if (tableContentsData.data?.battery) return tableContentsData.data;
  return tableContentsData;
};

const getBatteryTotalSinceLabel = (item = {}, batteryData = {}, yieldData = {}) => {
  const candidates = [
    batteryData.since,
    batteryData.since_date,
    batteryData.total_since,
    batteryData.total_since_date,
    batteryData.tracking_start_date,
    batteryData.total_start_date,
    batteryData.start_date,
    batteryData.total_date_range,
    batteryData.date_range,
    batteryData.total?.since,
    batteryData.total?.since_date,
    batteryData.total?.start_date,
    batteryData.total?.from_date,
    batteryData.total?.date_range,
    batteryData.total?.period,
    batteryData.total?.date_label,
    item.since,
    item.since_date,
    item.start_date,
    item.from_date,
    item.date_range,
    item.period,
    item.date_label,
    yieldData.since,
    yieldData.since_date,
    yieldData.total_since,
    yieldData.total_since_date,
    yieldData.tracking_start_date,
    yieldData.battery_since,
    yieldData.battery_since_date,
    yieldData.generation?.total?.since_date,
    yieldData.generation?.total?.start_date,
    yieldData.generation?.total?.date_range,
  ];

  for (const candidate of candidates) {
    const label = formatBatterySinceLabel(candidate);
    if (label) return label;
  }

  return "";
};

const getBatteryDateRange = (periodKey, item = {}, batteryData = {}, yieldData = {}) => {
  if (periodKey !== "total") return "";
  const periodLabel = yieldData?.generation?.total?.period_label;
  if (typeof periodLabel === "string" && periodLabel.trim()) return periodLabel.trim();
  return getBatteryTotalSinceLabel(item, batteryData, yieldData);
};

const BatteryTabContent = ({ batteryData = {}, yieldData = {}, dateFilter = null }) => {
  const filtered = isYieldDateFiltered(yieldData) || Boolean(dateFilter?.year && dateFilter?.month);
  const periods = filtered
    ? [{ key: "total", label: getYieldWindowLabel(yieldData) || formatYieldWindowFromFilter(dateFilter) || "Total" }]
    : [
      { key: "total", label: "Total" },
      { key: "today", label: "Today" },
      { key: "monthly", label: "Current Month" },
    ];

  return (
    <div className={`battery-tab-content${filtered ? " is-filtered" : ""}`}>
      <div className="battery-tab-grid battery-tab-grid--header">
        <div />
        <div className="battery-tab-col-heading battery-tab-col-heading--charged">
          <BatteryFlowIcon direction="down" color="#7B61FF" />
          <span>CHARGED · IN</span>
        </div>
        <div className="battery-tab-col-heading battery-tab-col-heading--discharged">
          <BatteryFlowIcon direction="up" color="#58B90A" />
          <span>DISCHARGED · OUT</span>
        </div>
      </div>

      {periods.map(({ key, label }) => {
        const item = batteryData[key] || {};
        const charged = getBatteryFlowMetric(item, "charged");
        const discharged = getBatteryFlowMetric(item, "discharged");
        const dateRange = getBatteryDateRange(key, item, batteryData, yieldData);

        return (
          <div key={key} className="battery-tab-row">
            <div className="battery-tab-period">
              <div className={`battery-tab-period-label${filtered ? " battery-tab-period-label--window" : ""}`}>
                {label}
              </div>
              {!filtered && key === "total" && dateRange ? (
                <div className="battery-tab-period-range">{dateRange}</div>
              ) : null}
            </div>

            <div className="battery-tab-metric battery-tab-metric--charged">
              <div className="battery-tab-kwh">
                {formatSummaryNumber(charged.kwh, 1)} <span>kWh</span>
              </div>
            </div>

            <div className="battery-tab-metric battery-tab-metric--discharged">
              <div className="battery-tab-kwh">
                {formatSummaryNumber(discharged.kwh, 1)} <span>kWh</span>
              </div>
            </div>
          </div>
        );
      })}

      <div className="battery-tab-legend">
        <div className="battery-tab-legend-item">
          <BatteryFlowIcon direction="down" color="#7B61FF" />
          <span>Charged = energy stored into the battery</span>
        </div>
        <div className="battery-tab-legend-item">
          <BatteryFlowIcon direction="up" color="#58B90A" />
          <span>Discharged = energy delivered from the battery</span>
        </div>
      </div>
    </div>
  );
};

const PowerDemandMetricCell = ({ kw, at, variant, timeOnly = false }) => {
  const atLabel = formatDemandAt(at, timeOnly);
  return (
    <div className={`power-demand-cell power-demand-cell--${variant}`}>
      <div className="power-demand-kw">
        {formatSummaryNumber(kw, 3)} <span>kW</span>
      </div>
      {atLabel ? <div className="power-demand-at">{atLabel}</div> : null}
    </div>
  );
};

const PowerDemandTabContent = ({ powerDemand = {}, yieldData = {}, dateFilter = null }) => {
  const filtered = isYieldDateFiltered(yieldData) || Boolean(dateFilter?.year && dateFilter?.month);
  const timeOnly = isYieldDayFiltered(yieldData) || Boolean(dateFilter?.day);
  const periods = filtered
    ? [{ key: "total", label: getYieldWindowLabel(yieldData) || formatYieldWindowFromFilter(dateFilter) || "Total" }]
    : [
      { key: "today", label: "Today" },
      { key: "monthly", label: "Current Month" },
      { key: "total", label: "Total" },
    ];

  return (
    <div className={`power-demand-tab-content${filtered ? " is-filtered" : ""}`}>
      <div className="power-demand-grid power-demand-grid--header">
        <div />
        <div className="power-demand-col-heading power-demand-col-heading--max">Max</div>
        <div className="power-demand-col-heading power-demand-col-heading--min">Min</div>
        <div className="power-demand-col-heading power-demand-col-heading--avg">Avg</div>
      </div>

      {periods.map(({ key, label }) => {
        const item = powerDemand[key] || {};
        return (
          <div key={key} className="power-demand-grid power-demand-row">
            <div className={`power-demand-period-label${filtered ? " power-demand-period-label--window" : ""}`}>
              {label}
            </div>
            <PowerDemandMetricCell kw={item.max_kw} at={item.max_at} variant="max" timeOnly={timeOnly} />
            <PowerDemandMetricCell kw={item.min_kw} at={item.min_at} variant="min" timeOnly={timeOnly} />
            <PowerDemandMetricCell kw={item.avg_kw} variant="avg" />
          </div>
        );
      })}
    </div>
  );
};

const YieldCalendarIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
    <rect x="1.2" y="2.2" width="11.6" height="10.2" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
    <path d="M1.2 5.2h11.6M4.2 1.2v2.2M9.8 1.2v2.2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

const YieldCloseIcon = () => (
  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
    <path d="M2 2 L8 8 M8 2 L2 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

const YieldDateFilter = ({
  applied,
  onApply,
  busy,
  allLabel = "All time",
  ariaLabel = "Yield date filter",
  modes = ["day", "month"],
}) => {
  const [pickerMode, setPickerMode] = useState("day");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [panelDate, setPanelDate] = useState(() => dayjs());
  const pickerModeRef = useRef("day");
  const appliedMode = applied?.day ? "day" : applied?.year && applied?.month ? "month" : "all";
  const appliedLabel = applied?.year && applied?.month
    ? (applied.day
      ? dayjs(new Date(applied.year, applied.month - 1, applied.day)).format("DD MMM YYYY")
      : dayjs(new Date(applied.year, applied.month - 1, 1)).format("MMM YYYY"))
    : "";

  const openPicker = (mode) => {
    if (busy) return;
    const today = lagosTodayParts();
    const nextPanel = applied?.year && applied?.month
      ? dayjs(new Date(applied.year, applied.month - 1, applied.day || 1))
      : dayjs(new Date(today.year, today.month - 1, today.day));
    pickerModeRef.current = mode;
    setPickerMode(mode);
    setPanelDate(nextPanel);
    setPickerOpen(true);
  };

  const handleOpenChange = (mode) => (next) => {
    if (!next && pickerModeRef.current !== mode) return;
    setPickerOpen(next);
  };

  const segmentClass = (mode) => {
    if (appliedMode === mode) return "yield-date-pill__seg is-on";
    if (pickerOpen && pickerMode === mode) return "yield-date-pill__seg is-pending";
    return "yield-date-pill__seg";
  };

  const pickerStyles = {
    root: {
      position: "absolute",
      width: 0,
      height: 0,
      overflow: "hidden",
      opacity: 0,
      pointerEvents: "none",
      inset: "auto 0 0 auto",
    },
  };

  return (
    <div className="yield-date-pill" role="group" aria-label={ariaLabel}>
      <button
        type="button"
        className={segmentClass("all")}
        aria-pressed={appliedMode === "all"}
        disabled={busy}
        onClick={() => onApply(null)}
      >
        {allLabel}
      </button>
      {modes.length > 1 && modes.includes("day") ? (
        <button
          type="button"
          className={segmentClass("day")}
          aria-pressed={appliedMode === "day"}
          aria-label="Filter by day"
          title="Filter by day"
          disabled={busy}
          onClick={() => openPicker("day")}
        >
          D
        </button>
      ) : null}
      {modes.length > 1 && modes.includes("month") ? (
        <button
          type="button"
          className={segmentClass("month")}
          aria-pressed={appliedMode === "month"}
          aria-label="Filter by month"
          title="Filter by month"
          disabled={busy}
          onClick={() => openPicker("month")}
        >
          M
        </button>
      ) : null}
      {appliedLabel ? (
        <span className="yield-date-pill__selection">
          <button
            type="button"
            className="yield-date-pill__value"
            disabled={busy}
            onClick={() => openPicker(appliedMode === "month" ? "month" : "day")}
          >
            <YieldCalendarIcon />
            <span>{appliedLabel}</span>
          </button>
          <button
            type="button"
            className="yield-date-pill__clear"
            aria-label={`Back to ${allLabel.toLowerCase()}`}
            disabled={busy}
            onClick={() => onApply(null)}
          >
            <YieldCloseIcon />
          </button>
        </span>
      ) : (
        <button
          type="button"
          className="yield-date-pill__calendar"
          aria-label="Open calendar"
          title="Open calendar"
          disabled={busy}
          onClick={() => openPicker(appliedMode === "month" || !modes.includes("day") ? "month" : "day")}
        >
          <YieldCalendarIcon />
        </button>
      )}
      <DatePicker
        className="yield-date-pill__picker"
        styles={pickerStyles}
        classNames={{ popup: { root: "yield-date-pill-popup" } }}
        open={pickerOpen && pickerMode === "day"}
        picker="date"
        value={
          applied?.year && applied?.month && applied?.day
            ? dayjs(new Date(applied.year, applied.month - 1, applied.day))
            : null
        }
        pickerValue={panelDate}
        onPickerValueChange={setPanelDate}
        onChange={(date) => {
          if (!date) return;
          setPickerOpen(false);
          onApply({ year: date.year(), month: date.month() + 1, day: date.date() });
        }}
        onOpenChange={handleOpenChange("day")}
        disabledDate={(current) => isAfterLagosToday(current, "day")}
        allowClear={false}
        inputReadOnly
        placement="bottomRight"
        tabIndex={-1}
      />
      <DatePicker
        className="yield-date-pill__picker"
        styles={pickerStyles}
        classNames={{ popup: { root: "yield-date-pill-popup" } }}
        open={pickerOpen && pickerMode === "month"}
        picker="month"
        value={
          applied?.year && applied?.month
            ? dayjs(new Date(applied.year, applied.month - 1, 1))
            : null
        }
        pickerValue={panelDate}
        onPickerValueChange={setPanelDate}
        onChange={(date) => {
          if (!date) return;
          setPickerOpen(false);
          onApply({ year: date.year(), month: date.month() + 1 });
        }}
        onOpenChange={handleOpenChange("month")}
        disabledDate={(current) => isAfterLagosToday(current, "month")}
        allowClear={false}
        inputReadOnly
        placement="bottomRight"
        tabIndex={-1}
      />
    </div>
  );
};

const EnergySummary = ({ tableContentsData, yieldFilter, onYieldFilter, filterBusy }) => {
  if (!tableContentsData) return null;

  const yieldData = resolveYieldPayload(tableContentsData);
  const batteryData = yieldData.battery ?? {};
  const powerDemand = yieldData.power_demand ?? {};

  const tabs = ["generation", "battery", "load", "grid", "power_demand"];
  const tabLabels = {
    generation: "Generation",
    battery: "Battery",
    load: "Load",
    grid: "Grid",
    power_demand: "Power demand",
  };

  const contentLabels = {
    generation: {
      total: "Total Yield",
      today: "Today's yield",
      monthly: "Current Month's yield",
    },
    load: {
      total: "Consumption",
      today: "Today's Energy",
      monthly: "Current Month",
    },
    grid: {
      total: "Import",
      today: "Today's Energy",
      monthly: "Current Month",
    },
  };

  const formatValue = (val) => formatSummaryNumber(val);

  const filtered = isYieldDateFiltered(yieldData) || Boolean(yieldFilter?.year && yieldFilter?.month);
  const windowLabel = getYieldWindowLabel(yieldData) || formatYieldWindowFromFilter(yieldFilter);

  return (
    <div className="energy-summary-container" style={{ background: "#fff" }}>
      <Tabs
        defaultActiveKey="generation"
        tabBarGutter={20}
        tabBarExtraContent={
          <YieldDateFilter applied={yieldFilter} onApply={onYieldFilter} busy={filterBusy} />
        }
      >
        {tabs.map((key) => (
          <Tabs.TabPane tab={tabLabels[key]} key={key}>
            {key === "battery" ? (
              <BatteryTabContent batteryData={batteryData} yieldData={yieldData} dateFilter={yieldFilter} />
            ) : key === "power_demand" ? (
              <PowerDemandTabContent powerDemand={powerDemand} yieldData={yieldData} dateFilter={yieldFilter} />
            ) : (
              <div className="energy-tab-content" style={{ display: "flex", flexDirection: "column", gap: filtered ? "0" : "32px" }}>
                {(filtered ? ["total"] : ["total", "today", "monthly"]).map((period) => {
                  const item = yieldData[key]?.[period] || {};
                  const label = filtered
                    ? (windowLabel || contentLabels[key]?.total || "Total")
                    : (contentLabels[key]?.[period] ?? period);
                  return (
                    <div
                      key={period}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <div className={filtered ? "energy-period-label energy-period-label--window" : "energy-period-label"}>
                        {label}
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "24px", flexShrink: 0 }}>
                        <div style={{ fontSize: "14px", fontWeight: 500, color: "#999" }}>
                          {formatValue(item.kwh)} <span style={{ color: "#999" }}>kWh</span>
                        </div>
                        <div style={{ fontSize: "14px", fontWeight: 500, color: "#999" }}>
                          {formatValue(item.cost)} <span style={{ color: "#00b140" }}>NGN</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Tabs.TabPane>
        ))}
      </Tabs>
    </div>
  );
};

/* FlowDiagram - Framer Motion v4 compatible */
const FlowDiagram = ({ inverterData }) => {
  const { pv, battery, grid, load, generator_power: generatorPower } = inverterData || {};
  const generatorStatusNorm = String(generatorPower?.status ?? "")
    .trim()
    .toUpperCase();
  const showGenerator = generatorStatusNorm === "ON";

  const batteryKw = battery?.kw ?? 0;
  const batteryDirection = String(battery?.direction ?? "").trim().toUpperCase();
  const batteryStatus =
    batteryDirection === "OUT"
      ? "Discharging"
      : batteryDirection === "IN"
        ? "Charging"
        : batteryKw > 0
          ? "Discharging"
          : batteryKw < 0
            ? "Charging"
            : "Idle";

  const batteryStatusColor =
    batteryStatus === "Discharging"
      ? "#58B90A"
      : batteryStatus === "Charging"
        ? "#D7C6F3"
        : "#9ca3af"; // gray for idle

  const production = pv?.kw ?? 0;
  const capacity = pv?.installed_capacity_kwp ?? 0;
  const capacityPercentage = pv?.percentage ?? 0;

  const generatorKw = generatorPower?.kw ?? 0;
  const generatorFlowStatus = generatorKw > 0 ? "Supplying" : "Idle";
  const generatorFlowColor = generatorKw > 0 ? "#ea580c" : "#9ca3af";

  const nodes = {
    production: {
      x: 300,
      y: 160,
      r: 62,
      color: "#f59e0b",
      bg: "#fde68a",
      icon: productionImg,
      label: "Production",
      value: `${production.toFixed(2)} kW`,
    },
    capacity: {
      x: -40,
      y: 50,
      r: 38,
      color: "#6d28d9",
      bg: "#f3e8ff",
      icon: capacityImg,
      label: "Capacity",
      value: `${capacity} kWp`,
      percentage: capacityPercentage,
      direction: pv?.direction,
    },
    ...(showGenerator
      ? {
          generator: {
            x: -40,
            y: 160,
            r: 24,
            color: "#c2410c",
            bg: "#ffedd5",
            icon: generatorImg,
            label: "Generator",
            value: `${generatorKw.toFixed(2)} kW`,
            direction: generatorPower?.direction,
            status: generatorPower?.status,
            flowStatus: generatorFlowStatus,
            statusColor: generatorFlowColor,
          },
        }
      : {}),
    battery: {
      x: -40,
      y: 270,
      r: 38,
      color: "#16a34a",
      bg: "#dcfce7",
      icon: batteryImg,
      label: "Battery",
      value: `${Math.abs(batteryKw).toFixed(2)} kW`,
      percentage: battery?.percentage ?? 0,
      direction: battery?.direction,
      status: batteryStatus,
      statusColor: batteryStatusColor,
    },
    grid: {
      x: 660,
      y: 50,
      r: 38,
      color: "#2563eb",
      bg: "#dbeafe",
      icon: gridImg,
      label: "Grid",
      value: `${(grid?.kw ?? 0).toFixed(2)} kW`,
      direction: grid?.direction,
      status: grid?.status,
    },
    usage: {
      x: 660,
      y: 270,
      r: 38,
      color: "#dc2626",
      bg: "#fee2e2",
      icon: usageImg,
      label: "Usage",
      value: `${(load?.kw ?? 0).toFixed(2)} kW`,
      direction: load?.direction,
    },
  };

  const connectors = [
    { from: "capacity", to: "production", color: nodes.capacity.color, side: "left", offset: -28 },
    ...(showGenerator
      ? [{ from: "generator", to: "production", color: nodes.generator.color, side: "left", offset: -8 }]
      : []),
    { from: "battery", to: "production", color: nodes.battery.color, side: "left", offset: 12 },
    { from: "grid", to: "production", color: nodes.grid.color, side: "right", offset: -18 },
    { from: "usage", to: "production", color: nodes.usage.color, side: "right", offset: 22 },
  ];

  return (
    <div className="flow-diagram-wrapper" style={{ textAlign: "center" }}>
      <svg width="100%" height="320" viewBox="-200 0 1000 320" preserveAspectRatio="xMidYMid meet">
        {connectors.map(({ from, to, color, side, offset }, idx) => {
          const start = nodes[from];
          const end = nodes[to];
          const direction = start && start.direction;
          const isIdle = direction === "IDLE";
          const startStatus = String(start?.status ?? "").trim().toUpperCase();
          const isSourceOff =
            start &&
            startStatus === "OFF" &&
            (from === "grid" || from === "generator");

          // Correct direction based on your rule:
          // IN  = Production → Node
          // OUT = Node → Production

          let sx, sy, ex, ey;

          // If flow is OUT → start at node, end at Production
          if (direction === "OUT") {
            sx = start.x + (start.x < end.x ? start.r : -start.r);
            sy = start.y;
            ex = end.x + (side === "left" ? -end.r : end.r);
            ey = end.y + offset;
          }
          // If flow is IN → start at Production, end at node
          else if (direction === "IN") {
            sx = end.x + (side === "left" ? -end.r : end.r);
            sy = end.y + offset;
            ex = start.x + (start.x < end.x ? start.r : -start.r);
            ey = start.y;
          }
          // When IDLE → no animation, but still draw base connector
          else {
            sx = start.x + (start.x < end.x ? start.r : -start.r);
            sy = start.y;
            ex = end.x + (side === "left" ? -end.r : end.r);
            ey = end.y + offset;
          }

          const midX1 = sx + (ex - sx) * 0.25;
          const midX2 = sx + (ex - sx) * 0.75;

          const pathD = `
            M ${sx},${sy}
            Q ${(sx + midX1) / 2},${sy} ${midX1},${sy}
            L ${midX2},${ey}
            Q ${(midX2 + ex) / 2},${ey} ${ex},${ey}
          `;

          // strokeDash start offset (animated) — pick a large value so the dash moves visibly
          const startOffset = direction === "OUT" ? 300 : 300;

          return (
            <g key={idx}>
              {/* base muted connector */}
              <path
                d={pathD}
                fill="none"
                stroke="#DDD"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.45"
              />

              {/* animated pulses (only when not IDLE and connector's grid is not OFF) */}
              {!isIdle && !isSourceOff &&
                [0, 0.6, 1.2].map((delay, pulseIdx) => (
                  <motion.path
                    key={pulseIdx}
                    d={pathD}
                    fill="none"
                    stroke={color}
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="12 260"
                    // animate as keyframes (v4 friendly)
                    animate={{ strokeDashoffset: [startOffset, 0] }}
                    transition={{
                      duration: 2.2,
                      repeat: Infinity,
                      ease: "linear",
                      delay,
                    }}
                    style={{ filter: `drop-shadow(0 0 6px ${color}80)` }}
                  />
                ))
              }
            </g>
          );
        })}
        {showGenerator && nodes.generator && (
          <line
            x1={nodes.capacity.x}
            y1={nodes.capacity.y + nodes.capacity.r}
            x2={nodes.generator.x}
            y2={nodes.generator.y - nodes.generator.r}
            stroke={nodes.capacity.color}
            strokeWidth="2.5"
            strokeDasharray="7 5"
            strokeLinecap="round"
            opacity={0.72}
          />
        )}

        {Object.entries(nodes).map(([key, n]) => {
          const iconSize = n.r * 0.9;
          let labelOffsetX = 0;
          let textAnchor = "middle";

          if (key === "capacity" || key === "battery" || key === "generator") {
            const labelR = key === "generator" ? nodes.capacity.r : n.r;
            labelOffsetX = -labelR - 95;
            textAnchor = "start";
          } else if (key === "grid" || key === "usage") {
            labelOffsetX = n.r + 95;
            textAnchor = "end";
          }

          const pillOn = String(n.status ?? "").trim().toUpperCase() === "ON";
          const labelY = n.y - 34;
          const valueY = n.y - 14;
          const statusY = n.y + 2;

          return (
            <g key={key}>
              <circle cx={n.x} cy={n.y} r={n.r} fill={n.bg} stroke={n.color} strokeWidth="2" />
              {["capacity", "battery"].includes(key) && n.percentage !== undefined && (
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.r + 5}
                  fill="none"
                  stroke={n.color}
                  strokeWidth="4"
                  strokeDasharray={`${(2 * Math.PI * (n.r + 5) * n.percentage) / 100} ${2 * Math.PI * (n.r + 5)}`}
                  strokeLinecap="round"
                  opacity="0.6"
                />
               )
              }
              {(key === "grid" || key === "generator") && (
                <g
                  transform={`translate(${n.x + n.r - 24}, ${n.y - n.r - 10})`}
                >
                  {/* Status background */}
                  <rect
                    x="0"
                    y="0"
                    rx="10"
                    ry="10"
                    width="40"
                    height="18"
                    fill={pillOn ? "#22c55e" : "#ef4444"}
                    stroke="#fff"
                    strokeWidth="1.5"
                    style={{
                      filter: pillOn
                        ? "drop-shadow(0 0 6px #22c55e)"
                        : "drop-shadow(0 0 6px #ef4444)",
                    }}
                  />

                  {/* Status text */}
                  <text
                    x="20"
                    y="13"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="#ffffff"
                    style={{ pointerEvents: "none" }}
                  >
                    {pillOn ? "ON" : "OFF"}
                  </text>
                </g>
              )}

              {/* Use plain SVG <image> (stable across builds) */}
              <image
                href={n.icon}
                x={n.x - iconSize / 2}
                y={n.y - iconSize / 2}
                width={iconSize}
                height={iconSize}
                preserveAspectRatio="xMidYMid meet"
              />

              {/* Percentage on the connector line (Capacity & Battery only) */}
              {["capacity", "battery"].includes(key) && n.percentage !== undefined && (
                <text
                  x={n.x + (key === "capacity" ? n.r + 16 : n.r + 17)}
                  y={n.y - 10}
                  textAnchor="start"
                  fontSize="13"
                  fill={n.color}
                  fontWeight="600"
                >
                  {n.percentage}%
                </text>
              )}

              {key === "production" ? (
                <>
                  <text
                    x={n.x}
                    y={n.y - n.r - 18}
                    textAnchor="middle"
                    fontSize="13"
                    fill={n.color}
                    fontWeight="600"
                  >
                    {n.value}
                  </text>
                  <text
                    x={n.x}
                    y={n.y - n.r - 32}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#555"
                  >
                    {n.label}
                  </text>
                </>
              ) : (
                <>
                  <text x={n.x + labelOffsetX} y={labelY} textAnchor={textAnchor} fontSize="13" fill="#111827" fontWeight="600">
                    {n.label}
                  </text>
                  <text x={n.x + labelOffsetX} y={valueY} textAnchor={textAnchor} fontSize="12" fill="#6B7280">
                    {n.value}
                  </text>
                  {(key === "battery" || key === "generator") && (
                    <text
                      x={n.x + labelOffsetX}
                      y={statusY}
                      textAnchor={textAnchor}
                      fontSize="11"
                      fontWeight="600"
                      fill={n.statusColor}
                    >
                      {key === "battery" ? n.status : n.flowStatus}
                    </text>
                  )}
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/* ---------------------------
   Main SolarOverviewPage
   --------------------------- */
const SolarOverviewPage = ({
  solar,
  fetchWeatherReadingsData,
  fetchComponentsTableData,
  fetchSolarLiveData,
  fetchConsumptionsData,
  fetchPvProductionData,
  fetchBatterySystemData,
}) => {
  const [parameters, setParameters] = useState("Parameters");
  const [weatherContentsData, setWeatherContentsData] = useState(null);
  const [tableContentsData, setTableContentsData] = useState(null);
  const [consumptionChartContents, setConsumptionChartContents] = useState(null);
  const [pvProductionChartContents, setPvProductionChartContents] = useState(null);
  const [batteryChartContents, setBatteryChartContents] = useState(null);
  const [liveOverlayDismissed, setLiveOverlayDismissed] = useState(false);
  const [yieldFilter, setYieldFilter] = useState(null);
  // Page-level day filter (experiment). null = default view (today's charts, all-time summary).
  const [pageFilter, setPageFilter] = useState(null);
  const [consumptionDate, setConsumptionDate] = useState(null);
  const [pvDate, setPvDate] = useState(null);
  const [batteryDate, setBatteryDate] = useState(null);
  const livePollIntervalRef = useRef(null);
  const livePollIntervalSecondsRef = useRef(SOLAR_LIVE_POLL_DEFAULT_SECONDS);
  const lastUserActivityRef = useRef(Date.now());
  const livePollPausedForInactivityRef = useRef(false);

  const handleConsumptionDateChange = (date) => {
    if (!date) return;
    setConsumptionDate(date);
    const jsDate = date.toDate();          // Moment → JS date
    const day = jsDate.getDate();

    fetchConsumptionsData(jsDate, day);
  };

  const handlePvDateChange = (date) => {
    if (!date) return;
    setPvDate(date);
    const jsDate = date.toDate();
    const day = jsDate.getDate();

    fetchPvProductionData(jsDate, day);
  };

  const handleBatteryDateChange = (date) => {
    if (!date) return;
    setBatteryDate(date);
    const jsDate = date.toDate();
    const day = jsDate.getDate();

    fetchBatterySystemData(jsDate, day);
  };

  const handleYieldFilter = async (filter) => {
    if (sameYieldFilter(filter, yieldFilter)) return;
    const previous = yieldFilter;
    setYieldFilter(filter);
    const result = await fetchComponentsTableData(filter);
    if (!result?.ok) {
      // Functional update: only roll back if this is still the selection on screen.
      setYieldFilter((current) => (sameYieldFilter(current, filter) ? previous : current));
      notification.error({
        message: "Could not load that period",
        description: result?.message || "That date could not be loaded.",
      });
    }
  };

  // Applies one day to every dated card. Each card's own filter still works afterwards
  // and simply overrides the page date for that card.
  const handlePageFilter = (filter) => {
    setPageFilter(filter);
    const picked = filter
      ? dayjs(new Date(filter.year, filter.month - 1, filter.day))
      : null;
    setConsumptionDate(picked);
    setPvDate(picked);
    setBatteryDate(picked);

    const jsDate = picked ? picked.toDate() : new Date();
    const day = jsDate.getDate();
    fetchConsumptionsData(jsDate, day);
    fetchPvProductionData(jsDate, day);
    fetchBatterySystemData(jsDate, day);
    handleYieldFilter(filter);
  };

  const pageFilterBusy = Boolean(
    solar.componentsTableLoading
    || solar.consumptionChartLoading
    || solar.pvProductionChartLoading
    || solar.batteryChartLoading
  );

  const pageFilterDate = pageFilter
    ? dayjs(new Date(pageFilter.year, pageFilter.month - 1, pageFilter.day))
    : null;
  const cardMatchesPage = (cardDate) =>
    pageFilterDate ? Boolean(cardDate && cardDate.isSame(pageFilterDate, "day")) : !cardDate;
  const pageFilterOverridden = !(
    cardMatchesPage(consumptionDate)
    && cardMatchesPage(pvDate)
    && cardMatchesPage(batteryDate)
    && sameYieldFilter(yieldFilter, pageFilter)
  );

  useEffect(() => {
    const today = new Date();
    const day = today.getDate();

    fetchWeatherReadingsData();
    fetchComponentsTableData();
    fetchSolarLiveData({ silent: false });
    fetchConsumptionsData(today, day);
    fetchPvProductionData(today, day);
    fetchBatterySystemData(today, day);
  }, [
    fetchWeatherReadingsData,
    fetchComponentsTableData,
    fetchSolarLiveData,
    fetchConsumptionsData,
    fetchPvProductionData,
    fetchBatterySystemData,
  ]);

  useEffect(() => {
    if (
      Number.isFinite(solar.solarLiveRefreshIntervalSeconds)
      && solar.solarLiveRefreshIntervalSeconds > 0
    ) {
      livePollIntervalSecondsRef.current = solar.solarLiveRefreshIntervalSeconds;
    } else {
      livePollIntervalSecondsRef.current = SOLAR_LIVE_POLL_DEFAULT_SECONDS;
    }
  }, [solar.solarLiveRefreshIntervalSeconds]);

  useEffect(() => {
    lastUserActivityRef.current = Date.now();
    livePollPausedForInactivityRef.current = false;

    const clearLivePoll = () => {
      if (livePollIntervalRef.current) {
        clearInterval(livePollIntervalRef.current);
        livePollIntervalRef.current = null;
      }
    };

    const isUserInactive = () => Date.now() - lastUserActivityRef.current >= SOLAR_LIVE_INACTIVITY_MS;

    const startLivePoll = () => {
      clearLivePoll();
      if (document.visibilityState !== "visible") return;
      if (isUserInactive()) {
        livePollPausedForInactivityRef.current = true;
        return;
      }
      livePollPausedForInactivityRef.current = false;
      livePollIntervalRef.current = setInterval(() => {
        if (isUserInactive()) {
          clearLivePoll();
          livePollPausedForInactivityRef.current = true;
          return;
        }
        fetchSolarLiveData({ silent: true });
      }, getSolarLivePollIntervalMs(livePollIntervalSecondsRef.current));
    };

    const markUserActive = () => {
      const wasPausedForInactivity = livePollPausedForInactivityRef.current;
      lastUserActivityRef.current = Date.now();
      livePollPausedForInactivityRef.current = false;
      if (wasPausedForInactivity && document.visibilityState === "visible") {
        fetchSolarLiveData({ silent: true });
        startLivePoll();
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        markUserActive();
        if (!isUserInactive()) {
          fetchSolarLiveData({ silent: true });
          startLivePoll();
        }
      } else {
        clearLivePoll();
      }
    };

    const activityEvents = ["mousedown", "keydown", "scroll", "touchstart", "click"];
    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, markUserActive, { passive: true });
    });

    let lastMouseMoveActivity = 0;
    const onMouseMove = () => {
      const now = Date.now();
      if (now - lastMouseMoveActivity < 5000) return;
      lastMouseMoveActivity = now;
      markUserActive();
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    startLivePoll();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      activityEvents.forEach((eventName) => {
        window.removeEventListener(eventName, markUserActive);
      });
      window.removeEventListener("mousemove", onMouseMove);
      clearLivePoll();
    };
  }, [fetchSolarLiveData, solar.solarLiveRefreshIntervalSeconds]);

  useEffect(() => {
    if (solar) {
      setWeatherContentsData(solar?.weatherReadingsData);
      setTableContentsData(solar?.componentsTableData);
      setConsumptionChartContents(solar?.consumptionChartData);
      setPvProductionChartContents(solar?.pvProductionChartData);
      setBatteryChartContents(
        isBatteryPlotPayload(solar?.batteryChartData) ? solar.batteryChartData : null
      );
    }
  }, [solar]);

  const liveSnapshot = solar?.solarLiveData && typeof solar.solarLiveData === "object" ? solar.solarLiveData : null;
  const flowDiagramData = mapLiveToFlowData(liveSnapshot);
  const livePv = liveSnapshot?.pv ?? {};
  const liveBattery = liveSnapshot?.battery ?? {};
  const liveOverlay = liveSnapshot?.overlay ?? {};
  const liveOverlayActive = liveOverlay.is_overlay === true;
  const installedBatteryKwh = Number(liveBattery.installed_battery_capacity_kwh);
  const showLiveInitialLoading = solar.solarLiveLoading && !liveSnapshot;

  useEffect(() => {
    if (!liveOverlayActive) {
      setLiveOverlayDismissed(false);
    }
  }, [liveOverlayActive]);

  const showLiveOverlayModal = liveOverlayActive && !liveOverlayDismissed;

  // Map API data for chart
  const consumptionChartData = consumptionChartContents?.hours?.map((h) => ({
    time: h.hour_label,
    production: h.pv_kw ?? 0,
    grid: h.grid_kw ?? 0,
    load: h.load_kw ?? 0,
  })) || [];

  const PvChartData = pvProductionChartContents?.hours?.map((h) => ({
    time: h.hour_label,
    pv_kw: h.pv_kw ?? 0,
  })) || [];
  
  const batteryDayTotalChargeKw = getBatteryDayTotalChargeKw(batteryChartContents);
  const batteryDayTotalDischargeKw = getBatteryDayTotalDischargeKw(batteryChartContents);

  const batteryChartData = batteryChartContents?.hours?.map((h) => ({
    time: h.hour_label,
    battery_charge: getBatteryHourChargeKw(h),
    battery_discharge: getBatteryHourDischargeKw(h),
    soc_pct: h.soc_pct,
  })) || [];

  const IconLabel = ({ icon, text }) => (
  <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
    <img src={icon} alt="" style={{ width: 16, height: 16 }} />
    {text}
  </span>
);

  const liveOverlayMessage =
    typeof liveOverlay.message === "string" && liveOverlay.message.trim()
      ? liveOverlay.message.trim()
      : "We are experiencing a service disruption. We will be back shortly.";

  return (
    <div className="solar-overview">
      <Modal
        className="solar-live-overlay-modal"
        visible={showLiveOverlayModal}
        centered
        closable={false}
        maskClosable={false}
        footer={null}
        width={440}
        destroyOnClose
      >
        <div className="solar-live-overlay-modal__hero" aria-hidden="true">
          <div className="solar-live-overlay-modal__badge">
            <span className="solar-live-overlay-modal__badge-icon" />
          </div>
        </div>
        <h2 className="solar-live-overlay-modal__title">Wyre Data Delay Notification</h2>
        <div className="solar-live-overlay-modal__body">
          {liveOverlayMessage.split(/\n\n+/).map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
        <button
          type="button"
          className="solar-live-overlay-modal__cancel"
          onClick={() => setLiveOverlayDismissed(true)}
        >
          Cancel
        </button>
      </Modal>
      <div className="breadcrumb-and-print-buttons">
        <BreadCrumb routesArray={breadCrumbRoutes} />
        <div className="solar-page-filter">
          {pageFilterBusy ? (
            <span className="solar-page-filter__hint" role="status">Loading…</span>
          ) : pageFilterOverridden ? (
            <span className="solar-page-filter__hint">Some cards use their own date</span>
          ) : null}
          <span className="solar-page-filter__label">Filter page</span>
          <YieldDateFilter
            applied={pageFilter}
            onApply={handlePageFilter}
            allLabel="Today"
            ariaLabel="Page date filter"
            modes={["day"]}
          />
        </div>
      </div>
      {/* Top row: Left gauge card + Right flow card – stacked on mobile, side-by-side on desktop */}
      <Row gutter={16} className="overview-top-row">
        <Col xs={24} sm={24} md={24} lg={10} xl={10}>
          <Spin spinning={solar.weatherReadingsLoading}>
            <Card className="left-card">
              <div className="left-card-header">
                <div className="header-left">
                  <div className="header-text">
                    <div className="location">
                      <IconLabel icon={locationLogo} className="icon-small" />
                      {weatherContentsData?.weather?.city || "--"} —{" "}
                      {weatherContentsData?.weather?.condition || "--"}{" "}
                      {weatherContentsData?.weather?.temperature_c
                        ? `${weatherContentsData.weather.temperature_c}°C`
                        : "--"}
                    </div>

                    <div className="sun-info">
                      <IconLabel icon={sunLogo} text="Sunshine" />
                      {weatherContentsData?.weather?.sunshine || "--"}{" "}
                      <p>(UTC+01)</p>
                    </div>
                  </div>
                </div>
              </div>

              <Spin spinning={showLiveInitialLoading}>
                <div className="left-card-body">
                  <div className="gauge-area">
                    <CircleGauge
                      value={livePv.kw ?? 0}
                      max={livePv.installed_capacity_kwp ?? 100}
                      percentage={livePv.percentage ?? 0}
                      size={158}
                      segments={30}
                    />
                  </div>

                  <div className="gauge-stats">
                    <div className="stat-row">
                      <span className="dot dot-active" />
                      <div>
                        <div className="stat-label">PV Production</div>
                        <div className="stat-value">
                          {formatSummaryNumber(livePv.kw, 3)} kW
                        </div>
                      </div>
                    </div>

                    <div className="stat-row">
                      <span className="dot dot-muted" />
                      <div>
                        <div className="stat-label">Installed Capacity</div>
                        <div className="stat-value">
                          {formatSummaryNumber(livePv.installed_capacity_kwp, 1)} kWp
                        </div>
                      </div>
                    </div>

                    {Number.isFinite(installedBatteryKwh) ? (
                      <div className="stat-row">
                        <span className="dot dot-battery" />
                        <div>
                          <div className="stat-label">Installed battery capacity</div>
                          <div className="stat-value">
                            {formatSummaryNumber(
                              installedBatteryKwh,
                              Number.isInteger(installedBatteryKwh) ? 0 : 1
                            )}{" "}
                            kWh
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </Spin>
            </Card>
          </Spin>
        </Col>
        <Col xs={24} sm={24} md={24} lg={14} xl={14}>
          <Spin spinning={solar.componentsTableLoading}>
            <Card className="summary-card">
              <EnergySummary
                tableContentsData={tableContentsData}
                yieldFilter={yieldFilter}
                onYieldFilter={handleYieldFilter}
                filterBusy={solar.componentsTableLoading}
              />
            </Card>
          </Spin>
        </Col>
      </Row>  
         {/* Flow Diagram animation */}
      <Row gutter={16} className="svg-row">
        <Col span={24}>
        <Spin spinning={showLiveInitialLoading}>
          <Card className="animation-card">
            <FlowDiagram inverterData={flowDiagramData} />
          </Card>
        </Spin>
        </Col>
      </Row>
      {/* Charts section — unchanged structure */}
      <Row gutter={16} className="charts-row">
        <Col span={24}>
          <Spin spinning={solar.consumptionChartLoading}>
            <Card className="custom-card">
              <h3 className="solarPage-cardLabel">Consumption</h3>
              <div className="chart-header">
                <DatePicker
                  placeholder="Select period"
                  value={consumptionDate}
                  onChange={handleConsumptionDateChange}
                  style={{ borderRadius: 6, height: 40, marginRight: 10 }}
                  disabledDate={(current) =>
                    current && current.isAfter(dayjs(), "day")
                  }
                  allowClear={false}
                />
                <Select className="custom-filter" value={parameters} onChange={setParameters} style={{ width: 150 }} suffixIcon={null}>
                  <Option value="Parameters">
                    <span className="custom-filter__value">
                      <span>All Parameters</span>
                      <img src={parametersImg} alt="" />
                    </span>
                  </Option>
                  <Option value="pv">Production</Option>
                  <Option value="grid">Grid</Option>
                  <Option value="load">Load</Option>
                </Select>
              </div>
              {(consumptionChartContents?.total_production_kwh != null
                || consumptionChartContents?.total_consumption_kwh != null) && (
                <div className="solar-chart-stat-badges">
                  {consumptionChartContents?.total_production_kwh != null ? (
                    <ChartDayStatBadge
                      label="Total Production"
                      value={formatSummaryNumber(consumptionChartContents.total_production_kwh, 1)}
                      unit="kWh"
                      variant="production"
                    />
                  ) : null}
                  {consumptionChartContents?.total_consumption_kwh != null ? (
                    <ChartDayStatBadge
                      label="Total Consumption"
                      value={formatSummaryNumber(consumptionChartContents.total_consumption_kwh, 1)}
                      unit="kWh"
                      variant="consumption"
                    />
                  ) : null}
                </div>
              )}
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={consumptionChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />
                  <Legend />

                  {(!parameters || parameters === "Parameters" || parameters === "pv") && (
                    <Area
                      type="monotone"
                      dataKey="production"
                      name="Production (kW)"
                      stroke="#FCCC43B2"
                      fill="#FCCC43B2"
                    />
                  )}

                  {(!parameters || parameters === "Parameters" || parameters === "grid") && (
                    <Area
                      type="monotone"
                      dataKey="grid"
                      name="Grid (kW)"
                      stroke="#0078FF"
                      fill="#0078FF"
                    />
                  )}

                  {(!parameters || parameters === "Parameters" || parameters === "load") && (
                    <Area
                      type="monotone"
                      dataKey="load"
                      name="Load (kW)"
                      stroke="#D7C6F3"
                      fill="#D7C6F3"
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </Card>
          </Spin>
        </Col>
      </Row>

      <Row gutter={16} className="charts-row">
        <Col span={24}>
          <Spin spinning={solar.pvProductionChartLoading}>
            <Card className="custom-card">
              <h3 className="solarPage-cardLabel">PV Production</h3>
              <div className="chart-header">
                <DatePicker
                  placeholder="Select period"
                  value={pvDate}
                  onChange={handlePvDateChange}
                  style={{ borderRadius: 6, height: 40 }}
                  disabledDate={(current) =>
                    current && current.isAfter(dayjs(), "day")
                  }
                  allowClear={false}
                />
              </div>
              {(pvProductionChartContents?.daily_total_production_kwh != null
                || pvProductionChartContents?.peak_daily_production_kw != null) && (
                <div className="solar-chart-stat-badges">
                  {pvProductionChartContents?.daily_total_production_kwh != null ? (
                    <ChartDayStatBadge
                      label="Daily Total Production"
                      value={formatSummaryNumber(pvProductionChartContents.daily_total_production_kwh, 1)}
                      unit="kWh"
                      variant="pv-total"
                    />
                  ) : null}
                  {pvProductionChartContents?.peak_daily_production_kw != null ? (
                    <ChartDayStatBadge
                      label="Peak Daily Production"
                      value={formatSummaryNumber(pvProductionChartContents.peak_daily_production_kw, 1)}
                      unit="kW"
                      subLabel={
                        pvProductionChartContents.peak_daily_production_at
                          ? `at ${pvProductionChartContents.peak_daily_production_at}`
                          : null
                      }
                      variant="pv-peak"
                    />
                  ) : null}
                </div>
              )}
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={PvChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="pv_kw"
                    name="Production (kW)"
                    stroke="#0078FF99"
                    fill="#0078FF99"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Card>
          </Spin>
        </Col>
      </Row>

      <Row gutter={16} className="yield-row">
        <Col span={24}>
          <Spin spinning={solar.batteryChartLoading}>
            <Card className="custom-card">
              <h3 className="solarPage-cardLabel">Battery</h3>
              <div className="chart-header">
                <DatePicker
                  placeholder="Select period"
                  value={batteryDate}
                  onChange={handleBatteryDateChange}
                  style={{ borderRadius: 6, height: 40 }}
                  disabledDate={(current) =>
                    current && current.isAfter(dayjs(), "day")
                  }
                  allowClear={false}
                />
              </div>
              {(batteryDayTotalChargeKw != null || batteryDayTotalDischargeKw != null) && (
                <div className="solar-chart-stat-badges">
                  {batteryDayTotalChargeKw != null ? (
                    <ChartDayStatBadge
                      label="Total Battery Charge"
                      value={formatSummaryNumber(batteryDayTotalChargeKw, 1)}
                      unit="kW"
                      variant="battery-charge"
                    />
                  ) : null}
                  {batteryDayTotalDischargeKw != null ? (
                    <ChartDayStatBadge
                      label="Total Battery Discharge"
                      value={formatSummaryNumber(batteryDayTotalDischargeKw, 1)}
                      unit="kW"
                      variant="battery-discharge"
                    />
                  ) : null}
                </div>
              )}
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={batteryChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip content={<BatteryChartTooltip />} />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="battery_charge"
                    name="battery_charge (kW)"
                    stroke="#D7C6F3"
                    fill="#D7C6F3"
                  />
                  <Area
                    type="monotone"
                    dataKey="battery_discharge"
                    name="battery_discharge (kW)"
                    stroke="#58B90A"
                    fill="#58B90A"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Card>
          </Spin>
        </Col>
      </Row>
    </div>
  );
};

const mapDispatchToProps = {
  fetchWeatherReadingsData,
  fetchComponentsTableData,
  fetchSolarLiveData,
  fetchConsumptionsData,
  fetchPvProductionData,
  fetchBatterySystemData,
};

const mapStateToProps = (state) => ({
  solar: state.solarReducer,
});

export default connect(mapStateToProps, mapDispatchToProps)(SolarOverviewPage);