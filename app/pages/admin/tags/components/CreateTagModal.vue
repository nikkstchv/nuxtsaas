<script setup lang="ts">
const { t } = defineProps<{
  t: TranFunction
}>()

const emit = defineEmits<{
  created: []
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

async function onSubmit({ data }: FormSubmitEvent<Schema>) {
  try {
    const res = await $fetch('/api/admin/create/tag', {
      method: 'POST',
      body: {
        key: data.key,
        slug: data.slug || null,
        title: data.title,
        description: data.description,
        isActive: data.isActive
      }
    })
    if (res.success) {
      open.value = false
      state.key = ''
      state.slug = ''
      state.title = ''
      state.description = ''
      state.isActive = false
      emit('created')
      toast.add({
        title: t('tags.messages.created'),
        color: 'success'
      })
    }
  } catch (error: any) {
    toast.add({
      title: error.data?.message || error.message || t('tags.messages.createError'),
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
    :title="t('tags.modals.createTag')"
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
            {{ t('global.page.create') }}
          </UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
