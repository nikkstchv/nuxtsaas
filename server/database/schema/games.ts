import { relations } from 'drizzle-orm'
import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid
} from 'drizzle-orm/pg-core'
import { v7 as uuidv7 } from 'uuid'
import { user } from './auth'

// Enums
export const gameImageTypeEnum = pgEnum('game_image_type', ['cover', 'screenshot'])
export const gameReactionEnum = pgEnum('game_reaction', ['like', 'dislike'])
export const gameSessionTypeEnum = pgEnum('game_session_type', ['demo', 'full'])

// Games table
export const games = pgTable('games', {
  id: uuid('id').primaryKey().$default(() => uuidv7()),
  key: text('key').notNull().unique(),
  slug: text('slug'),
  title: text('title').notNull(),
  shortDescription: text('short_description').notNull(),
  fullDescription: text('full_description').notNull(),
  seoCanonicalUrl: text('seo_canonical_url'),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  seoKeywords: text('seo_keywords'),
  ogTitle: text('og_title'),
  ogDescription: text('og_description'),
  ogImageUrl: text('og_image_url'),
  isActive: boolean('is_active').default(false).notNull(),
  publishedAt: timestamp('published_at'),
  publishedBy: uuid('published_by').references(() => user.id, { onDelete: 'set null' }),
  likesCount: integer('likes_count').default(0).notNull(),
  viewsCount: integer('views_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull()
})

// Tags table
export const tags = pgTable('tags', {
  id: uuid('id').primaryKey().$default(() => uuidv7()),
  key: text('key').notNull().unique(),
  slug: text('slug'),
  title: text('title').notNull(),
  description: text('description').notNull(),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  seoKeywords: text('seo_keywords'),
  isActive: boolean('is_active').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull()
})

// Games tags junction table
export const gamesTags = pgTable('games_tags', {
  id: uuid('id').primaryKey().$default(() => uuidv7()),
  gameId: uuid('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  tagId: uuid('tag_id')
    .notNull()
    .references(() => tags.id, { onDelete: 'cascade' })
}, table => ({
  gameTagUnique: uniqueIndex('games_tags_game_id_tag_id_unique').on(table.gameId, table.tagId)
}))

// Games images table
export const gamesImages = pgTable('games_images', {
  id: uuid('id').primaryKey().$default(() => uuidv7()),
  gameId: uuid('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  type: gameImageTypeEnum('type').notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  urlLarge: text('url_large').notNull(),
  urlMedium: text('url_medium').notNull(),
  urlSmall: text('url_small').notNull(),
  altText: text('alt_text'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull()
})

// Games views table
export const gamesViews = pgTable('games_views', {
  id: uuid('id').primaryKey().$default(() => uuidv7()),
  gameId: uuid('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  actorId: uuid('actor_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull()
})

// Games reactions table
export const gamesReactions = pgTable('games_reactions', {
  id: uuid('id').primaryKey().$default(() => uuidv7()),
  gameId: uuid('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  actorId: uuid('actor_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  reaction: gameReactionEnum('reaction').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull()
}, table => ({
  gameActorUnique: uniqueIndex('games_reactions_game_id_actor_id_unique').on(table.gameId, table.actorId)
}))

// Games sessions table
export const gamesSessions = pgTable('games_sessions', {
  id: uuid('id').primaryKey().$default(() => uuidv7()),
  gameId: uuid('game_id')
    .notNull()
    .references(() => games.id, { onDelete: 'cascade' }),
  actorId: uuid('actor_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  sessionType: gameSessionTypeEnum('session_type').notNull(),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  endedAt: timestamp('ended_at'),
  durationSeconds: integer('duration_seconds').default(0).notNull()
})

// Relations
export const gamesRelations = relations(games, ({ one, many }) => ({
  publishedByUser: one(user, {
    fields: [games.publishedBy],
    references: [user.id]
  }),
  tags: many(gamesTags),
  images: many(gamesImages),
  views: many(gamesViews),
  reactions: many(gamesReactions),
  sessions: many(gamesSessions)
}))

export const tagsRelations = relations(tags, ({ many }) => ({
  games: many(gamesTags)
}))

export const gamesTagsRelations = relations(gamesTags, ({ one }) => ({
  game: one(games, {
    fields: [gamesTags.gameId],
    references: [games.id]
  }),
  tag: one(tags, {
    fields: [gamesTags.tagId],
    references: [tags.id]
  })
}))

export const gamesImagesRelations = relations(gamesImages, ({ one }) => ({
  game: one(games, {
    fields: [gamesImages.gameId],
    references: [games.id]
  })
}))

export const gamesViewsRelations = relations(gamesViews, ({ one }) => ({
  game: one(games, {
    fields: [gamesViews.gameId],
    references: [games.id]
  }),
  actor: one(user, {
    fields: [gamesViews.actorId],
    references: [user.id]
  })
}))

export const gamesReactionsRelations = relations(gamesReactions, ({ one }) => ({
  game: one(games, {
    fields: [gamesReactions.gameId],
    references: [games.id]
  }),
  actor: one(user, {
    fields: [gamesReactions.actorId],
    references: [user.id]
  })
}))

export const gamesSessionsRelations = relations(gamesSessions, ({ one }) => ({
  game: one(games, {
    fields: [gamesSessions.gameId],
    references: [games.id]
  }),
  actor: one(user, {
    fields: [gamesSessions.actorId],
    references: [user.id]
  })
}))
