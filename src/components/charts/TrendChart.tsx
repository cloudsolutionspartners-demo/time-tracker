import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'

interface Props {
  data: Array<{ date: string; hours: number }>
}

export function TrendChart({ data }: Props) {
  if (data.length === 0) {
    return <p>No data for selected period.</p>
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="date" />
        <YAxis unit="h" />
        <Tooltip />
        <Line type="monotone" dataKey="hours" stroke="#6366f1" dot={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}
