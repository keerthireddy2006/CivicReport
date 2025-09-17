import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  decimal,
  integer,
  pgEnum
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  points: integer("points").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Enums for complaint data
export const complaintStatusEnum = pgEnum('complaint_status', ['pending', 'in_progress', 'resolved']);
export const complaintPriorityEnum = pgEnum('complaint_priority', ['low', 'medium', 'high']);
export const complaintCategoryEnum = pgEnum('complaint_category', ['pothole', 'garbage', 'sewage', 'streetlight', 'other']);

// Complaints table
export const complaints = pgTable("complaints", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title").notNull(),
  description: text("description").notNull(),
  category: complaintCategoryEnum("category").notNull(),
  status: complaintStatusEnum("status").default('pending'),
  priority: complaintPriorityEnum("priority").default('medium'),
  latitude: decimal("latitude", { precision: 10, scale: 8 }),
  longitude: decimal("longitude", { precision: 11, scale: 8 }),
  address: text("address"),
  mediaFiles: jsonb("media_files").$type<string[]>().default([]),
  audioTranscript: text("audio_transcript"),
  translatedText: text("translated_text"),
  supportCount: integer("support_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Complaint supporters (for duplicate detection)
export const complaintSupporters = pgTable("complaint_supporters", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  complaintId: varchar("complaint_id").notNull().references(() => complaints.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Notifications table
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  complaintId: varchar("complaint_id").references(() => complaints.id),
  title: varchar("title").notNull(),
  message: text("message").notNull(),
  isRead: integer("is_read").default(0), // Using integer as boolean (0 = false, 1 = true)
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  complaints: many(complaints),
  supportedComplaints: many(complaintSupporters),
  notifications: many(notifications),
}));

export const complaintsRelations = relations(complaints, ({ one, many }) => ({
  user: one(users, {
    fields: [complaints.userId],
    references: [users.id],
  }),
  supporters: many(complaintSupporters),
  notifications: many(notifications),
}));

export const complaintSupportersRelations = relations(complaintSupporters, ({ one }) => ({
  complaint: one(complaints, {
    fields: [complaintSupporters.complaintId],
    references: [complaints.id],
  }),
  user: one(users, {
    fields: [complaintSupporters.userId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  complaint: one(complaints, {
    fields: [notifications.complaintId],
    references: [complaints.id],
  }),
}));

// Insert schemas
export const insertComplaintSchema = createInsertSchema(complaints).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  supportCount: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

export const insertComplaintSupporterSchema = createInsertSchema(complaintSupporters).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertComplaint = z.infer<typeof insertComplaintSchema>;
export type Complaint = typeof complaints.$inferSelect;
export type ComplaintWithUser = Complaint & { user: User };
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertComplaintSupporter = z.infer<typeof insertComplaintSupporterSchema>;
export type ComplaintSupporter = typeof complaintSupporters.$inferSelect;
