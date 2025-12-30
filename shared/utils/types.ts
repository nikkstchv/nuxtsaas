import type { file, user } from '~~/server/database/schema'
import type { games, gamesTags, tags } from '~~/server/database/schema/games'

export type User = typeof user.$inferSelect
export type FileRecord = typeof file.$inferSelect
export type Tag = typeof tags.$inferSelect
export type Game = typeof games.$inferSelect
export type GameTag = typeof gamesTags.$inferSelect
