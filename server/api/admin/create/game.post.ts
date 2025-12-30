import { z } from 'zod'
import { games, gamesTags } from '~~/server/database/schema'
import { requireAuth } from '~~/server/utils/auth'
import { useDB } from '~~/server/utils/db'

const createGameSchema = z.object({
  key: z.string().min(1, 'Key is required'),
  slug: z.string().optional().nullable(),
  title: z.string().min(1, 'Title is required'),
  shortDescription: z.string().min(1, 'Short description is required'),
  fullDescription: z.string().min(1, 'Full description is required'),
  isActive: z.boolean().default(false),
  tagIds: z.array(z.string().uuid()).optional().default([])
})

export default eventHandler(async (event) => {
  const user = await requireAuth(event)

  const body = await readBody(event)
  const validatedData = createGameSchema.parse(body)

  const db = await useDB(event)

  try {
    // Create the game
    const [newGame] = await db.insert(games).values({
      key: validatedData.key,
      slug: validatedData.slug || null,
      title: validatedData.title,
      shortDescription: validatedData.shortDescription,
      fullDescription: validatedData.fullDescription,
      isActive: validatedData.isActive,
      publishedBy: user.id
    }).returning()

    // Create game-tag relationships if tagIds provided
    if (validatedData.tagIds && validatedData.tagIds.length > 0) {
      await db.insert(gamesTags).values(
        validatedData.tagIds.map(tagId => ({
          gameId: newGame.id,
          tagId
        }))
      )
    }

    return {
      success: true,
      data: newGame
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
