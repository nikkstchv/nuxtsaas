<script setup lang="ts">
import type { Game, GameTag, Tag } from '~~/shared/utils/types'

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
const submitting = ref(false)

interface SelectOption {
  label: string
  value: string
}

const tagOptions = computed<SelectOption[]>(() => {
  return tags.value.map(tag => ({
    label: tag.title || tag.key || '',
    value: tag.id
  }))
})

const schema = z.object({
  key: z.string().min(1, t('games.validation.keyRequired')),
  slug: z.string().optional().nullable(),
  title: z.string().min(1, t('games.validation.titleRequired')),
  shortDescription: z.string().min(1, t('games.validation.shortDescriptionRequired')),
  fullDescription: z.string().min(1, t('games.validation.fullDescriptionRequired')),
  isActive: z.boolean().default(false),
  tagIds: z.array(z.union([
    z.string(),
    z.object({ value: z.string(), label: z.string() })
  ])).optional().default([])
})
type Schema = zodOutput<typeof schema>

const state = reactive({
  key: '',
  slug: '',
  title: '',
  shortDescription: '',
  fullDescription: '',
  isActive: false,
  tagIds: [] as (string | SelectOption)[]
})

watch([open, () => game], async ([isOpen, currentGame]) => {
  if (isOpen && currentGame) {
    await loadTags()
    state.key = currentGame.key
    state.slug = currentGame.slug || ''
    state.title = currentGame.title
    state.shortDescription = currentGame.shortDescription
    state.fullDescription = currentGame.fullDescription
    state.isActive = currentGame.isActive
    await loadGameTags(currentGame.id)
  } else if (!isOpen) {
    // Reset form when modal closes
    state.key = ''
    state.slug = ''
    state.title = ''
    state.shortDescription = ''
    state.fullDescription = ''
    state.isActive = false
    state.tagIds = []
  }
})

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
  } catch (error: unknown) {
    console.error('Failed to load tags:', error)
    const errorMessage = error instanceof Error ? error.message : t('games.messages.loadTagsError')
    toast.add({
      title: errorMessage,
      color: 'error'
    })
  } finally {
    loadingTags.value = false
  }
}

async function loadGameTags(gameId: string) {
  try {
    const result = await $fetch<PageData<GameTag>>('/api/admin/list/gamesTags', {
      query: {
        page: 1,
        limit: 1000,
        filter: JSON.stringify([{ col: 'gameId', op: 'eq', v: gameId }])
      }
    })
    // Convert tag IDs to SelectOption objects for USelectMenu
    const loadedTagIds = result.data?.map(item => item.tagId) || []
    state.tagIds = loadedTagIds.map((tagId) => {
      const option = tagOptions.value.find(opt => opt.value === tagId)
      return option || { value: tagId, label: tagId }
    }) as any
  } catch (error: unknown) {
    console.error('Failed to load game tags:', error)
    const errorMessage = error instanceof Error ? error.message : t('games.messages.loadTagsError')
    toast.add({
      title: errorMessage,
      color: 'error'
    })
    state.tagIds = []
  }
}

async function onSubmit(event: FormSubmitEvent<Schema>) {
  if (!game) {
    toast.add({
      title: t('games.messages.updateError'),
      color: 'error'
    })
    return
  }

  if (submitting.value) {
    return
  }

  const { data } = event

  // Transform tagIds from objects to strings if needed
  const tagIds = Array.isArray(data.tagIds)
    ? data.tagIds.map((item: string | { value: string }) =>
        typeof item === 'string' ? item : item.value
      )
    : []

  submitting.value = true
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
        tagIds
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
  } catch (error: unknown) {
    const errorMessage = (error as { data?: { message?: string }, message?: string })?.data?.message
      || (error as Error)?.message
      || t('games.messages.updateError')
    toast.add({
      title: errorMessage,
      color: 'error'
    })
  } finally {
    submitting.value = false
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
            :items="tagOptions as any"
            :loading="loadingTags"
            multiple
            searchable
            :placeholder="t('games.form.tagsPlaceholder')"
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
            :loading="submitting"
            :disabled="submitting"
          >
            {{ t('global.page.save') }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
