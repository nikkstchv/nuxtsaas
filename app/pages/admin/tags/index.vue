<i18n src="./i18n.json"></i18n>

<script setup lang="ts">
import CreateTagModal from './components/CreateTagModal.vue'
import EditTagModal from './components/EditTagModal.vue'

const { t } = useI18n()
const { refresh } = useAdminTable()
const toast = useToast()
const isTagModalOpen = ref(false)
const isEditTagModalOpen = ref(false)
const selectedTag = ref<Tag | null>(null)

interface Tag {
  id: string
  key: string
  slug: string | null
  title: string
  description: string
  isActive: boolean
  createdAt: Date | string
  updatedAt: Date | string | null
}

const filters: AdminTableFilter[] = reactive([
  {
    name: t('tags.filters.title'),
    field: 'title',
    type: 'input',
    value: undefined
  },
  {
    name: t('tags.filters.status'),
    field: 'isActive',
    type: 'checkbox',
    items: [
      { label: t('tags.status.active'), id: 'true', count: 0 },
      { label: t('tags.status.inactive'), id: 'false', count: 0 }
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

const getActionItems = (row: Row<Tag>) => {
  const tag = row.original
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
        selectedTag.value = tag
        isEditTagModalOpen.value = true
      }
    },
    {
      label: t('global.page.delete'),
      icon: 'i-lucide-trash',
      color: 'error',
      async onSelect() {
        try {
          await $fetch(`/api/admin/delete/tag/${tag.id}`, { method: 'DELETE' })
          toast.add({
            title: t('tags.messages.deleted'),
            color: 'success'
          })
          refresh()
        } catch (error: any) {
          console.error('Failed to delete tag:', error)
          toast.add({
            title: error.data?.message || error.message || t('tags.messages.deleteError'),
            color: 'error'
          })
        }
      }
    }
  ]
}

const columns: AdminTableColumn<Tag>[] = [
  {
    accessorKey: 'id',
    header: 'ID',
    cell: IDColumn
  },
  {
    accessorKey: 'key',
    header: t('tags.columns.key')
  },
  {
    accessorKey: 'title',
    header: t('tags.columns.title')
  },
  {
    accessorKey: 'description',
    header: t('tags.columns.description'),
    cell: cell => showMoreColumn(cell, 50)
  },
  {
    accessorKey: 'isActive',
    header: t('tags.columns.status')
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
    const statusCount = await $fetch<ColumnCount[]>('/api/admin/count/tags/isActive', {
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

const fetchData: FetchDataFn<Tag> = async ({ page, limit, sort, filter }) => {
  fetchStatusCount(filter)
  const result = await $fetch<PageData<Tag>>('/api/admin/list/tags', {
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
        @click="isTagModalOpen = true"
      >
        {{ t('tags.actions.createTag') }}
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
          :label="original.isActive ? t('tags.status.active') : t('tags.status.inactive')"
        />
      </template>
    </AdminTable>
    <CreateTagModal
      v-model:open="isTagModalOpen"
      :t="t"
      @created="refresh"
    />
    <EditTagModal
      v-model:open="isEditTagModalOpen"
      :t="t"
      :tag="selectedTag"
      @updated="refresh"
    />
  </NuxtLayout>
</template>
