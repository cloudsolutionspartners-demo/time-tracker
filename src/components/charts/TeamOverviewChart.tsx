import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'

interface Props {
  data: Array<{ name: string; hours: number }>
}

export function TeamOverviewChart({ data }: Props) {
  if (data.length === 0) {
    return <p>No data for selected period.</p>
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis unit="h" />
        <Tooltip />
        <Bar dataKey="hours" fill="#6366f1" />
      </BarChart>
    </ResponsiveContainer>
  )
}
