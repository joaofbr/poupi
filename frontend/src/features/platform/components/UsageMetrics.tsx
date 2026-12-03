import type { ReactNode } from 'react'
import { QueryError } from '@/components/ui/QueryError'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatDateShort, formatMonthName } from '@/lib/format'
import { usePlatformMetrics } from '../hooks'
import type { Cohort, WeeklyActivity } from '../types'

function monthLabel(iso: string, offset = 0): string {
  const [year, month] = iso.split('-').map(Number)
  return formatMonthName(new Date(year, month - 1 + offset, 1).getMonth()).toLowerCase()
}

export function UsageMetrics({ activeAccounts }: { activeAccounts: number | undefined }) {
  const query = usePlatformMetrics()
  const metrics = query.data

  return (
    <section className="mb-5" aria-labelledby="usage-title">
      <div className="mb-2.5">
        <h2 id="usage-title" className="text-[15px] font-bold">
          Uso
        </h2>
        <p className="text-[12.5px] text-text-3">
          Contas ativas que lançaram algo. Um lançamento dividido ou repetido conta uma vez.
        </p>
      </div>

      {query.isError ? (
        <Panel>
          <QueryError onRetry={() => void query.refetch()} />
        </Panel>
      ) : (
        <>
          <div className="mb-3 grid grid-cols-2 gap-3">
            <Tile label="Lançaram em 7 dias" value={metrics?.activeLast7Days} total={activeAccounts} />
            <Tile label="Lançaram em 30 dias" value={metrics?.activeLast30Days} total={activeAccounts} />
          </div>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Panel title="Por semana">
              {metrics ? <WeeksTable weeks={metrics.weeks} /> : <LoadingRows />}
            </Panel>
            <Panel title="Continuam no mês seguinte">
              {metrics ? <CohortList cohorts={metrics.cohorts} /> : <LoadingRows />}
            </Panel>
          </div>
        </>
      )}
    </section>
  )
}

function Tile({ label, value, total }: { label: string; value: number | undefined; total: number | undefined }) {
  return (
    <div className="rounded-2xl border border-border bg-surface px-4 py-3.5 shadow-card">
      <div className="truncate text-[12.5px] font-semibold text-text-2">{label}</div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="text-[24px] font-extrabold tracking-tight">{value ?? '–'}</span>
        {total !== undefined && (
          <span className="truncate text-[12.5px] text-text-3">de {total} ativas</span>
        )}
      </div>
    </div>
  )
}

function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
      {title && <h3 className="px-4 pb-1 pt-3.5 text-[13.5px] font-bold">{title}</h3>}
      {children}
    </div>
  )
}

function WeeksTable({ weeks }: { weeks: WeeklyActivity[] }) {
  const latestFirst = [...weeks].reverse()
  return (
    <table className="w-full text-[13px]">
      <thead>
        <tr className="text-left text-[12px] text-text-3">
          <th className="px-4 py-2 font-semibold">Semana de</th>
          <th className="px-4 py-2 text-right font-semibold">Lançamentos</th>
          <th className="px-4 py-2 text-right font-semibold">Contas</th>
        </tr>
      </thead>
      <tbody>
        {latestFirst.map((week, index) => (
          <tr key={week.weekStart} className="border-t border-border">
            <td className="px-4 py-2 text-text-2">
              {formatDateShort(week.weekStart)}
              {index === 0 && <span className="text-text-3"> · esta semana</span>}
            </td>
            <td className="px-4 py-2 text-right font-semibold tabular-nums">{week.entries}</td>
            <td className="px-4 py-2 text-right font-semibold tabular-nums">{week.activeAccounts}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function CohortList({ cohorts }: { cohorts: Cohort[] }) {
  return (
    <ul>
      {[...cohorts].reverse().map((cohort) => {
        const percent = cohort.approved
          ? Math.round((cohort.activeNextMonth / cohort.approved) * 100)
          : 0
        return (
          <li key={cohort.month} className="border-t border-border px-4 py-3 first:border-t-0">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[13.5px] font-semibold">
                Aprovadas em {monthLabel(cohort.month)}
              </span>
              {cohort.approved > 0 && (
                <span className="text-[13.5px] font-bold">{percent}%</span>
              )}
            </div>
            <div className="mt-0.5 text-[12.5px] text-text-2">
              {cohort.approved === 0
                ? 'Nenhuma conta aprovada.'
                : `${cohort.activeNextMonth} de ${cohort.approved} ${
                    cohort.activeNextMonth === 1 ? 'lançou' : 'lançaram'
                  } em ${monthLabel(cohort.month, 1)}${
                    cohort.nextMonthInProgress ? ' (até agora)' : ''
                  }`}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function LoadingRows() {
  return (
    <div className="flex flex-col gap-2 p-4">
      <Skeleton height={20} />
      <Skeleton height={20} />
      <Skeleton height={20} />
    </div>
  )
}
