import {
  users,
  complaints,
  complaintSupporters,
  notifications,
  type User,
  type UpsertUser,
  type InsertComplaint,
  type Complaint,
  type ComplaintWithUser,
  type InsertNotification,
  type Notification,
  type InsertComplaintSupporter,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, sql, desc, asc } from "drizzle-orm";

// Type validators for enum values
const validStatuses = ['pending', 'in_progress', 'resolved'] as const;
const validPriorities = ['low', 'medium', 'high'] as const;
const validCategories = ['pothole', 'garbage', 'sewage', 'streetlight', 'other'] as const;

type ComplaintStatus = typeof validStatuses[number];
type ComplaintPriority = typeof validPriorities[number];
type ComplaintCategory = typeof validCategories[number];

function isValidStatus(status: string): status is ComplaintStatus {
  return validStatuses.includes(status as ComplaintStatus);
}

function isValidPriority(priority: string): priority is ComplaintPriority {
  return validPriorities.includes(priority as ComplaintPriority);
}

function isValidCategory(category: string): category is ComplaintCategory {
  return validCategories.includes(category as ComplaintCategory);
}

// Interface for storage operations
export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserPoints(userId: string, points: number): Promise<void>;
  getUserStats(userId: string): Promise<any>;
  getLeaderboard(): Promise<User[]>;
  
  // Complaint operations
  createComplaint(complaint: InsertComplaint): Promise<Complaint>;
  getComplaints(filters?: { status?: string; category?: string; priority?: string; userId?: string }): Promise<ComplaintWithUser[]>;
  getComplaintById(id: string): Promise<ComplaintWithUser | undefined>;
  updateComplaintStatus(id: string, status: string, priority?: string): Promise<Complaint | undefined>;
  checkForDuplicateComplaints(latitude: number, longitude: number, category: string): Promise<Complaint | undefined>;
  
  // Complaint supporter operations
  addComplaintSupporter(supporter: InsertComplaintSupporter): Promise<void>;
  
  // Notification operations
  createNotification(notification: InsertNotification): Promise<void>;
  getUserNotifications(userId: string): Promise<Notification[]>;
  markNotificationAsRead(notificationId: string): Promise<void>;
  
  // Admin operations
  getAdminStats(): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // User operations continued
  async updateUserPoints(userId: string, points: number): Promise<void> {
    await db
      .update(users)
      .set({ 
        points: sql`${users.points} + ${points}`,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId));
  }

  async getUserStats(userId: string): Promise<any> {
    const totalReports = await db
      .select({ count: sql<number>`count(*)` })
      .from(complaints)
      .where(eq(complaints.userId, userId));
    
    const resolvedReports = await db
      .select({ count: sql<number>`count(*)` })
      .from(complaints)
      .where(and(eq(complaints.userId, userId), eq(complaints.status, 'resolved')));

    return {
      totalReports: totalReports[0]?.count || 0,
      resolvedReports: resolvedReports[0]?.count || 0,
    };
  }

  async getLeaderboard(): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .orderBy(desc(users.points))
      .limit(10);
  }

  // Complaint operations
  async createComplaint(complaint: InsertComplaint): Promise<Complaint> {
    const [newComplaint] = await db
      .insert(complaints)
      .values(complaint)
      .returning();
    return newComplaint;
  }

  async getComplaints(filters?: { status?: string; category?: string; priority?: string; userId?: string }): Promise<ComplaintWithUser[]> {
    // Collect filter conditions with type validation
    const conditions = [];
    if (filters?.status && isValidStatus(filters.status)) {
      conditions.push(eq(complaints.status, filters.status));
    }
    if (filters?.category && isValidCategory(filters.category)) {
      conditions.push(eq(complaints.category, filters.category));
    }
    if (filters?.priority && isValidPriority(filters.priority)) {
      conditions.push(eq(complaints.priority, filters.priority));
    }
    if (filters?.userId) {
      conditions.push(eq(complaints.userId, filters.userId));
    }

    let query = db
      .select({
        id: complaints.id,
        userId: complaints.userId,
        title: complaints.title,
        description: complaints.description,
        category: complaints.category,
        status: complaints.status,
        priority: complaints.priority,
        latitude: complaints.latitude,
        longitude: complaints.longitude,
        address: complaints.address,
        mediaFiles: complaints.mediaFiles,
        audioTranscript: complaints.audioTranscript,
        translatedText: complaints.translatedText,
        supportCount: complaints.supportCount,
        createdAt: complaints.createdAt,
        updatedAt: complaints.updatedAt,
        user: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
          points: users.points,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        }
      })
      .from(complaints)
      .innerJoin(users, eq(complaints.userId, users.id))
      .orderBy(desc(complaints.createdAt));

    // Apply all filter conditions at once if any exist
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    return await query;
  }

  async getComplaintById(id: string): Promise<ComplaintWithUser | undefined> {
    const [complaint] = await db
      .select({
        id: complaints.id,
        userId: complaints.userId,
        title: complaints.title,
        description: complaints.description,
        category: complaints.category,
        status: complaints.status,
        priority: complaints.priority,
        latitude: complaints.latitude,
        longitude: complaints.longitude,
        address: complaints.address,
        mediaFiles: complaints.mediaFiles,
        audioTranscript: complaints.audioTranscript,
        translatedText: complaints.translatedText,
        supportCount: complaints.supportCount,
        createdAt: complaints.createdAt,
        updatedAt: complaints.updatedAt,
        user: {
          id: users.id,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
          points: users.points,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        }
      })
      .from(complaints)
      .innerJoin(users, eq(complaints.userId, users.id))
      .where(eq(complaints.id, id));
    
    return complaint;
  }

  async updateComplaintStatus(id: string, status: string, priority?: string): Promise<Complaint | undefined> {
    // Validate status
    if (!isValidStatus(status)) {
      throw new Error(`Invalid status: ${status}. Valid values are: ${validStatuses.join(', ')}`);
    }
    
    // Validate priority if provided
    if (priority && !isValidPriority(priority)) {
      throw new Error(`Invalid priority: ${priority}. Valid values are: ${validPriorities.join(', ')}`);
    }
    
    const updateData = { 
      status,
      updatedAt: new Date(),
      ...(priority && { priority })
    };

    const [complaint] = await db
      .update(complaints)
      .set(updateData)
      .where(eq(complaints.id, id))
      .returning();
    
    return complaint;
  }

  async checkForDuplicateComplaints(latitude: number, longitude: number, category: string): Promise<Complaint | undefined> {
    // Validate category
    if (!isValidCategory(category)) {
      throw new Error(`Invalid category: ${category}. Valid values are: ${validCategories.join(', ')}`);
    }
    
    // Check for complaints within 100m (~0.001 degrees)
    const radius = 0.001;
    const [duplicate] = await db
      .select()
      .from(complaints)
      .where(
        and(
          eq(complaints.category, category),
          sql`ABS(${complaints.latitude}::float - ${latitude}) < ${radius}`,
          sql`ABS(${complaints.longitude}::float - ${longitude}) < ${radius}`
        )
      )
      .limit(1);
    
    return duplicate;
  }

  // Complaint supporter operations
  async addComplaintSupporter(supporter: InsertComplaintSupporter): Promise<void> {
    // Check if user has already supported this complaint to prevent duplicates
    const existingSupport = await db
      .select()
      .from(complaintSupporters)
      .where(
        and(
          eq(complaintSupporters.complaintId, supporter.complaintId),
          eq(complaintSupporters.userId, supporter.userId)
        )
      )
      .limit(1);
    
    if (existingSupport.length > 0) {
      throw new Error('User has already supported this complaint');
    }
    
    // Atomic operation: Insert supporter and update count
    await db.transaction(async (tx) => {
      await tx.insert(complaintSupporters).values(supporter);
      
      // Update support count
      await tx
        .update(complaints)
        .set({ 
          supportCount: sql`${complaints.supportCount} + 1`,
          updatedAt: new Date()
        })
        .where(eq(complaints.id, supporter.complaintId));
    });
  }

  // Notification operations
  async createNotification(notification: InsertNotification): Promise<void> {
    await db.insert(notifications).values(notification);
  }

  async getUserNotifications(userId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));
  }

  async markNotificationAsRead(notificationId: string): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: 1 })
      .where(eq(notifications.id, notificationId));
  }

  // Admin operations
  async getAdminStats(): Promise<any> {
    const totalReports = await db.select({ count: sql<number>`count(*)` }).from(complaints);
    const pendingReports = await db.select({ count: sql<number>`count(*)` }).from(complaints).where(eq(complaints.status, 'pending'));
    const inProgressReports = await db.select({ count: sql<number>`count(*)` }).from(complaints).where(eq(complaints.status, 'in_progress'));
    const resolvedReports = await db.select({ count: sql<number>`count(*)` }).from(complaints).where(eq(complaints.status, 'resolved'));

    return {
      totalReports: totalReports[0]?.count || 0,
      pendingReports: pendingReports[0]?.count || 0,
      inProgressReports: inProgressReports[0]?.count || 0,
      resolvedReports: resolvedReports[0]?.count || 0,
      avgResolutionTime: 5.2, // Mock data for now
    };
  }
}

// Export a singleton instance of the database storage
export const storage = new DatabaseStorage();
