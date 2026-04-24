import { startTransition, useEffect, useState } from "react";
import EnglishTrainer from "./EnglishTrainer";

const STORAGE_KEY = "chronovault_react_v1";
const LEGACY_STORAGE_KEY = "chronovault_v2";
const WORKSPACE_STORAGE_KEY = "chronovault_workspace_v1";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const QUICK_AMOUNTS = [100, 500, 1000, 5000];

const CURRENCIES = {
  INR: { symbol: "₹", locale: "en-IN", label: "Indian Rupee", flag: "IN" },
  USD: { symbol: "$", locale: "en-US", label: "US Dollar", flag: "US" },
  EUR: { symbol: "€", locale: "en-DE", label: "Euro", flag: "EU" },
};

const MOODS = [
  { key: "victorious", icon: "🏆", label: "Victorious" },
  { key: "happy", icon: "😊", label: "Happy" },
  { key: "neutral", icon: "😐", label: "Neutral" },
  { key: "stressed", icon: "😰", label: "Stressed" },
  { key: "skip", icon: "⛔", label: "Skip" },
];

function pad(value) {
  return value.toString().padStart(2, "0");
}

function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toMonthKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-01`;
}

function parseDateKey(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addMonths(date, count) {
  const copy = new Date(date);
  copy.setMonth(copy.getMonth() + count);
  return copy;
}

function getDaysBetween(start, end) {
  const startDate = parseDateKey(toDateKey(start));
  const endDate = parseDateKey(toDateKey(end));
  return Math.round((endDate - startDate) / 86400000);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function sanitizeCurrency(currency) {
  return Object.prototype.hasOwnProperty.call(CURRENCIES, currency) ? currency : "INR";
}

function sanitizeEntries(entries) {
  if (!entries || typeof entries !== "object") {
    return {};
  }

  return Object.entries(entries).reduce((accumulator, [dateKey, entry]) => {
    if (!entry || typeof entry !== "object") {
      return accumulator;
    }

    accumulator[dateKey] = {
      amount: Number(entry.amount) || 0,
      note: typeof entry.note === "string" ? entry.note : "",
      mood: typeof entry.mood === "string" ? entry.mood : "",
      timestamp: typeof entry.timestamp === "string" ? entry.timestamp : new Date().toISOString(),
    };

    return accumulator;
  }, {});
}

function formatMoney(value, currency) {
  const config = CURRENCIES[sanitizeCurrency(currency)];
  return `${config.symbol}${Math.round(value || 0).toLocaleString(config.locale)}`;
}

function formatLongDate(dateKey) {
  return parseDateKey(dateKey).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatShortDate(dateKey) {
  return parseDateKey(dateKey).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function createGoalId() {
  return `goal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function createGoalRecord(overrides = {}) {
  return {
    id: overrides.id || createGoalId(),
    amount: Number(overrides.amount) || 0,
    deadline: typeof overrides.deadline === "string" ? overrides.deadline : "",
    name:
      typeof overrides.name === "string" && overrides.name.trim()
        ? overrides.name.trim()
        : "Velocity Fund",
    startDate:
      typeof overrides.startDate === "string" && overrides.startDate
        ? overrides.startDate
        : toDateKey(new Date()),
    currency: sanitizeCurrency(overrides.currency),
    entries: sanitizeEntries(overrides.entries),
    viewMonth:
      typeof overrides.viewMonth === "string" && overrides.viewMonth
        ? toMonthKey(parseDateKey(overrides.viewMonth))
        : toMonthKey(new Date()),
    celebrated: Boolean(overrides.celebrated),
    createdAt:
      typeof overrides.createdAt === "string" && overrides.createdAt
        ? overrides.createdAt
        : new Date().toISOString(),
  };
}

function sanitizeGoalRecord(goal, fallbackId) {
  return createGoalRecord({
    ...goal,
    id:
      typeof goal?.id === "string" && goal.id.trim()
        ? goal.id
        : fallbackId || createGoalId(),
  });
}

function getDefaultSnapshot() {
  return {
    goals: {},
    goalOrder: [],
    activeGoalId: null,
    theme: "dark",
  };
}

function loadSnapshot() {
  const fallback = getDefaultSnapshot();

  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEY);

    if (!raw) {
      return fallback;
    }

    const parsed = JSON.parse(raw);
    const theme = parsed.theme === "light" ? "light" : "dark";

    if (parsed.goals && typeof parsed.goals === "object") {
      const orderedIds = Array.isArray(parsed.goalOrder)
        ? parsed.goalOrder.filter((goalId) => parsed.goals[goalId])
        : Object.keys(parsed.goals);
      const goals = orderedIds.reduce((accumulator, goalId) => {
        accumulator[goalId] = sanitizeGoalRecord(parsed.goals[goalId], goalId);
        return accumulator;
      }, {});
      const activeGoalId = orderedIds.includes(parsed.activeGoalId)
        ? parsed.activeGoalId
        : orderedIds[0] || null;

      return {
        goals,
        goalOrder: orderedIds,
        activeGoalId,
        theme,
      };
    }

    const legacyGoal = parsed.goal ?? {};
    const legacyEntries = sanitizeEntries(parsed.entries);
    const hasLegacyGoal =
      Number(legacyGoal.amount) > 0 ||
      Boolean(legacyGoal.deadline) ||
      Object.keys(legacyEntries).length > 0;

    if (hasLegacyGoal) {
      const legacyId = "goal-legacy";
      const viewMonth = parsed.viewMonth
        ? toMonthKey(parseDateKey(parsed.viewMonth))
        : parsed.viewDate
          ? toMonthKey(new Date(parsed.viewDate))
          : toMonthKey(new Date());
      const goalRecord = sanitizeGoalRecord(
        {
          ...legacyGoal,
          id: legacyId,
          entries: legacyEntries,
          viewMonth,
          celebrated: parsed.celebrated,
        },
        legacyId,
      );

      return {
        goals: {
          [legacyId]: goalRecord,
        },
        goalOrder: [legacyId],
        activeGoalId: legacyId,
        theme,
      };
    }

    return fallback;
  } catch (error) {
    return fallback;
  }
}

function createGoalForm(goal) {
  return {
    amount: goal?.amount ? String(goal.amount) : "",
    deadline: goal?.deadline || toDateKey(addMonths(new Date(), 6)),
    name: goal?.name || "Velocity Fund",
    currency: sanitizeCurrency(goal?.currency || "INR"),
  };
}

function getEntriesTotal(entries) {
  return Object.values(entries || {}).reduce((sum, entry) => sum + (entry.amount || 0), 0);
}

function shiftMonth(monthKey, offset) {
  const next = parseDateKey(monthKey);
  next.setMonth(next.getMonth() + offset);
  return toMonthKey(next);
}

function buildCalendarCells(monthKey) {
  const monthDate = parseDateKey(monthKey);
  const year = monthDate.getFullYear();
  const monthIndex = monthDate.getMonth();
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = firstDay.getDay();
  const totalDays = new Date(year, monthIndex + 1, 0).getDate();
  const totalSlots = Math.ceil((startOffset + totalDays) / 7) * 7;

  return Array.from({ length: totalSlots }, (_, index) => {
    const date = new Date(year, monthIndex, index - startOffset + 1);
    return {
      dateKey: toDateKey(date),
      day: date.getDate(),
      inCurrentMonth: date.getMonth() === monthIndex,
    };
  });
}

