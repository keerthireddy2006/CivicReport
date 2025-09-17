import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import Navigation from "@/components/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { User, ComplaintWithUser } from "@shared/schema";

type UserStats = {
  totalReports: number;
  resolvedReports: number;
  rank?: number;
};

export default function Home() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading, user } = useAuth();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: userStats } = useQuery<UserStats>({
    queryKey: ["/api/users", user?.id, "stats"],
    enabled: !!user?.id,
  });

  const { data: userComplaints } = useQuery<ComplaintWithUser[]>({
    queryKey: ["/api/complaints"],
    enabled: !!user?.id,
  });

  const { data: leaderboard } = useQuery<User[]>({
    queryKey: ["/api/users/leaderboard"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <i className="fas fa-spinner fa-spin text-2xl text-primary mb-4"></i>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  const recentComplaints = userComplaints?.filter((c) => c.userId === user?.id)?.slice(0, 3) || [];

  return (
    <div className="min-h-screen bg-background">
      <Navigation activeTab="dashboard" />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-foreground mb-2">
            Welcome back, {user?.firstName || "User"}!
          </h2>
          <p className="text-muted-foreground">Track your civic contributions and community impact</p>
        </div>

        {/* Quick Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 bg-primary/10 rounded-lg">
                  <i className="fas fa-exclamation-triangle text-primary text-xl"></i>
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted-foreground">My Reports</p>
                  <p className="text-2xl font-bold" data-testid="text-report-count">
                    {userStats?.totalReports || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 bg-chart-2/20 rounded-lg">
                  <i className="fas fa-check-circle text-green-600 text-xl"></i>
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted-foreground">Resolved</p>
                  <p className="text-2xl font-bold text-green-600" data-testid="text-resolved-count">
                    {userStats?.resolvedReports || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 bg-chart-4/20 rounded-lg">
                  <i className="fas fa-star text-yellow-500 text-xl"></i>
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted-foreground">Points Earned</p>
                  <p className="text-2xl font-bold text-yellow-600" data-testid="text-points">
                    {user?.points || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 bg-chart-1/20 rounded-lg">
                  <i className="fas fa-trophy text-orange-500 text-xl"></i>
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted-foreground">Leaderboard Rank</p>
                  <p className="text-2xl font-bold text-orange-600" data-testid="text-rank">
                    #{userStats?.rank || "N/A"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Complaints */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Your Recent Reports</h3>
              <div className="space-y-4">
                {recentComplaints.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No reports yet. Start by reporting an issue!</p>
                ) : (
                  recentComplaints.map((complaint) => (
                    <div key={complaint.id} className="flex items-start space-x-3 p-3 bg-muted/50 rounded-md">
                      <div className="flex-shrink-0">
                        <div className="w-10 h-10 bg-primary/10 rounded-md flex items-center justify-center">
                          <i className={`fas ${getCategoryIcon(complaint.category)} text-primary`}></i>
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{complaint.title}</p>
                        <p className="text-xs text-muted-foreground">
                          Reported {complaint.createdAt ? new Date(complaint.createdAt).toLocaleDateString() : 'Unknown date'} • {complaint.supportCount} supporters
                        </p>
                        <Badge variant={getStatusVariant(complaint.status || 'pending')} className="mt-1">
                          {complaint.status || 'pending'}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Community Leaderboard */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Community Champions</h3>
              <div className="space-y-3">
                {leaderboard?.slice(0, 5).map((leader, index: number) => (
                  <div key={leader.id} className="flex items-center space-x-3">
                    <div className={`flex-shrink-0 w-8 h-8 ${index === 0 ? 'bg-primary' : 'bg-secondary border border-border'} rounded-full flex items-center justify-center text-sm font-bold ${index === 0 ? 'text-primary-foreground' : 'text-secondary-foreground'}`}>
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {leader.firstName && leader.lastName 
                          ? `${leader.firstName} ${leader.lastName}` 
                          : leader.email || 'Anonymous'}
                      </p>
                      <p className="text-xs text-muted-foreground">{leader.points} points</p>
                    </div>
                    {index === 0 && <i className="fas fa-trophy text-yellow-500"></i>}
                    {index === 1 && <i className="fas fa-medal text-gray-400"></i>}
                    {index === 2 && <i className="fas fa-medal text-orange-400"></i>}
                  </div>
                ))}
                
                {userStats?.rank && userStats.rank > 5 && (
                  <div className="border-t border-border pt-2">
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0 w-8 h-8 bg-accent border border-border rounded-full flex items-center justify-center text-accent-foreground font-bold text-sm">
                        {userStats.rank}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium">
                          You ({user?.firstName && user?.lastName 
                            ? `${user.firstName} ${user.lastName}` 
                            : user?.email || 'Anonymous'})
                        </p>
                        <p className="text-xs text-muted-foreground">{user?.points} points</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

function getCategoryIcon(category: string) {
  switch (category) {
    case 'pothole': return 'fa-road';
    case 'garbage': return 'fa-trash';
    case 'sewage': return 'fa-tint';
    case 'streetlight': return 'fa-lightbulb';
    default: return 'fa-exclamation-triangle';
  }
}

function getStatusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case 'resolved': return 'default';
    case 'in_progress': return 'secondary';
    case 'pending': return 'outline';
    default: return 'outline';
  }
}
