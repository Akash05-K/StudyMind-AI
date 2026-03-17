import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale,
  PointElement, LineElement,
  BarElement, Title, Tooltip,
  Legend, Filler,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale,
  PointElement, LineElement,
  BarElement, Title, Tooltip,
  Legend, Filler
);

const baseOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#181b27',
      borderColor: 'rgba(255,255,255,0.07)',
      borderWidth: 1,
      titleColor: '#e8eaf6',
      bodyColor: '#6b7090',
      padding: 10,
      cornerRadius: 8,
    },
  },
  scales: {
    x: {
      grid: { color: 'rgba(255,255,255,0.04)' },
      ticks: { color: '#6b7090', font: { family: 'DM Sans', size: 11 } },
      border: { color: 'rgba(255,255,255,0.06)' },
    },
    y: {
      grid: { color: 'rgba(255,255,255,0.04)' },
      ticks: { color: '#6b7090', font: { family: 'DM Sans', size: 11 } },
      border: { color: 'rgba(255,255,255,0.06)' },
    },
  },
};

export function QuizLineChart({ data }) {
  if (!data || data.length === 0) return (
    <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: 13 }}>
      No quiz data yet
    </div>
  );

  const chartData = {
    labels: data.map(d => d.date),
    datasets: [{
      data: data.map(d => d.score),
      borderColor: '#7c6ef7',
      backgroundColor: 'rgba(124,110,247,0.08)',
      pointBackgroundColor: '#7c6ef7',
      pointBorderColor: '#7c6ef7',
      pointRadius: 5,
      pointHoverRadius: 7,
      borderWidth: 2,
      fill: true,
      tension: 0.4,
    }],
  };

  const options = {
    ...baseOptions,
    scales: {
      ...baseOptions.scales,
      y: {
        ...baseOptions.scales.y,
        min: 0, max: 100,
        ticks: {
          ...baseOptions.scales.y.ticks,
          callback: v => v + '%',
        },
      },
    },
  };

  return (
    <div style={{ height: 180 }}>
      <Line data={chartData} options={options} />
    </div>
  );
}

export function StudyBarChart({ data }) {
  if (!data || data.length === 0) return (
    <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: 13 }}>
      No study data yet
    </div>
  );

  const chartData = {
    labels: data.map(d => d.day),
    datasets: [{
      data: data.map(d => d.minutes),
      backgroundColor: data.map((_, i) =>
        i === data.length - 1 ? '#56cfb2' : 'rgba(124,110,247,0.35)'
      ),
      borderRadius: 6,
      borderSkipped: false,
    }],
  };

  const options = {
    ...baseOptions,
    scales: {
      ...baseOptions.scales,
      y: {
        ...baseOptions.scales.y,
        min: 0,
        ticks: {
          ...baseOptions.scales.y.ticks,
          callback: v => v + 'm',
        },
      },
    },
  };

  return (
    <div style={{ height: 180 }}>
      <Bar data={chartData} options={options} />
    </div>
  );
}