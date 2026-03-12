import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts'

const COLORS = ['#22c55e', '#ef4444']

interface Props {
  data: Array<{ name: string; value: number }>
}

export function BillableSplitChart({ data }: Props) {
  if (data.length === 0) {
    return <p>No data for selected period.</p>
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name">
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
