import { z } from 'zod'
import { tags } from '~~/server/database/schema'
import { requireAuth } from '~~/server/utils/auth'
import { useDB } from '~~/server/utils/db'

const createTagSchema = z.object({
  key: z.string().min(1, 'Key is required'),
  slug: z.string().optional().nullable(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  isActive: z.boolean().default(false)
})

export default eventHandler(async (event) => {
  await requireAuth(event)

  const body = await readBody(event)
  const validatedData = createTagSchema.parse(body)

  const db = await useDB(event)

  try {
    const [newTag] = await db.insert(tags).values({
      key: validatedData.key,
      slug: validatedData.slug || null,
      title: validatedData.title,
      description: validatedData.description,
      isActive: validatedData.isActive
    }).returning()

    return {
      success: true,
      data: newTag
    }
  } catch (error: any) {
    if (error.code === '23505' || error.constraint?.includes('unique')) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Bad Request',
        message: 'Tag with this key already exists'
      })
    }
    throw error
  }
})
