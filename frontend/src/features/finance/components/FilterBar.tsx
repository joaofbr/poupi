import { Fragment, useId, useState } from 'react'
import type { ReactElement } from 'react'
import { Icon } from '@/components/ui/Icon'
import { Select } from '@/components/ui/Select'
import type { Card } from '@/features/cards/types'
import type { Category, Member } from '../types'
import { DEFAULT_FILTERS, NO_CARD, activeFilterCount } from '../transactionFilters'
import type { TransactionFilters } from '../transactionFilters'
import type { TransactionOrder } from '../transactionEntries'

interface FilterBarProps {
  filters: TransactionFilters
  onChange: (filters: TransactionFilters) => void
  order: TransactionOrder
  onOrderChange: (order: TransactionOrder) => void
  categories: Category[]
  members: Member[]
  cards: Card[]
  showMembers: boolean
}

const fieldClass = 'sm:w-auto'

export function FilterBar({
  filters,
  onChange,
  order,
  onOrderChange,
  categories,
  members,
  cards,
  showMembers,
}: FilterBarProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const active = activeFilterCount(filters)

  const controls: { key: string; render: (span: string) => ReactElement }[] = [
    {
      key: 'type',
      render: (span) => (
        <Select
          compact
          aria-label="Tipo"
          value={filters.type}
          highlighted={filters.type !== 'all'}
          onChange={(e) =>
            onChange({ ...filters, type: e.target.value as TransactionFilters['type'] })
          }
          className={`${fieldClass} ${span}`}
        >
          <option value="all">Tipo: todos</option>
          <option value="income">Receitas</option>
          <option value="expense">Despesas</option>
        </Select>
      ),
    },
    {
      key: 'category',
      render: (span) => (
        <Select
          compact
          aria-label="Categoria"
          value={filters.categoryId}
          highlighted={filters.categoryId !== 'all'}
          onChange={(e) => onChange({ ...filters, categoryId: e.target.value })}
          className={`${fieldClass} ${span}`}
        >
          <option value="all">Categoria: todas</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
      ),
    },
  ]

  if (showMembers) {
    controls.push({
      key: 'member',
      render: (span) => (
        <Select
          compact
          aria-label="Integrante"
          value={filters.memberId}
          highlighted={filters.memberId !== 'all'}
          onChange={(e) => onChange({ ...filters, memberId: e.target.value })}
          className={`${fieldClass} ${span}`}
        >
          <option value="all">Integrante: todos</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </Select>
      ),
    })
  }

  if (cards.length > 0) {
    controls.push({
      key: 'payment',
      render: (span) => (
        <Select
          compact
          aria-label="Cartão"
          value={filters.payment}
          highlighted={filters.payment !== 'all'}
          onChange={(e) => onChange({ ...filters, payment: e.target.value })}
          className={`${fieldClass} ${span}`}
        >
          <option value="all">Cartão: todos</option>
          <option value={NO_CARD}>Sem cartão</option>
          {cards.map((card) => (
            <option key={card.id} value={card.id}>
              Cartão {card.name}
            </option>
          ))}
        </Select>
      ),
    })
  }

  if (active > 0) {
    controls.push({
      key: 'clear',
      render: (span) => (
        <button
          type="button"
          onClick={() => onChange(DEFAULT_FILTERS)}
          className={`flex h-[38px] items-center justify-center gap-1.5 rounded-[10px] px-3 text-[13px] font-semibold text-text-2 hover:bg-surface-2 hover:text-text sm:order-last ${span}`}
        >
          <Icon name="x" size={15} />
          Limpar
        </button>
      ),
    })
  }

  const lastSpansRow = controls.length % 2 === 1

  const orderSelect = (className: string) => (
    <Select
      compact
      aria-label="Ordem"
      value={order}
      highlighted={order !== 'date'}
      onChange={(e) => onOrderChange(e.target.value as TransactionOrder)}
      className={className}
    >
      <option value="date">Ordem: por data</option>
      <option value="registered">Últimos lançados</option>
    </Select>
  )

  return (
    <div className="mb-3.5 rounded-2xl border border-border bg-surface p-3 shadow-card">
      <div className="flex gap-2 sm:hidden">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={panelId}
          className={`flex h-[38px] flex-shrink-0 items-center gap-1.5 rounded-[10px] border px-3 text-[13.5px] font-medium transition-colors ${
            active > 0
              ? 'border-primary bg-primary-weak text-primary-strong'
              : 'border-border-strong bg-surface text-text hover:border-text-3'
          }`}
        >
          <Icon name="filter" size={15} />
          Filtros
          {active > 0 && (
            <span className="min-w-[20px] rounded-full bg-primary px-1.5 text-center text-[11.5px] font-bold leading-[20px] text-primary-fg">
              {active}
            </span>
          )}
          <Icon
            name="chevronDown"
            size={15}
            strokeWidth={2.2}
            className={`ml-1 transition-transform ${open ? 'rotate-180' : ''} ${
              active > 0 ? 'text-primary-strong' : 'text-text-3'
            }`}
          />
        </button>
        {orderSelect('min-w-0 flex-1')}
      </div>

      <div
        id={panelId}
        className={`${open ? 'mt-2 grid' : 'hidden'} grid-cols-2 gap-2 sm:mt-0 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5`}
      >
        <span className="hidden items-center gap-1.5 text-[13px] font-semibold text-text-2 sm:flex">
          <Icon name="filter" size={16} />
          Filtros
        </span>

        {controls.map((control, index) => (
          <Fragment key={control.key}>
            {control.render(lastSpansRow && index === controls.length - 1 ? 'col-span-2' : '')}
          </Fragment>
        ))}

        {orderSelect('hidden sm:block sm:w-auto')}
      </div>
    </div>
  )
}
