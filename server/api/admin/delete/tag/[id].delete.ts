import { eq } from 'drizzle-orm'
import { tags } from '~~/server/database/schema'
import { requireAuth } from '~~/server/utils/auth'
import { useDB } from '~~/server/utils/db'

export default eventHandler(async (event) => {
  await requireAuth(event)

  const tagId = getRouterParam(event, 'id')

  if (!tagId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Tag ID is required'
    })
  }

  const db = await useDB(event)

  const [tag] = await db.select().from(tags).where(eq(tags.id, tagId)).limit(1)

  if (!tag) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Tag not found'
    })
  }

  await db.delete(tags).where(eq(tags.id, tagId))

  return {
    success: true,
    message: 'Tag deleted successfully'
  }
})
