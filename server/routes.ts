import express, { type Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertComplaintSchema } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'audio/mpeg', 'audio/wav'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Complaint routes
  app.post('/api/complaints', isAuthenticated, upload.array('media', 5), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const files = req.files as Express.Multer.File[];
      
      // Process uploaded files
      const mediaFiles = files ? files.map(file => `/uploads/${file.filename}`) : [];
      
      const complaintData = {
        ...req.body,
        userId,
        mediaFiles,
        latitude: req.body.latitude ? parseFloat(req.body.latitude) : null,
        longitude: req.body.longitude ? parseFloat(req.body.longitude) : null,
      };

      // Validate the complaint data
      const validatedData = insertComplaintSchema.parse(complaintData);
      
      // Check for duplicates within 100m
      const duplicateCheck = await storage.checkForDuplicateComplaints(
        validatedData.latitude!,
        validatedData.longitude!,
        validatedData.category
      );

      if (duplicateCheck) {
        // Add user as supporter to existing complaint
        await storage.addComplaintSupporter({
          complaintId: duplicateCheck.id,
          userId,
        });
        
        res.json({
          isDuplicate: true,
          existingComplaint: duplicateCheck,
          message: "This issue is already reported. Your support has been added."
        });
        return;
      }

      // Create new complaint
      const complaint = await storage.createComplaint(validatedData);
      
      // Award points to user
      await storage.updateUserPoints(userId, 10);
      
      res.json(complaint);
    } catch (error) {
      console.error("Error creating complaint:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid complaint data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create complaint" });
      }
    }
  });

  app.get('/api/complaints', async (req, res) => {
    try {
      const { status, category, priority, userId } = req.query;
      const complaints = await storage.getComplaints({
        status: status as string,
        category: category as string,
        priority: priority as string,
        userId: userId as string,
      });
      res.json(complaints);
    } catch (error) {
      console.error("Error fetching complaints:", error);
      res.status(500).json({ message: "Failed to fetch complaints" });
    }
  });

  app.get('/api/complaints/:id', async (req, res) => {
    try {
      const complaint = await storage.getComplaintById(req.params.id);
      if (!complaint) {
        res.status(404).json({ message: "Complaint not found" });
        return;
      }
      res.json(complaint);
    } catch (error) {
      console.error("Error fetching complaint:", error);
      res.status(500).json({ message: "Failed to fetch complaint" });
    }
  });

  app.patch('/api/complaints/:id/status', isAuthenticated, async (req: any, res) => {
    try {
      const { status, priority } = req.body;
      const complaint = await storage.updateComplaintStatus(req.params.id, status, priority);
      
      if (!complaint) {
        res.status(404).json({ message: "Complaint not found" });
        return;
      }

      // Create notification for the complaint owner
      await storage.createNotification({
        userId: complaint.userId,
        complaintId: complaint.id,
        title: "Complaint Status Updated",
        message: `Your complaint "${complaint.title}" status has been updated to ${status}`,
      });

      // If resolved, award bonus points
      if (status === 'resolved') {
        await storage.updateUserPoints(complaint.userId, 20);
      }

      res.json(complaint);
    } catch (error) {
      console.error("Error updating complaint status:", error);
      res.status(500).json({ message: "Failed to update complaint status" });
    }
  });

  // User routes
  app.get('/api/users/leaderboard', async (req, res) => {
    try {
      const leaderboard = await storage.getLeaderboard();
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  app.get('/api/users/:id/stats', async (req, res) => {
    try {
      const stats = await storage.getUserStats(req.params.id);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching user stats:", error);
      res.status(500).json({ message: "Failed to fetch user stats" });
    }
  });

  // Notification routes
  app.get('/api/notifications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const notifications = await storage.getUserNotifications(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.patch('/api/notifications/:id/read', isAuthenticated, async (req: any, res) => {
    try {
      await storage.markNotificationAsRead(req.params.id);
      res.json({ message: "Notification marked as read" });
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to mark notification as read" });
    }
  });

  // Admin routes
  app.get('/api/admin/stats', isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  // Serve uploaded files
  app.use('/uploads', express.static(uploadDir));

  const httpServer = createServer(app);
  return httpServer;
}
