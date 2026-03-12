import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts'

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6']

interface Props {
  data: Array<{ name: string; hours: number }>
}

export function HoursPerProjectChart({ data }: Props) {
  if (data.length === 0) {
    return <p>No data for selected period.</p>
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie data={data} dataKey="hours" nameKey="name">
          {data.map((_entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(v) => (typeof v === 'number' ? v.toFixed(1) + 'h' : v)} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  )
}
