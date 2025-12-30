import { eq } from 'drizzle-orm'
import { games } from '~~/server/database/schema'
import { requireAuth } from '~~/server/utils/auth'
import { useDB } from '~~/server/utils/db'

export default eventHandler(async (event) => {
  await requireAuth(event)

  const gameId = getRouterParam(event, 'id')

  if (!gameId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Game ID is required'
    })
  }

  const db = await useDB(event)

  const [game] = await db.select().from(games).where(eq(games.id, gameId)).limit(1)

  if (!game) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Game not found'
    })
  }

  await db.delete(games).where(eq(games.id, gameId))

  return {
    success: true,
    message: 'Game deleted successfully'
  }
})
