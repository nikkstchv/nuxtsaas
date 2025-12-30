import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { games, gamesTags } from '~~/server/database/schema'
import { requireAuth } from '~~/server/utils/auth'
import { useDB } from '~~/server/utils/db'

const updateGameSchema = z.object({
  id: z.string().uuid(),
  key: z.string().min(1, 'Key is required'),
  slug: z.string().optional().nullable(),
  title: z.string().min(1, 'Title is required'),
  shortDescription: z.string().min(1, 'Short description is required'),
  fullDescription: z.string().min(1, 'Full description is required'),
  isActive: z.boolean().default(false),
  tagIds: z.array(z.string().uuid()).optional().default([])
})

export default eventHandler(async (event) => {
  await requireAuth(event)

  const body = await readBody(event)
  const validatedData = updateGameSchema.parse(body)

  const db = await useDB(event)

  try {
    const [updatedGame] = await db.update(games)
      .set({
        key: validatedData.key,
        slug: validatedData.slug || null,
        title: validatedData.title,
        shortDescription: validatedData.shortDescription,
        fullDescription: validatedData.fullDescription,
        isActive: validatedData.isActive
      })
      .where(eq(games.id, validatedData.id))
      .returning()

    if (!updatedGame) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Game not found'
      })
    }

    await db.delete(gamesTags).where(eq(gamesTags.gameId, validatedData.id))

    if (validatedData.tagIds && validatedData.tagIds.length > 0) {
      await db.insert(gamesTags).values(
        validatedData.tagIds.map(tagId => ({
          gameId: updatedGame.id,
          tagId
        }))
      )
    }

    return {
      success: true,
      data: updatedGame
    }
  } catch (error: any) {
    if (error.code === '23505' || error.constraint?.includes('unique')) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Bad Request',
        message: 'Game with this key already exists'
      })
    }
    throw error
  }
})
