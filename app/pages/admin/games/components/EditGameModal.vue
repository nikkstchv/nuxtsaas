<script setup lang="ts">
interface Tag {
  id: string
  title: string
  key: string
}

interface Game {
  id: string
  key: string
  slug: string | null
  title: string
  shortDescription: string
  fullDescription: string
  isActive: boolean
}

const { t, game } = defineProps<{
  t: TranFunction
  game: Game | null
}>()

const emit = defineEmits<{
  updated: []
  cancel: []
}>()

const open = defineModel('open', { default: false })
const toast = useToast()

const tags = ref<Tag[]>([])
const loadingTags = ref(false)

const schema = z.object({
  key: z.string().min(1, t('games.validation.keyRequired')),
  slug: z.string().optional().nullable(),
  title: z.string().min(1, t('games.validation.titleRequired')),
  shortDescription: z.string().min(1, t('games.validation.shortDescriptionRequired')),
  fullDescription: z.string().min(1, t('games.validation.fullDescriptionRequired')),
  isActive: z.boolean().default(false),
  tagIds: z.array(z.string()).optional().default([])
})
type Schema = zodOutput<typeof schema>

const state = reactive({
  key: '',
  slug: '',
  title: '',
  shortDescription: '',
  fullDescription: '',
  isActive: false,
  tagIds: [] as string[]
})

watch([open, () => game], async ([isOpen, currentGame]) => {
  if (isOpen) {
    await loadTags()
    if (currentGame) {
      state.key = currentGame.key
      state.slug = currentGame.slug || ''
      state.title = currentGame.title
      state.shortDescription = currentGame.shortDescription
      state.fullDescription = currentGame.fullDescription
      state.isActive = currentGame.isActive
      await loadGameTags(currentGame.id)
    }
  }
}, { immediate: true })

async function loadTags() {
  loadingTags.value = true
  try {
    const result = await $fetch<PageData<Tag>>('/api/admin/list/tags', {
      query: {
        page: 1,
        limit: 1000
      }
    })
    tags.value = result.data || []
  } catch (error) {
    console.error('Failed to load tags:', error)
    toast.add({
      title: t('games.messages.loadTagsError'),
      color: 'error'
    })
  } finally {
    loadingTags.value = false
  }
}

async function loadGameTags(gameId: string) {
  try {
    const result = await $fetch<PageData<{ tagId: string }>>('/api/admin/list/gamesTags', {
      query: {
        page: 1,
        limit: 1000,
        filter: JSON.stringify([{ col: 'gameId', op: 'eq', v: gameId }])
      }
    })
    // Map the result - API returns camelCase field names
    state.tagIds = result.data?.map(item => (item as any).tagId || (item as any).tag_id) || []
  } catch (error) {
    console.error('Failed to load game tags:', error)
    state.tagIds = []
  }
}

async function onSubmit({ data }: FormSubmitEvent<Schema>) {
  if (!game)
    return

  try {
    const res = await $fetch('/api/admin/update/game', {
      method: 'PUT',
      body: {
        id: game.id,
        key: data.key,
        slug: data.slug || null,
        title: data.title,
        shortDescription: data.shortDescription,
        fullDescription: data.fullDescription,
        isActive: data.isActive,
        tagIds: data.tagIds || []
      }
    })
    if (res.success) {
      open.value = false
      emit('updated')
      toast.add({
        title: t('games.messages.updated'),
        color: 'success'
      })
    }
  } catch (error: any) {
    toast.add({
      title: error.data?.message || error.message || t('games.messages.updateError'),
      color: 'error'
    })
  }
}

const onCancel = () => {
  open.value = false
  emit('cancel')
}
</script>

<template>
  <UModal
    v-model:open="open"
    :close="true"
    :title="t('games.modals.editGame')"
  >
    <template #body>
      <UForm
        :schema="schema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField
          :label="t('games.form.key')"
          name="key"
        >
          <UInput
            v-model="state.key"
            class="w-full"
            placeholder="unique-game-key"
          />
        </UFormField>

        <UFormField
          :label="t('games.form.slug')"
          name="slug"
        >
          <UInput
            v-model="state.slug"
            class="w-full"
            placeholder="game-slug"
          />
        </UFormField>

        <UFormField
          :label="t('games.form.title')"
          name="title"
        >
          <UInput
            v-model="state.title"
            class="w-full"
          />
        </UFormField>

        <UFormField
          :label="t('games.form.shortDescription')"
          name="shortDescription"
        >
          <UTextarea
            v-model="state.shortDescription"
            class="w-full"
            :rows="3"
          />
        </UFormField>

        <UFormField
          :label="t('games.form.fullDescription')"
          name="fullDescription"
        >
          <UTextarea
            v-model="state.fullDescription"
            class="w-full"
            :rows="6"
          />
        </UFormField>

        <UFormField
          :label="t('games.form.tags')"
          name="tagIds"
        >
          <USelectMenu
            v-model="state.tagIds"
            :options="tags"
            :loading="loadingTags"
            multiple
            searchable
            :placeholder="t('games.form.tagsPlaceholder')"
            value-attribute="id"
            option-attribute="title"
            class="w-full"
          />
        </UFormField>

        <UFormField
          :label="t('games.form.isActive')"
          name="isActive"
        >
          <USwitch
            v-model="state.isActive"
          />
        </UFormField>

        <div class="flex justify-end w-full gap-4">
          <UButton
            color="neutral"
            variant="soft"
            @click="onCancel"
          >
            {{ t('global.page.cancel') }}
          </UButton>
          <UButton
            type="submit"
            color="primary"
          >
            {{ t('global.page.save') }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
