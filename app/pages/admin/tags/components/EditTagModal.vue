<script setup lang="ts">
interface Tag {
  id: string
  key: string
  slug: string | null
  title: string
  description: string
  isActive: boolean
}

const { t, tag } = defineProps<{
  t: TranFunction
  tag: Tag | null
}>()

const emit = defineEmits<{
  updated: []
  cancel: []
}>()

const open = defineModel('open', { default: false })
const toast = useToast()

const schema = z.object({
  key: z.string().min(1, t('tags.validation.keyRequired')),
  slug: z.string().optional().nullable(),
  title: z.string().min(1, t('tags.validation.titleRequired')),
  description: z.string().min(1, t('tags.validation.descriptionRequired')),
  isActive: z.boolean().default(false)
})
type Schema = zodOutput<typeof schema>

const state = reactive({
  key: '',
  slug: '',
  title: '',
  description: '',
  isActive: false
})

watch([open, () => tag], ([isOpen, currentTag]) => {
  if (isOpen && currentTag) {
    state.key = currentTag.key
    state.slug = currentTag.slug || ''
    state.title = currentTag.title
    state.description = currentTag.description
    state.isActive = currentTag.isActive
  }
}, { immediate: true })

async function onSubmit({ data }: FormSubmitEvent<Schema>) {
  if (!tag)
    return

  try {
    const res = await $fetch('/api/admin/update/tag', {
      method: 'PUT',
      body: {
        id: tag.id,
        key: data.key,
        slug: data.slug || null,
        title: data.title,
        description: data.description,
        isActive: data.isActive
      }
    })
    if (res.success) {
      open.value = false
      emit('updated')
      toast.add({
        title: t('tags.messages.updated'),
        color: 'success'
      })
    }
  } catch (error: any) {
    toast.add({
      title: error.data?.message || error.message || t('tags.messages.updateError'),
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
    :title="t('tags.modals.editTag')"
  >
    <template #body>
      <UForm
        :schema="schema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField
          :label="t('tags.form.key')"
          name="key"
        >
          <UInput
            v-model="state.key"
            class="w-full"
            placeholder="unique-tag-key"
          />
        </UFormField>

        <UFormField
          :label="t('tags.form.slug')"
          name="slug"
        >
          <UInput
            v-model="state.slug"
            class="w-full"
            placeholder="tag-slug"
          />
        </UFormField>

        <UFormField
          :label="t('tags.form.title')"
          name="title"
        >
          <UInput
            v-model="state.title"
            class="w-full"
          />
        </UFormField>

        <UFormField
          :label="t('tags.form.description')"
          name="description"
        >
          <UTextarea
            v-model="state.description"
            class="w-full"
            :rows="4"
          />
        </UFormField>

        <UFormField
          :label="t('tags.form.isActive')"
          name="isActive"
        >
          <UToggle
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
