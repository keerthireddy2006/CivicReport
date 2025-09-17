import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import type { Notification } from "@shared/schema";

interface NavigationProps {
  activeTab?: string;
}

export default function Navigation({ activeTab }: NavigationProps) {
  const { user } = useAuth();
  const [location] = useLocation();
  
  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
    enabled: !!user,
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const navItems = [
    { key: 'dashboard', path: '/', label: 'Dashboard', icon: 'fa-home' },
    { key: 'report', path: '/report', label: 'Report Issue', icon: 'fa-plus-circle' },
    { key: 'map', path: '/map', label: 'Map View', icon: 'fa-map' },
    { key: 'admin', path: '/admin', label: 'Admin', icon: 'fa-cogs' },
  ];

  const getCurrentTab = () => {
    if (activeTab) return activeTab;
    if (location === '/') return 'dashboard';
    if (location === '/report') return 'report';
    if (location === '/map') return 'map';
    if (location === '/admin') return 'admin';
    return 'dashboard';
  };

  const currentTab = getCurrentTab();

  return (
    <header className="bg-card border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <i className="fas fa-city text-primary text-2xl"></i>
              <h1 className="text-xl font-bold text-foreground">CivicReport</h1>
            </div>
            <nav className="hidden md:flex space-x-6">
              {navItems.map((item) => (
                <Link key={item.key} href={item.path}>
                  <button 
                    className={`font-medium transition-colors ${
                      currentTab === item.key 
                        ? 'text-primary' 
                        : 'text-muted-foreground hover:text-primary'
                    }`}
                    data-testid={`nav-${item.key}`}
                  >
                    <i className={`fas ${item.icon} mr-2`}></i>
                    {item.label}
                  </button>
                </Link>
              ))}
            </nav>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Notifications */}
            <button 
              className="relative p-2 text-muted-foreground hover:text-primary transition-colors"
              data-testid="button-notifications"
            >
              <i className="fas fa-bell text-lg"></i>
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            
            {/* User Info */}
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-secondary rounded-full flex items-center justify-center overflow-hidden">
                {user?.profileImageUrl ? (
                  <img 
                    src={user.profileImageUrl} 
                    alt="Profile" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <i className="fas fa-user text-muted-foreground"></i>
                )}
              </div>
              <div className="hidden md:block">
                <p className="text-sm font-medium" data-testid="text-user-name">
                  {user?.firstName && user?.lastName 
                    ? `${user.firstName} ${user.lastName}` 
                    : user?.email || 'User'}
                </p>
                <p className="text-xs text-muted-foreground" data-testid="text-user-points">
                  {user?.points || 0} points
                </p>
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.href = "/api/logout"}
                data-testid="button-logout"
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