function getCurrentStreak(entries, goalStartDate) {
  if (!goalStartDate) {
    return 0;
  }

  const today = parseDateKey(toDateKey(new Date()));
  const start = parseDateKey(goalStartDate);
  let streak = 0;
  let pointer = new Date(today);

  while (pointer >= start) {
    const key = toDateKey(pointer);
    if ((entries[key]?.amount || 0) > 0) {
      streak += 1;
      pointer.setDate(pointer.getDate() - 1);
      continue;
    }

    break;
  }

  return streak;
}

function getHeatLevel(amount, optimalDaily) {
  if (!amount || !optimalDaily) {
    return 0;
  }

  const ratio = amount / optimalDaily;
  if (ratio >= 2) {
    return 4;
  }
  if (ratio >= 1.2) {
    return 3;
  }
  if (ratio >= 0.8) {
    return 2;
  }
  return 1;
}

function getMoodDistribution(entries) {
  return Object.values(entries).reduce((accumulator, entry) => {
    if (entry.mood) {
      accumulator[entry.mood] = (accumulator[entry.mood] || 0) + 1;
    }
    return accumulator;
  }, {});
}

function getMonthlyBreakdown(entries) {
  const grouped = Object.entries(entries).reduce((accumulator, [dateKey, entry]) => {
    const month = dateKey.slice(0, 7);
    accumulator[month] = (accumulator[month] || 0) + (entry.amount || 0);
    return accumulator;
  }, {});

  return Object.entries(grouped)
    .sort((left, right) => right[0].localeCompare(left[0]))
    .map(([month, total]) => ({
      month,
      label: parseDateKey(`${month}-01`).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      }),
      total,
    }));
}

function getWeekdayTotals(entries) {
  const totals = WEEKDAYS.map((label) => ({ label, total: 0 }));

  Object.entries(entries).forEach(([dateKey, entry]) => {
    const weekday = parseDateKey(dateKey).getDay();
    totals[weekday].total += entry.amount || 0;
  });

  return totals;
}

