<i18n src="./i18n.json"></i18n>

<script setup lang="ts">
import CreateGameModal from './components/CreateGameModal.vue'
import EditGameModal from './components/EditGameModal.vue'

const { t } = useI18n()
const { refresh } = useAdminTable()
const toast = useToast()
const isGameModalOpen = ref(false)
const isEditGameModalOpen = ref(false)
const selectedGame = ref<Game | null>(null)

interface Game {
  id: string
  key: string
  slug: string | null
  title: string
  shortDescription: string
  fullDescription: string
  isActive: boolean
  likesCount: number
  viewsCount: number
  createdAt: Date | string
  updatedAt: Date | string | null
}

const filters: AdminTableFilter[] = reactive([
  {
    name: t('games.filters.title'),
    field: 'title',
    type: 'input',
    value: undefined
  },
  {
    name: t('games.filters.status'),
    field: 'isActive',
    type: 'checkbox',
    items: [
      { label: t('games.status.active'), id: 'true', count: 0 },
      { label: t('games.status.inactive'), id: 'false', count: 0 }
    ],
    value: []
  },
  {
    name: t('global.page.createdAt'),
    field: 'createdAt',
    type: 'daterange',
    value: { start: undefined, end: undefined }
  }
])

const getActionItems = (row: Row<Game>) => {
  const game = row.original
  return [
    {
      type: 'label',
      label: t('global.page.actions')
    },
    {
      type: 'separator'
    },
    {
      label: t('global.page.edit'),
      icon: 'i-lucide-pencil',
      async onSelect() {
        selectedGame.value = game
        isEditGameModalOpen.value = true
      }
    },
    {
      label: t('global.page.delete'),
      icon: 'i-lucide-trash',
      color: 'error',
      async onSelect() {
        try {
          await $fetch(`/api/admin/delete/game/${game.id}`, { method: 'DELETE' })
          toast.add({
            title: t('games.messages.deleted'),
            color: 'success'
          })
          refresh()
        } catch (error: any) {
          console.error('Failed to delete game:', error)
          toast.add({
            title: error.data?.message || error.message || t('games.messages.deleteError'),
            color: 'error'
          })
        }
      }
    }
  ]
}

const columns: AdminTableColumn<Game>[] = [
  {
    accessorKey: 'id',
    header: 'ID',
    cell: IDColumn
  },
  {
    accessorKey: 'key',
    header: t('games.columns.key')
  },
  {
    accessorKey: 'title',
    header: t('games.columns.title')
  },
  {
    accessorKey: 'isActive',
    header: t('games.columns.status')
  },
  {
    accessorKey: 'likesCount',
    header: t('games.columns.likesCount')
  },
  {
    accessorKey: 'viewsCount',
    header: t('games.columns.viewsCount')
  },
  {
    accessorKey: 'createdAt',
    header: t('global.page.createdAt'),
    cell: dateColumn
  },
  {
    id: 'actions',
    cell: ({ row }) => actionColumn(row, getActionItems)
  }
]

const fetchStatusCount = async (filter: FilterCondition[]) => {
  try {
    const statusCount = await $fetch<ColumnCount[]>('/api/admin/count/games/isActive', {
      query: {
        filter: JSON.stringify(filter)
      }
    })
    const statusFilter = filters[1] as FilterCheckbox
    statusFilter.items.forEach((item) => {
      const status = statusCount.find(status => status.column === item.id)
      item.count = status ? status.count : 0
    })
  } catch (error) {
    console.error('Failed to fetch status count:', error)
  }
}

const fetchData: FetchDataFn<Game> = async ({ page, limit, sort, filter }) => {
  fetchStatusCount(filter)
  const result = await $fetch<PageData<Game>>('/api/admin/list/games', {
    query: {
      page,
      limit,
      sort: JSON.stringify(sort.map((item) => {
        return [item.field, item.order]
      })),
      filter: JSON.stringify(filter)
    }
  })
  return {
    data: result.data,
    total: result.total
  }
}
</script>

<template>
  <NuxtLayout name="admin">
    <template #navRight>
      <UButton
        color="neutral"
        icon="i-lucide-plus"
        variant="outline"
        @click="isGameModalOpen = true"
      >
        {{ t('games.actions.createGame') }}
      </UButton>
    </template>
    <AdminTable
      ref="table"
      :columns="columns"
      :filters="filters"
      :fetch-data="fetchData"
    >
      <template #isActive-cell="{ row: { original } }">
        <UBadge
          :color="original.isActive ? 'success' : 'error'"
          :label="original.isActive ? t('games.status.active') : t('games.status.inactive')"
        />
      </template>
    </AdminTable>
    <CreateGameModal
      v-model:open="isGameModalOpen"
      :t="t"
      @created="refresh"
    />
    <EditGameModal
      v-model:open="isEditGameModalOpen"
      :t="t"
      :game="selectedGame"
      @updated="refresh"
    />
  </NuxtLayout>
</template>
