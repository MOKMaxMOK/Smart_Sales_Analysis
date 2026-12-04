import { Chart as ChartJS, type ChartOptions, type TooltipItem, CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend, Filler } from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend, Filler)
ChartJS.defaults.font.family = 'Inter, system-ui, sans-serif'
ChartJS.defaults.color = '#738078'
ChartJS.defaults.plugins.legend.display = false
export const chartOptions = (currency = false): ChartOptions<'bar' | 'line'> => ({
  responsive: true, maintainAspectRatio: false,
  plugins: { tooltip: { backgroundColor: '#15211b', padding: 12, cornerRadius: 8, callbacks: { label: (ctx: TooltipItem<'bar' | 'line'>) => currency ? `HK$${ctx.parsed.y.toLocaleString("en-HK")}` : ctx.parsed.y.toLocaleString() } } },
  scales: { x: { grid: { display: false }, border: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 20 } }, y: { beginAtZero: true, border: { display: false }, grid: { color: '#edf0ec' }, ticks: { callback: (v: string | number) => currency ? `${(Number(v) / 1000).toFixed(0)}k` : Number(v) } } }
})
export const segmentColors = ['#2f5d46', '#8bb99a', '#ed7846', '#d8b65b', '#7593aa']