function getTimelineSeries(entries, startDate, endDate) {
  if (!startDate || !endDate || endDate < startDate) {
    return [];
  }

  const points = [];
  let cumulative = 0;
  const cursor = parseDateKey(startDate);
  const end = parseDateKey(endDate);

  while (cursor <= end) {
    const dateKey = toDateKey(cursor);
    const amount = entries[dateKey]?.amount || 0;
    cumulative += amount;
    points.push({
      dateKey,
      label: formatShortDate(dateKey),
      amount,
      cumulative,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return points;
}

function compressSeries(series, maxPoints = 12) {
  if (series.length <= maxPoints) {
    return series;
  }

  return Array.from({ length: maxPoints }, (_, index) => {
    const position = Math.round((index * (series.length - 1)) / (maxPoints - 1));
    return series[position];
  });
}

function formatMoneyForPdf(value, currency) {
  const config = CURRENCIES[sanitizeCurrency(currency)];
  return `${currency} ${Math.round(value || 0).toLocaleString(config.locale)}`;
}

function getScreenAlerts({
  hasGoal,
  entryCount,
  totalSaved,
  percentComplete,
  daysLeft,
  remaining,
  requiredDaily,
  optimalDaily,
  averageDaily,
  goalName,
  currency,
}) {
  if (!hasGoal) {
    return [];
  }

  const alerts = [];

  if (entryCount === 0) {
    alerts.push({
      tone: "warning",
      title: "No savings logged yet",
      copy: `Start with one deposit to unlock better forecasts for ${goalName}.`,
    });
  }

  if (daysLeft > 0 && optimalDaily > 0 && requiredDaily > optimalDaily * 1.35) {
    alerts.push({
      tone: "danger",
      title: "Daily target jumped",
      copy: `You now need ${formatMoney(requiredDaily, currency)} per day, which is well above the original pace.`,
    });
  } else if (daysLeft > 0 && averageDaily > 0 && averageDaily < requiredDaily) {
    alerts.push({
      tone: "warning",
      title: "Pace is behind schedule",
      copy: `Your average pace is ${formatMoney(averageDaily, currency)} while the current need is ${formatMoney(requiredDaily, currency)}.`,
    });
  }

  if (daysLeft <= 7 && remaining > 0) {
    alerts.push({
      tone: remaining > requiredDaily * 2 ? "danger" : "warning",
      title: "Deadline is close",
      copy: `${daysLeft} days remain and ${formatMoney(remaining, currency)} is still open.`,
    });
  }

  if (!alerts.length) {
    alerts.push({
      tone: percentComplete >= 100 ? "success" : "success",
      title: percentComplete >= 100 ? "Goal already complete" : "Plan looks steady",
      copy:
        percentComplete >= 100
          ? `You have already cleared ${goalName}. Future entries grow the buffer.`
          : `${goalName} is on a healthy track. Keep logging entries so the projection stays sharp.`,
    });
  }

  return alerts.slice(0, 3);
}

function getChartCoordinates(series, width, height, maxValue) {
  const paddingX = 22;
  const paddingY = 18;
  const usableWidth = width - paddingX * 2;
  const usableHeight = height - paddingY * 2;

  return series.map((point, index) => {
    const x =
      series.length === 1
        ? width / 2
        : paddingX + (usableWidth * index) / (series.length - 1);
    const normalized = maxValue > 0 ? point.value / maxValue : 0;
    const y = height - paddingY - normalized * usableHeight;
    return { ...point, x, y };
  });
}

function drawPdfBarChart(doc, { data, x, y, width, height }) {
  doc.setDrawColor(206, 222, 233);
  doc.roundedRect(x, y, width, height, 16, 16);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(15, 36, 48);
  doc.text("Savings graph", x + 18, y + 24);

  if (!data.length || Math.max(...data.map((item) => item.value), 0) <= 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(96, 117, 129);
    doc.text("Not enough data yet for a chart. Add a few entries and export again.", x + 18, y + 52);
    return;
  }

  const chartX = x + 18;
  const chartY = y + 42;
  const chartWidth = width - 36;
  const chartHeight = height - 66;
  const maxValue = Math.max(...data.map((item) => item.value), 1);
  const slotWidth = chartWidth / data.length;

  doc.setDrawColor(220, 231, 237);
  doc.line(chartX, chartY + chartHeight, chartX + chartWidth, chartY + chartHeight);

  data.forEach((item, index) => {
    const barWidth = slotWidth * 0.58;
    const barX = chartX + slotWidth * index + (slotWidth - barWidth) / 2;
    const barHeight = (item.value / maxValue) * (chartHeight - 18);
    const barY = chartY + chartHeight - barHeight;

    doc.setFillColor(40, 194, 200);
    doc.roundedRect(barX, barY, barWidth, barHeight, 4, 4, "F");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(96, 117, 129);
    doc.text(item.label, barX + barWidth / 2, y + height - 12, { align: "center" });
  });
}

function exportSnapshot(snapshot) {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `chronovault_backup_${toDateKey(new Date())}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function getTone(requiredDaily, optimalDaily, isComplete) {
  if (isComplete) {
    return "success";
  }
  if (!optimalDaily) {
    return "neutral";
  }
  if (requiredDaily <= optimalDaily) {
    return "success";
  }
  if (requiredDaily > optimalDaily * 1.5) {
    return "danger";
  }
  return "warning";
}

function getInsight({
  percent,
  daysLeft,
  totalSaved,
  remaining,
  goalName,
  requiredDaily,
  projected,
  targetAmount,
  currency,
}) {
  if (percent >= 100) {
    return {
      title: "Goal captured",
      copy: `You have officially completed ${goalName}. Everything from here is surplus momentum.`,
      tone: "success",
    };
  }

  if (daysLeft === 0) {
    return {
      title: "Deadline has landed",
      copy: `You still need ${formatMoney(remaining, currency)} to finish strong. Consider extending the timeline or adding a final sprint.`,
      tone: "danger",
    };
  }

  if (totalSaved === 0) {
    return {
      title: "First move wins",
      copy: `A single deposit of ${formatMoney(requiredDaily, currency)} today puts ${goalName} in motion and unlocks pacing data.`,
      tone: "neutral",
    };
  }

  if (projected >= targetAmount) {
    return {
      title: "Trajectory is positive",
      copy: `Your current pace projects a finish above target, which gives you room for rest days without losing the goal.`,
      tone: "success",
    };
  }

  return {
    title: "Pace needs a lift",
    copy: `At the current rhythm you are trending short. Tightening the daily average now will lower the end-of-cycle pressure.`,
    tone: "warning",
  };
}

function getRecommendations({
  totalSaved,
  averageDaily,
  requiredDaily,
  optimalDaily,
  currentStreak,
  daysLeft,
  remaining,
  currency,
}) {
  const suggestions = [];

  if (totalSaved === 0) {
    suggestions.push(`Start with a gentle opening deposit, even ${formatMoney(optimalDaily || 500, currency)} is enough to establish momentum.`);
  }

  if (requiredDaily > optimalDaily && optimalDaily > 0) {
    suggestions.push(`Aim for ${formatMoney(requiredDaily, currency)} over the next few days to re-center the plan.`);
  }

  if (currentStreak >= 3) {
    suggestions.push(`Protect the ${currentStreak}-day streak. Consistency is doing more work than intensity right now.`);
  }

  if (daysLeft > 0 && remaining > 0 && averageDaily > 0 && averageDaily < requiredDaily) {
    suggestions.push(`A weekly catch-up block of ${formatMoney(requiredDaily * 2, currency)} will reduce deadline pressure noticeably.`);
  }

  if (!suggestions.length) {
    suggestions.push("Your pacing looks healthy. Keep logging entries so the guidance stays accurate.");
  }

  return suggestions.slice(0, 3);
}

function ModalShell({ title, subtitle, onClose, size = "medium", children, footer }) {
  return (
    <div className="overlay" role="presentation" onMouseDown={onClose}>
      <section
        className={`dialog dialog--${size}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="dialog__header">
          <div>
            <p className="eyebrow">{subtitle}</p>
            <h2>{title}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close dialog">
            ✕
          </button>
        </header>
        <div className="dialog__body">{children}</div>
        {footer ? <footer className="dialog__footer">{footer}</footer> : null}
      </section>
    </div>
  );
}

function StatCard({ label, value, meta, icon, tone = "neutral" }) {
  return (
    <article className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__top">
        <span>{label}</span>
        <span aria-hidden="true">{icon}</span>
      </div>
      <strong>{value}</strong>
      <p>{meta}</p>
    </article>
  );
}

function AlertCard({ tone, title, copy }) {
  return (
    <article className={`screen-alert screen-alert--${tone}`}>
      <p className="eyebrow">Status</p>
      <h3>{title}</h3>
      <p>{copy}</p>
    </article>
  );
}

function TrendChart({ series, targetValue, currency, valueLabel }) {
  const maxValue = Math.max(targetValue || 0, ...series.map((point) => point.value), 1);
  const chartPoints = getChartCoordinates(series, 420, 220, maxValue);
  const linePath = chartPoints.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const areaPath = chartPoints.length
    ? `${linePath} L ${chartPoints[chartPoints.length - 1].x} 202 L ${chartPoints[0].x} 202 Z`
    : "";
  const targetY = 202 - ((targetValue || 0) / maxValue) * 166;
  const labelPoints = compressSeries(chartPoints, 4);

  if (!series.length || maxValue <= 0) {
    return <div className="chart-empty">Add a few entries to see the trend line.</div>;
  }

  return (
    <div className="chart-shell">
      <div className="chart-head">
        <div>
          <span className="chart-kicker">Cumulative graph</span>
          <strong>{formatMoney(series[series.length - 1].value, currency)}</strong>
        </div>
        <div className="chart-head__meta">{valueLabel}</div>
      </div>
      <div className="chart-stage">
        <svg viewBox="0 0 420 220" role="img" aria-label="Savings trend graph">
          <defs>
            <linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#7ef0c9" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#7ef0c9" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          <line x1="22" y1="202" x2="398" y2="202" className="chart-axis" />
          {targetValue > 0 ? (
            <>
              <line x1="22" y1={targetY} x2="398" y2={targetY} className="chart-target-line" />
              <text x="392" y={targetY - 6} textAnchor="end" className="chart-target-label">
                Target
              </text>
            </>
          ) : null}
          <path d={areaPath} fill="url(#trendFill)" />
          <path d={linePath} fill="none" className="chart-line" />
          {chartPoints.map((point) => (
            <circle key={point.label + point.value} cx={point.x} cy={point.y} r="4" className="chart-dot" />
          ))}
        </svg>
        <div className="chart-labels">
          {labelPoints.map((point) => (
            <span key={`${point.label}-${point.value}`}>{point.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function BarChart({ data, currency, title, emptyCopy }) {
  const maxValue = Math.max(...data.map((item) => item.value), 0);

  if (!data.length || maxValue <= 0) {
    return <div className="chart-empty">{emptyCopy}</div>;
  }

  return (
    <div className="chart-shell">
      <div className="chart-head">
        <div>
          <span className="chart-kicker">{title}</span>
          <strong>{formatMoney(maxValue, currency)}</strong>
        </div>
        <div className="chart-head__meta">Highest bucket</div>
      </div>
      <div className="bar-chart">
        {data.map((item) => (
          <div className="bar-chart__item" key={item.label}>
            <div className="bar-chart__track">
              <span
                className="bar-chart__bar"
                style={{ height: `${Math.max(12, (item.value / maxValue) * 100)}%` }}
              />
            </div>
            <strong>{item.label}</strong>
            <small>{item.value ? formatMoney(item.value, currency) : "--"}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

const BOOTSTRAP_SNAPSHOT = loadSnapshot();

export default function App() {
  const initialGoal = BOOTSTRAP_SNAPSHOT.activeGoalId
    ? BOOTSTRAP_SNAPSHOT.goals[BOOTSTRAP_SNAPSHOT.activeGoalId] ?? null
    : null;
  const [workspaceTab, setWorkspaceTab] = useState(() => {
    try {
      const value = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
      return value === "english" ? "english" : "planner";
    } catch (error) {
      return "planner";
    }
  });
  const [snapshot, setSnapshot] = useState(BOOTSTRAP_SNAPSHOT);
  const [showGoalEditor, setShowGoalEditor] = useState(() => !BOOTSTRAP_SNAPSHOT.activeGoalId);
  const [goalEditorMode, setGoalEditorMode] = useState(() =>
    BOOTSTRAP_SNAPSHOT.activeGoalId ? "edit" : "create",
  );
  const [goalForm, setGoalForm] = useState(() => createGoalForm(initialGoal));
  const [goalError, setGoalError] = useState("");
  const [selectedDate, setSelectedDate] = useState(null);
  const [entryDraft, setEntryDraft] = useState({ amount: "", note: "", mood: "" });
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [notice, setNotice] = useState(null);
  const [scenarioAmount, setScenarioAmount] = useState("5000");
  const [confettiSeed, setConfettiSeed] = useState(0);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const hasAnyGoals = snapshot.goalOrder.length > 0;
  const activeGoal = snapshot.activeGoalId ? snapshot.goals[snapshot.activeGoalId] ?? null : null;
  const todayKey = toDateKey(new Date());
  const entries = activeGoal?.entries ?? {};
  const viewMonth = activeGoal?.viewMonth ?? toMonthKey(new Date());
  const hasGoal = Boolean(activeGoal && activeGoal.amount > 0 && activeGoal.deadline);
  const goalCurrency = activeGoal?.currency ?? "INR";
  const activeGoalName = activeGoal?.name || "Velocity Fund";
  const totalSaved = getEntriesTotal(entries);
  const entryCount = Object.keys(entries).length;
  const targetAmount = activeGoal?.amount || 0;
  const remaining = Math.max(0, targetAmount - totalSaved);
  const percentComplete = targetAmount
    ? clamp((totalSaved / targetAmount) * 100, 0, 999)
    : 0;
  const totalDays = hasGoal
    ? Math.max(
        1,
        getDaysBetween(parseDateKey(activeGoal.startDate), parseDateKey(activeGoal.deadline)),
      )
    : 1;
  const elapsedDays = hasGoal
    ? clamp(
        getDaysBetween(parseDateKey(activeGoal.startDate), parseDateKey(todayKey)) + 1,
        1,
        totalDays,
      )
    : 1;
  const daysLeft = hasGoal
    ? Math.max(0, getDaysBetween(parseDateKey(todayKey), parseDateKey(activeGoal.deadline)))
    : 0;
  const optimalDaily = targetAmount ? targetAmount / totalDays : 0;
  const requiredDaily = daysLeft > 0 ? remaining / daysLeft : remaining;
  const averageDaily = elapsedDays > 0 ? totalSaved / elapsedDays : 0;
  const projectedTotal = totalSaved + averageDaily * daysLeft;
  const currentStreak = getCurrentStreak(entries, activeGoal?.startDate);
  const tone = getTone(requiredDaily, optimalDaily, percentComplete >= 100);
  const moodDistribution = getMoodDistribution(entries);
  const monthlyBreakdown = getMonthlyBreakdown(entries);
  const weekdayTotals = getWeekdayTotals(entries);
  const timelineSeries = hasGoal
    ? getTimelineSeries(entries, activeGoal.startDate, todayKey)
    : [];
  const trendChartSeries = compressSeries(
    timelineSeries.map((point) => ({
      label: point.label,
      value: point.cumulative,
    })),
    14,
  );
  const monthlyGraphData = monthlyBreakdown
    .slice(0, 6)
    .reverse()
    .map((month) => ({
      label: month.label.split(" ")[0],
      fullLabel: month.label,
      value: month.total,
    }));
  const weekdayGraphData = weekdayTotals.map((day) => ({
    label: day.label,
    value: day.total,
  }));
  const calendarCells = buildCalendarCells(viewMonth);
  const nextMilestone = [25, 50, 75, 100].find((mark) => mark > percentComplete) ?? 100;
  const milestoneAmount = (targetAmount * nextMilestone) / 100;
  const milestoneGap = Math.max(0, milestoneAmount - totalSaved);
  const scenarioValue = Math.max(0, Number(scenarioAmount) || 0);
  const scenarioDailyNeed =
    daysLeft > 0 ? Math.max(0, (remaining - scenarioValue) / daysLeft) : Math.max(0, remaining - scenarioValue);
  const scenarioBufferDays = requiredDaily > 0 ? scenarioValue / requiredDaily : 0;
  const insight = getInsight({
    percent: percentComplete,
    daysLeft,
    totalSaved,
    remaining,
    goalName: activeGoalName,
    requiredDaily,
    projected: projectedTotal,
    targetAmount,
    currency: goalCurrency,
  });
  const recommendations = getRecommendations({
    totalSaved,
    averageDaily,
    requiredDaily,
    optimalDaily,
    currentStreak,
    daysLeft,
    remaining,
    currency: goalCurrency,
  });
  const screenAlerts = getScreenAlerts({
    hasGoal,
    entryCount,
    totalSaved,
    percentComplete,
    daysLeft,
    remaining,
    requiredDaily,
    optimalDaily,
    averageDaily,
    goalName: activeGoalName,
    currency: goalCurrency,
  });
  const goalCards = snapshot.goalOrder.map((goalId) => {
    const goal = snapshot.goals[goalId];
    const saved = getEntriesTotal(goal.entries);
    const percent = goal.amount ? clamp((saved / goal.amount) * 100, 0, 999) : 0;
    const goalDaysLeft = goal.deadline
      ? Math.max(0, getDaysBetween(parseDateKey(todayKey), parseDateKey(goal.deadline)))
      : 0;

    return {
      id: goalId,
      name: goal.name,
      currency: goal.currency,
      amount: goal.amount,
      saved,
      percent,
      goalDaysLeft,
      deadline: goal.deadline,
      isActive: goalId === snapshot.activeGoalId,
    };
  });
  const recentEntries = Object.entries(entries)
    .sort((left, right) => right[0].localeCompare(left[0]))
    .slice(0, 5);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  }, [snapshot]);

  useEffect(() => {
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, workspaceTab);
  }, [workspaceTab]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", snapshot.theme);
  }, [snapshot.theme]);

  useEffect(() => {
    if (!selectedDate) {
      return;
    }

    const current = entries[selectedDate] ?? {};
    setEntryDraft({
      amount: current.amount ? String(current.amount) : "",
      note: current.note || "",
      mood: current.mood || "",
    });
  }, [selectedDate, entries]);

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timeout = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key !== "Escape") {
        return;
      }

      setSelectedDate(null);
      setShowAnalytics(false);
      if (hasGoal) {
        setShowGoalEditor(false);
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [hasGoal]);

  useEffect(() => {
    if (!hasGoal) {
      return;
    }

    if (activeGoal?.celebrated || totalSaved < targetAmount) {
      return;
    }

    setSnapshot((current) => ({
      ...current,
      goals: {
        ...current.goals,
        [current.activeGoalId]: {
          ...current.goals[current.activeGoalId],
          celebrated: true,
        },
      },
    }));
    setConfettiSeed((seed) => seed + 1);
    pushNotice("Goal reached. Victory mode looks good on you.", "success");
  }, [activeGoal, hasGoal, targetAmount, totalSaved]);

  function pushNotice(message, tone = "success") {
    setNotice({ id: Date.now(), message, tone });
  }

  function updateActiveGoalRecord(updater) {
    setSnapshot((current) => {
      const goalId = current.activeGoalId;
      const goal = goalId ? current.goals[goalId] : null;

      if (!goalId || !goal) {
        return current;
      }

      return {
        ...current,
        goals: {
          ...current.goals,
          [goalId]: updater(goal),
        },
      };
    });
  }

  function updateGoalField(field, value) {
    setGoalForm((current) => ({ ...current, [field]: value }));
    setGoalError("");
  }

  function openGoalEditor() {
    setGoalEditorMode("edit");
    setGoalForm(createGoalForm(activeGoal));
    setGoalError("");
    setShowGoalEditor(true);
  }

  function openCreateGoal() {
    setGoalEditorMode("create");
    setGoalForm(createGoalForm(null));
    setGoalError("");
    setShowGoalEditor(true);
  }

  function switchGoal(goalId) {
    if (!goalId || goalId === snapshot.activeGoalId) {
      return;
    }

    setSelectedDate(null);
    setShowAnalytics(false);
    setShowGoalEditor(false);
    setSnapshot((current) => ({
      ...current,
      activeGoalId: goalId,
    }));
  }

  function closeGoalEditor() {
    if (!hasAnyGoals) {
      return;
    }
    setShowGoalEditor(false);
    setGoalError("");
  }

  function handleGoalSubmit(event) {
    event.preventDefault();

    const amount = Number(goalForm.amount);
    const deadline = goalForm.deadline;
    const minimumDate = toDateKey(new Date());

    if (!amount || amount <= 0) {
      setGoalError("Enter a target amount greater than zero.");
      return;
    }

    if (!deadline) {
      setGoalError("Choose a target date so the planner can calculate pacing.");
      return;
    }

    if (deadline < minimumDate) {
      setGoalError("Use a future date to keep the plan realistic on every device.");
      return;
    }

    if (goalEditorMode === "create" || !activeGoal) {
      const nextGoal = createGoalRecord({
        amount,
        deadline,
        name: goalForm.name.trim() || "Velocity Fund",
        startDate: toDateKey(new Date()),
        currency: sanitizeCurrency(goalForm.currency),
        viewMonth: toMonthKey(new Date()),
      });

      setSnapshot((current) => ({
        ...current,
        goals: {
          ...current.goals,
          [nextGoal.id]: nextGoal,
        },
        goalOrder: [nextGoal.id, ...current.goalOrder],
        activeGoalId: nextGoal.id,
      }));
    } else {
      setSnapshot((current) => {
        const goal = current.goals[current.activeGoalId];
        const nextCelebrated = getEntriesTotal(goal.entries) >= amount;

        return {
          ...current,
          goals: {
            ...current.goals,
            [current.activeGoalId]: {
              ...goal,
              amount,
              deadline,
              name: goalForm.name.trim() || "Velocity Fund",
              currency: sanitizeCurrency(goalForm.currency),
              celebrated: nextCelebrated,
            },
          },
        };
      });
    }

    setShowGoalEditor(false);
    setGoalError("");
    pushNotice(
      goalEditorMode === "create"
        ? "New goal saved locally. You can switch between goals anytime."
        : "Goal settings refreshed.",
      "success",
    );
  }

  function moveMonth(offset) {
    startTransition(() => {
      updateActiveGoalRecord((goal) => ({
        ...goal,
        viewMonth: shiftMonth(goal.viewMonth, offset),
      }));
    });
  }

  function jumpToToday() {
    const nextMonth = toMonthKey(new Date());
    startTransition(() => {
      updateActiveGoalRecord((goal) => ({
        ...goal,
        viewMonth: nextMonth,
      }));
    });

    window.setTimeout(() => {
      const today = document.querySelector('[data-today="true"]');
      today?.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
    }, 120);
  }

  function toggleTheme() {
    setSnapshot((current) => ({
      ...current,
      theme: current.theme === "dark" ? "light" : "dark",
    }));
  }

  function handleJsonExport() {
    exportSnapshot(snapshot);
    pushNotice("Backup exported as JSON.", "success");
  }

  const handleExport = handleJsonExport;

  async function handlePdfExport() {
    if (!hasGoal) {
      pushNotice("Create a goal before downloading a PDF report.", "warning");
      return;
    }

    if (isExportingPdf) {
      return;
    }

    setIsExportingPdf(true);

    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 42;
      const cardGap = 14;
      const cardWidth = (pageWidth - margin * 2 - cardGap) / 2;
      const summaryCards = [
        { label: "Target", value: formatMoneyForPdf(targetAmount, goalCurrency) },
        { label: "Saved", value: formatMoneyForPdf(totalSaved, goalCurrency) },
        { label: "Remaining", value: formatMoneyForPdf(remaining, goalCurrency) },
        {
          label: "Daily need",
          value: daysLeft > 0 ? `${formatMoneyForPdf(requiredDaily, goalCurrency)} / day` : formatMoneyForPdf(requiredDaily, goalCurrency),
        },
      ];

      doc.setFillColor(7, 19, 26);
      doc.rect(0, 0, pageWidth, 110, "F");
      doc.setTextColor(239, 249, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(24);
      doc.text("Grace App Report", margin, 54);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.text(activeGoalName, margin, 78);
      doc.text(`Window: ${activeGoal.startDate} to ${activeGoal.deadline}`, margin, 96);

      let y = 136;
      summaryCards.forEach((card, index) => {
        const x = margin + (index % 2) * (cardWidth + cardGap);
        const rowOffset = Math.floor(index / 2) * 86;
        const top = y + rowOffset;

        doc.setFillColor(247, 251, 252);
        doc.setDrawColor(206, 222, 233);
        doc.roundedRect(x, top, cardWidth, 72, 14, 14, "FD");
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(96, 117, 129);
        doc.text(card.label, x + 16, top + 24);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(15, 36, 48);
        doc.text(card.value, x + 16, top + 50);
      });

      y += 186;
      drawPdfBarChart(doc, {
        data: monthlyGraphData.length ? monthlyGraphData : weekdayGraphData,
        x: margin,
        y,
        width: pageWidth - margin * 2,
        height: 170,
      });

      y += 196;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(15, 36, 48);
      doc.text("On-screen warnings", margin, y);
      y += 16;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      screenAlerts.forEach((alert) => {
        const lines = doc.splitTextToSize(`${alert.title}: ${alert.copy}`, pageWidth - margin * 2 - 10);
        doc.text(lines, margin, y + 10);
        y += lines.length * 13 + 8;
      });

      y += 8;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text("Recent entries", margin, y);
      y += 16;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      if (!recentEntries.length) {
        doc.text("No saved entries yet.", margin, y + 10);
      } else {
        recentEntries.forEach(([dateKey, entry]) => {
          doc.setDrawColor(228, 235, 239);
          doc.line(margin, y + 14, pageWidth - margin, y + 14);
          doc.text(formatShortDate(dateKey), margin, y);
          doc.text(formatMoneyForPdf(entry.amount, goalCurrency), margin + 120, y);
          doc.text((entry.note || "No note").slice(0, 52), margin + 240, y);
          y += 24;
        });
      }

      doc.save(`chronovault_report_${toDateKey(new Date())}.pdf`);
      pushNotice("PDF report downloaded.", "success");
    } catch (error) {
      pushNotice("Could not create the PDF report right now.", "danger");
    } finally {
      setIsExportingPdf(false);
    }
  }

  function handleDayOpen(dateKey, enabled) {
    if (!enabled) {
      return;
    }
    setSelectedDate(dateKey);
  }

  function updateEntryField(field, value) {
    setEntryDraft((current) => ({ ...current, [field]: value }));
  }

  function applyQuickAmount(amount) {
    const currentValue = Number(entryDraft.amount) || 0;
    updateEntryField("amount", String(currentValue + amount));
  }

  function handleEntrySave() {
    if (!selectedDate) {
      return;
    }

    const amount = Number(entryDraft.amount) || 0;
    const note = entryDraft.note.trim();
    const mood = entryDraft.mood;
    const dateKey = selectedDate;

    setSnapshot((current) => {
      const goal = current.goals[current.activeGoalId];
      const nextEntries = { ...goal.entries };

      if (amount <= 0 && !note && !mood) {
        delete nextEntries[dateKey];
      } else {
        nextEntries[dateKey] = {
          amount,
          note,
          mood,
          timestamp: new Date().toISOString(),
        };
      }

      return {
        ...current,
        goals: {
          ...current.goals,
          [current.activeGoalId]: {
            ...goal,
            entries: nextEntries,
          },
        },
      };
    });

    setSelectedDate(null);
    pushNotice(
      amount > 0
        ? `Logged ${formatMoney(amount, goalCurrency)} for ${formatShortDate(dateKey)}.`
        : `Updated ${formatShortDate(dateKey)}.`,
      "success",
    );
  }

  function handleEntryDelete() {
    if (!selectedDate) {
      return;
    }

    const dateKey = selectedDate;
    setSnapshot((current) => {
      const goal = current.goals[current.activeGoalId];
      const nextEntries = { ...goal.entries };
      delete nextEntries[dateKey];
      return {
        ...current,
        goals: {
          ...current.goals,
          [current.activeGoalId]: {
            ...goal,
            entries: nextEntries,
          },
        },
      };
    });
    setSelectedDate(null);
    pushNotice(`Removed the entry for ${formatShortDate(dateKey)}.`, "warning");
  }

  const activeEntry = selectedDate ? entries[selectedDate] : null;
  const activeAmount = Number(entryDraft.amount) || 0;
  const previewTotal = totalSaved - (activeEntry?.amount || 0) + activeAmount;
  const previewRemaining = Math.max(0, targetAmount - previewTotal);
  const previewDailyNeed =
    daysLeft > 0 ? Math.max(0, previewRemaining / daysLeft) : previewRemaining;

  const bestWeekday = [...weekdayTotals].sort((left, right) => right.total - left.total)[0];

  return (
    <div className="app-shell">
      <div className="ambient ambient--one" aria-hidden="true" />
      <div className="ambient ambient--two" aria-hidden="true" />

      {workspaceTab === "planner" && confettiSeed ? (
        <div className="confetti-layer" aria-hidden="true" key={confettiSeed}>
          {Array.from({ length: 24 }, (_, index) => (
            <span
              className="confetti-piece"
              key={index}
              style={{
                left: `${(index / 24) * 100}%`,
                animationDelay: `${(index % 6) * 0.08}s`,
              }}
            />
          ))}
        </div>
      ) : null}

      <header className="shell-header">
        <div className="brand">
          <div className="brand__mark">G</div>
          <div>
            <p className="eyebrow">Grace Workspace</p>
            <h1>Grace App</h1>
          </div>
        </div>

        <div className="workspace-toggle" role="tablist" aria-label="Workspace tabs">
          <button
            className={`workspace-pill ${workspaceTab === "planner" ? "is-active" : ""}`}
            type="button"
            role="tab"
            aria-selected={workspaceTab === "planner"}
            onClick={() => setWorkspaceTab("planner")}
          >
            Planner
          </button>
          <button
            className={`workspace-pill ${workspaceTab === "english" ? "is-active" : ""}`}
            type="button"
            role="tab"
            aria-selected={workspaceTab === "english"}
            onClick={() => setWorkspaceTab("english")}
          >
            English Mastery
          </button>
        </div>

        <div className="header-actions">
          <button className="icon-button" type="button" onClick={toggleTheme} aria-label="Toggle theme">
            {snapshot.theme === "dark" ? "Light" : "Dark"}
          </button>
          {workspaceTab === "planner" ? (
            <>
              <button className="icon-button" type="button" onClick={() => setShowAnalytics(true)} aria-label="Open analytics">
                Stats
              </button>
              <button className="icon-button" type="button" onClick={handleExport} aria-label="Export data">
                Export
              </button>
            </>
          ) : null}
        </div>
      </header>

      <main className="shell-content">
        {workspaceTab === "planner" ? (
          <>
            <section className="hero-grid">
          <article className="hero-card">
            <div className="hero-card__content">
              <p className="eyebrow">Temporal Wealth Planner</p>
              <h2>{activeGoalName}</h2>
              <p className="hero-copy">
                Track multiple savings plans locally, switch between them instantly, and keep the
                experience readable across mobile, tablet, and desktop screens.
              </p>

              <div className="progress-block">
                <div className="progress-block__meta">
                  <span>{formatMoney(totalSaved, goalCurrency)} saved</span>
                  <span>{percentComplete.toFixed(1)}%</span>
                </div>
                <div className="progress-track" aria-hidden="true">
                  <span style={{ width: `${clamp(percentComplete, 0, 100)}%` }} />
                </div>
              </div>

              <div className="chip-row">
                <button className="chip chip--accent" type="button" onClick={() => handleDayOpen(todayKey, hasGoal)}>
                  Log today
                </button>
                <button className="chip" type="button" onClick={jumpToToday}>
                  Jump to today
                </button>
                <button className="chip" type="button" onClick={openGoalEditor}>
                  Goal settings
                </button>
                <button className="chip" type="button" onClick={openCreateGoal}>
                  New goal
                </button>
              </div>
            </div>

            <div className="hero-orbit" style={{ "--progress-angle": `${clamp(percentComplete, 0, 100) * 3.6}deg` }}>
              <div className="hero-orbit__core">
                <span>Next milestone</span>
                <strong>{nextMilestone}%</strong>
                <p>{formatMoney(milestoneGap, goalCurrency)} to go</p>
              </div>
            </div>
          </article>

          <article className={`insight-card insight-card--${insight.tone}`}>
            <div className="insight-card__header">
              <p className="eyebrow">Live insight</p>
              <span>{daysLeft} days left</span>
            </div>
            <h3>{insight.title}</h3>
            <p>{insight.copy}</p>
            <div className="insight-card__metrics">
              <div>
                <span>Daily need</span>
                <strong>{formatMoney(requiredDaily, goalCurrency)}</strong>
              </div>
              <div>
                <span>Average pace</span>
                <strong>{formatMoney(averageDaily, goalCurrency)}</strong>
              </div>
            </div>
          </article>
        </section>

        <section className="goal-vault panel">
          <div className="panel__header">
            <div>
              <p className="eyebrow">Goal vault</p>
              <h3>Saved locally inside the app</h3>
            </div>

            <div className="panel-inline-actions">
              <button className="button button--ghost button--compact" type="button" onClick={openCreateGoal}>
                Add goal
              </button>
            </div>
          </div>

          {goalCards.length ? (
            <div className="goal-rail" role="tablist" aria-label="Saved goals">
              {goalCards.map((goal) => (
                <button
                  key={goal.id}
                  className={`goal-card ${goal.isActive ? "is-active" : ""}`}
                  type="button"
                  onClick={() => switchGoal(goal.id)}
                  aria-pressed={goal.isActive}
                >
                  <div className="goal-card__top">
                    <strong>{goal.name}</strong>
                    <span>{goal.percent.toFixed(0)}%</span>
                  </div>
                  <p>{formatMoney(goal.saved, goal.currency)} saved</p>
                  <small>
                    {goal.deadline ? `${formatShortDate(goal.deadline)} deadline` : "No deadline"}
                  </small>
                </button>
              ))}
            </div>
          ) : (
            <div className="goal-vault__empty">
              Create your first goal to start tracking separate savings timelines locally.
            </div>
          )}
        </section>

        <section className="stats-grid">
          <StatCard
            label="Target"
            value={formatMoney(targetAmount, goalCurrency)}
            meta={hasGoal ? formatLongDate(activeGoal.deadline) : "Create a goal to begin"}
            icon="🎯"
          />
          <StatCard
            label="Saved"
            value={formatMoney(totalSaved, goalCurrency)}
            meta={`${percentComplete.toFixed(1)}% complete`}
            icon="💰"
            tone="success"
          />
          <StatCard
            label="Remaining"
            value={formatMoney(remaining, goalCurrency)}
            meta={daysLeft ? `${daysLeft} days to finish` : "Ready for a reset"}
            icon="🧭"
          />
          <StatCard
            label="Daily need"
            value={formatMoney(requiredDaily, goalCurrency)}
            meta={`${currentStreak} day streak active`}
            icon="⚡"
            tone={tone}
          />
        </section>

        <section className="warning-grid">
          {screenAlerts.map((alert) => (
            <AlertCard key={alert.title} tone={alert.tone} title={alert.title} copy={alert.copy} />
          ))}
        </section>

        <section className="chart-grid">
          <article className="panel">
            <div className="panel__header">
              <div>
                <p className="eyebrow">Growth graph</p>
                <h3>Cumulative progress</h3>
              </div>
            </div>

            <TrendChart
              series={trendChartSeries}
              targetValue={targetAmount}
              currency={goalCurrency}
              valueLabel={`${entryCount} tracked entries`}
            />
          </article>

          <article className="panel">
            <div className="panel__header">
              <div>
                <p className="eyebrow">Distribution graph</p>
                <h3>Recent monthly totals</h3>
              </div>
            </div>

            <BarChart
              data={monthlyGraphData}
              currency={goalCurrency}
              title="Monthly savings"
              emptyCopy="Monthly bars will appear after you log savings across at least one month."
            />
          </article>
        </section>

        <section className="workspace-grid">
          <article className="panel panel--calendar">
            <div className="panel__header">
              <div>
                <p className="eyebrow">Calendar heatmap</p>
                <h3>{parseDateKey(viewMonth).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h3>
              </div>

              <div className="calendar-controls">
                <button className="icon-button" type="button" onClick={() => moveMonth(-1)} aria-label="Previous month">
                  ←
                </button>
                <button className="icon-button" type="button" onClick={() => moveMonth(1)} aria-label="Next month">
                  →
                </button>
              </div>
            </div>

            <div className="calendar-scroll">
              <div className="calendar-grid calendar-grid--labels">
                {WEEKDAYS.map((weekday) => (
                  <div key={weekday} className="weekday-label">
                    {weekday}
                  </div>
                ))}
              </div>

              <div className="calendar-grid">
                {calendarCells.map((cell) => {
                  const entry = entries[cell.dateKey];
                  const inGoalRange =
                    hasGoal &&
                    cell.dateKey >= activeGoal.startDate &&
                    cell.dateKey <= activeGoal.deadline;
                  const heat = getHeatLevel(entry?.amount || 0, optimalDaily);
                  const dayClassName = [
                    "calendar-day",
                    cell.inCurrentMonth ? "" : "is-outside",
                    inGoalRange ? "" : "is-locked",
                    cell.dateKey === todayKey ? "is-today" : "",
                    heat ? `heat-${heat}` : "",
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return (
                    <button
                      key={cell.dateKey}
                      className={dayClassName}
                      type="button"
                      onClick={() => handleDayOpen(cell.dateKey, inGoalRange)}
                      disabled={!inGoalRange}
                      data-today={cell.dateKey === todayKey}
                    >
                      <span className="calendar-day__top">
                        <span>{cell.day}</span>
                        {entry?.mood ? <span className="calendar-day__mood">{MOODS.find((item) => item.key === entry.mood)?.icon}</span> : null}
                      </span>
                      {entry?.amount ? (
                        <strong>{Math.round(entry.amount).toLocaleString(CURRENCIES[goalCurrency].locale)}</strong>
                      ) : (
                        <small>{cell.dateKey === todayKey ? "Today" : inGoalRange ? "Tap to log" : "Locked"}</small>
                      )}
                      {entry?.note ? <span className="note-dot" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="legend">
              <span><i className="legend__swatch heat-1" /> Light</span>
              <span><i className="legend__swatch heat-2" /> Steady</span>
              <span><i className="legend__swatch heat-3" /> Strong</span>
              <span><i className="legend__swatch heat-4" /> Sprint</span>
            </div>
          </article>

          <aside className="sidebar-stack">
            <article className="panel">
              <div className="panel__header">
                <div>
                  <p className="eyebrow">Scenario lab</p>
                  <h3>Pressure test the plan</h3>
                </div>
              </div>

              <label className="field">
                <span>What if you save extra today?</span>
                <div className="input-shell">
                  <span>{CURRENCIES[goalCurrency].symbol}</span>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={scenarioAmount}
                    onChange={(event) => setScenarioAmount(event.target.value)}
                    inputMode="numeric"
                  />
                </div>
              </label>

              <div className="mini-grid">
                <div className="mini-card">
                  <span>New daily need</span>
                  <strong>{formatMoney(scenarioDailyNeed, goalCurrency)}</strong>
                </div>
                <div className="mini-card">
                  <span>Buffer created</span>
                  <strong>{Math.floor(scenarioBufferDays)} days</strong>
                </div>
              </div>
            </article>

            <article className="panel">
              <div className="panel__header">
                <div>
                  <p className="eyebrow">Momentum notes</p>
                  <h3>Recommended next moves</h3>
                </div>
              </div>

              <div className="recommendation-list">
                {recommendations.map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </div>

              <div className="panel-inline-actions">
                <button
                  className="button button--ghost button--compact"
                  type="button"
                  onClick={handleJsonExport}
                >
                  Download JSON
                </button>
                <button
                  className="button button--primary button--compact"
                  type="button"
                  onClick={handlePdfExport}
                  disabled={isExportingPdf}
                >
                  {isExportingPdf ? "Preparing PDF..." : "Download PDF"}
                </button>
              </div>
            </article>

            <article className="panel">
              <div className="panel__header">
                <div>
                  <p className="eyebrow">Goal brief</p>
                  <h3>Quick reference</h3>
                </div>
              </div>

              <dl className="detail-list">
                <div>
                  <dt>Launch date</dt>
                  <dd>{hasGoal ? formatShortDate(activeGoal.startDate) : "--"}</dd>
                </div>
                <div>
                  <dt>Projected finish</dt>
                  <dd>{formatMoney(projectedTotal, goalCurrency)}</dd>
                </div>
                <div>
                  <dt>Best weekday</dt>
                  <dd>{bestWeekday?.total ? `${bestWeekday.label} (${formatMoney(bestWeekday.total, goalCurrency)})` : "No pattern yet"}</dd>
                </div>
                <div>
                  <dt>Tracked entries</dt>
                  <dd>{entryCount}</dd>
                </div>
                <div>
                  <dt>Saved goals</dt>
                  <dd>{goalCards.length}</dd>
                </div>
              </dl>
            </article>
          </aside>
        </section>
          </>
        ) : (
          <EnglishTrainer />
        )}
      </main>

      {workspaceTab === "planner" && showGoalEditor ? (
        <div className={`goal-overlay ${hasAnyGoals ? "" : "goal-overlay--immersive"}`}>
          <section className={`goal-sheet ${hasAnyGoals ? "" : "goal-sheet--hero"}`}>
            <div className="goal-sheet__intro">
              <p className="eyebrow">Goal setup</p>
              <h2>Design a savings plan you can switch to on any device.</h2>
              <p>
                Each goal is saved locally inside the app, so you can keep separate timelines for
                travel, emergency funds, gadgets, or anything else without losing the current one.
              </p>

              {!hasAnyGoals ? (
                <ul className="benefit-list">
                  <li>Touch-sized calendar views stay readable on mobile and tablet screens.</li>
                  <li>Every goal is stored locally, with fast switching from the goal vault.</li>
                  <li>Scenario planning, graphs, alerts, and exports all follow the active goal.</li>
                </ul>
              ) : null}
            </div>

            <form className="goal-form" onSubmit={handleGoalSubmit}>
              <div className="form-grid">
                <label className="field">
                  <span>Currency</span>
                  <div className="currency-grid">
                    {Object.entries(CURRENCIES).map(([code, currency]) => (
                      <button
                        key={code}
                        type="button"
                        className={`currency-tile ${goalForm.currency === code ? "is-active" : ""}`}
                        onClick={() => updateGoalField("currency", code)}
                      >
                        <strong>{currency.flag}</strong>
                        <span>{code}</span>
                      </button>
                    ))}
                  </div>
                </label>

                <label className="field">
                  <span>Target amount</span>
                  <div className="input-shell">
                    <span>{CURRENCIES[goalForm.currency].symbol}</span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={goalForm.amount}
                      onChange={(event) => updateGoalField("amount", event.target.value)}
                      inputMode="numeric"
                      placeholder="100000"
                    />
                  </div>
                </label>

                <label className="field">
                  <span>Target date</span>
                  <input
                    type="date"
                    min={toDateKey(new Date())}
                    value={goalForm.deadline}
                    onChange={(event) => updateGoalField("deadline", event.target.value)}
                  />
                </label>

                <label className="field">
                  <span>Goal name</span>
                  <input
                    type="text"
                    value={goalForm.name}
                    onChange={(event) => updateGoalField("name", event.target.value)}
                    placeholder="Dream Home Fund"
                  />
                </label>
              </div>

              {goalError ? (
                <div className="inline-alert inline-alert--danger" role="alert">
                  <strong>Check your goal details</strong>
                  <p>{goalError}</p>
                </div>
              ) : null}

              <div className="dialog__footer">
                {hasAnyGoals ? (
                  <button className="button button--ghost" type="button" onClick={closeGoalEditor}>
                    Cancel
                  </button>
                ) : null}
                <button className="button button--primary" type="submit">
                  {goalEditorMode === "create" ? "Create timeline" : "Update plan"}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}

      {workspaceTab === "planner" && selectedDate ? (
        <ModalShell
          title={formatLongDate(selectedDate)}
          subtitle={`Day ${getDaysBetween(parseDateKey(activeGoal.startDate), parseDateKey(selectedDate)) + 1} of the plan`}
          onClose={() => setSelectedDate(null)}
          footer={
            <>
              {activeEntry ? (
                <button className="button button--danger" type="button" onClick={handleEntryDelete}>
                  Delete
                </button>
              ) : null}
              <button className="button button--ghost" type="button" onClick={() => setSelectedDate(null)}>
                Cancel
              </button>
              <button className="button button--primary" type="button" onClick={handleEntrySave}>
                Save entry
              </button>
            </>
          }
        >
          <div className="form-grid">
            <label className="field">
              <span>Amount saved</span>
              <div className="input-shell">
                <span>{CURRENCIES[goalCurrency].symbol}</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={entryDraft.amount}
                  onChange={(event) => updateEntryField("amount", event.target.value)}
                  inputMode="numeric"
                  placeholder="0"
                />
              </div>
            </label>

            <div className="field">
              <span>Quick add</span>
              <div className="chip-row">
                {QUICK_AMOUNTS.map((value) => (
                  <button key={value} className="chip" type="button" onClick={() => applyQuickAmount(value)}>
                    +{value >= 1000 ? `${value / 1000}K` : value}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span>Mood</span>
              <div className="mood-grid">
                {MOODS.map((mood) => (
                  <button
                    key={mood.key}
                    type="button"
                    className={`mood-button ${entryDraft.mood === mood.key ? "is-active" : ""}`}
                    onClick={() => updateEntryField("mood", entryDraft.mood === mood.key ? "" : mood.key)}
                    aria-pressed={entryDraft.mood === mood.key}
                  >
                    <span>{mood.icon}</span>
                    <small>{mood.label}</small>
                  </button>
                ))}
              </div>
            </div>

            <label className="field field--full">
              <span>Note</span>
              <textarea
                rows="4"
                value={entryDraft.note}
                onChange={(event) => updateEntryField("note", event.target.value)}
                placeholder="Skipped a delivery order, freelance payout arrived, sold old gear..."
              />
            </label>
          </div>

          <section className="impact-card">
            <div>
              <span>Before save</span>
              <strong>{formatMoney(requiredDaily, goalCurrency)}</strong>
            </div>
            <div>
              <span>After save</span>
              <strong>{formatMoney(previewDailyNeed, goalCurrency)}</strong>
            </div>
          </section>
        </ModalShell>
      ) : null}

      {workspaceTab === "planner" && showAnalytics ? (
        <ModalShell
          title="Analytics dashboard"
          subtitle="Responsive snapshot"
          size="wide"
          onClose={() => setShowAnalytics(false)}
          footer={
            <>
              <button className="button button--ghost" type="button" onClick={handleJsonExport}>
                JSON
              </button>
              <button
                className="button button--primary"
                type="button"
                onClick={handlePdfExport}
                disabled={isExportingPdf}
              >
                {isExportingPdf ? "Preparing PDF..." : "Download PDF"}
              </button>
              <button className="button button--ghost" type="button" onClick={() => setShowAnalytics(false)}>
                Close
              </button>
            </>
          }
        >
          <div className="analytics-grid">
            <div className="mini-card">
              <span>Average daily savings</span>
              <strong>{formatMoney(averageDaily, goalCurrency)}</strong>
            </div>
            <div className="mini-card">
              <span>Entries tracked</span>
              <strong>{entryCount}</strong>
            </div>
            <div className="mini-card">
              <span>Current streak</span>
              <strong>{currentStreak} days</strong>
            </div>
            <div className="mini-card">
              <span>Projected total</span>
              <strong>{formatMoney(projectedTotal, goalCurrency)}</strong>
            </div>
          </div>

          <div className="analytics-sections">
            <section className="analytics-card analytics-card--wide">
              <h3>Graphs</h3>
              <div className="analytics-chart-grid">
                <TrendChart
                  series={trendChartSeries}
                  targetValue={targetAmount}
                  currency={goalCurrency}
                  valueLabel={`${daysLeft} days left`}
                />
                <BarChart
                  data={weekdayGraphData}
                  currency={goalCurrency}
                  title="Weekday graph"
                  emptyCopy="Weekday strength appears after your first few savings entries."
                />
              </div>
            </section>

            <section className="analytics-card">
              <h3>Mood distribution</h3>
              <div className="pill-wrap">
                {Object.keys(moodDistribution).length ? (
                  Object.entries(moodDistribution).map(([mood, count]) => {
                    const config = MOODS.find((item) => item.key === mood);
                    return (
                      <span className="pill" key={mood}>
                        {config?.icon} {config?.label}: {count}
                      </span>
                    );
                  })
                ) : (
                  <p className="subtle-text">No mood data yet. Add moods to spot emotional spending patterns.</p>
                )}
              </div>
            </section>

            <section className="analytics-card">
              <h3>Monthly totals</h3>
              <div className="stack-list">
                {monthlyBreakdown.length ? (
                  monthlyBreakdown.slice(0, 4).map((month) => (
                    <div className="stack-row" key={month.month}>
                      <span>{month.label}</span>
                      <strong>{formatMoney(month.total, goalCurrency)}</strong>
                    </div>
                  ))
                ) : (
                  <p className="subtle-text">No entries yet, so monthly totals will appear after your first save.</p>
                )}
              </div>
            </section>

            <section className="analytics-card">
              <h3>Weekday strength</h3>
              <div className="stack-list">
                {weekdayTotals.map((day) => (
                  <div className="stack-row" key={day.label}>
                    <span>{day.label}</span>
                    <strong>{day.total ? formatMoney(day.total, goalCurrency) : "--"}</strong>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </ModalShell>
      ) : null}

      {notice ? <div className={`toast toast--${notice.tone}`}>{notice.message}</div> : null}
    </div>
  );
}
