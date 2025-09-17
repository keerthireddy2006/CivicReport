import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

interface AdminTableProps {
  complaints: any[];
}

export default function AdminTable({ complaints }: AdminTableProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, priority }: { id: string; status: string; priority?: string }) => {
      return await apiRequest('PATCH', `/api/complaints/${id}/status`, { status, priority });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Complaint status updated successfully!",
        variant: "default",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/complaints"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      
      toast({
        title: "Error",
        description: "Failed to update complaint status.",
        variant: "destructive",
      });
    },
  });

  const handleStatusChange = (complaintId: string, newStatus: string) => {
    updateStatusMutation.mutate({ id: complaintId, status: newStatus });
  };

  const handleViewDetails = (complaint: any) => {
    setSelectedComplaint(complaint);
    setIsDetailModalOpen(true);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'pothole': return 'fa-road';
      case 'garbage': return 'fa-trash';
      case 'sewage': return 'fa-tint';
      case 'streetlight': return 'fa-lightbulb';
      default: return 'fa-exclamation-triangle';
    }
  };

  const getPriorityVariant = (priority: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (priority) {
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved': return 'text-green-600';
      case 'in_progress': return 'text-yellow-600';
      case 'pending': return 'text-red-600';
      default: return 'text-muted-foreground';
    }
  };

  // Pagination
  const totalPages = Math.ceil(complaints.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedComplaints = complaints.slice(startIndex, startIndex + itemsPerPage);

  return (
    <>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Issue</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Supporters</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedComplaints.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No complaints found
                </TableCell>
              </TableRow>
            ) : (
              paginatedComplaints.map((complaint) => (
                <TableRow key={complaint.id} className="hover:bg-muted/30">
                  <TableCell>
                    <div className="flex items-start space-x-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-md flex items-center justify-center flex-shrink-0">
                        <i className={`fas ${getCategoryIcon(complaint.category)} text-primary`}></i>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate">
                          {complaint.title}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {complaint.description.substring(0, 50)}...
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {complaint.category}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getPriorityVariant(complaint.priority)}>
                      {complaint.priority}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Select 
                      value={complaint.status} 
                      onValueChange={(value) => handleStatusChange(complaint.id, value)}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="resolved">Resolved</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    <div className="flex items-center space-x-1">
                      <i className="fas fa-users text-xs"></i>
                      <span>{complaint.supportCount}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(complaint.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewDetails(complaint)}
                        data-testid={`button-view-${complaint.id}`}
                      >
                        <i className="fas fa-eye text-primary"></i>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        data-testid={`button-edit-${complaint.id}`}
                      >
                        <i className="fas fa-edit text-muted-foreground"></i>
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        data-testid={`button-delete-${complaint.id}`}
                      >
                        <i className="fas fa-trash text-destructive"></i>
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="bg-muted/30 px-6 py-3 border-t border-border">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, complaints.length)} of {complaints.length} results
            </p>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1)
                .map((page, index, array) => {
                  const showEllipsis = index > 0 && array[index - 1] !== page - 1;
                  return (
                    <div key={page} className="flex items-center space-x-2">
                      {showEllipsis && <span className="text-muted-foreground">...</span>}
                      <Button
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </Button>
                    </div>
                  );
                })}
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          {selectedComplaint && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center space-x-3">
                  <i className={`fas ${getCategoryIcon(selectedComplaint.category)} text-primary`}></i>
                  <span>{selectedComplaint.title}</span>
                </DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium mb-2">Details</h4>
                    <div className="space-y-2 text-sm">
                      <div><strong>Category:</strong> {selectedComplaint.category}</div>
                      <div><strong>Priority:</strong> {selectedComplaint.priority}</div>
                      <div><strong>Status:</strong> {selectedComplaint.status}</div>
                      <div><strong>Supporters:</strong> {selectedComplaint.supportCount}</div>
                      <div><strong>Created:</strong> {new Date(selectedComplaint.createdAt).toLocaleString()}</div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">Reporter</h4>
                    <div className="space-y-2 text-sm">
                      <div><strong>Name:</strong> {selectedComplaint.user?.firstName} {selectedComplaint.user?.lastName}</div>
                      <div><strong>Email:</strong> {selectedComplaint.user?.email}</div>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium mb-2">Description</h4>
                  <p className="text-sm text-muted-foreground">
                    {selectedComplaint.description}
                  </p>
                </div>
                
                {selectedComplaint.address && (
                  <div>
                    <h4 className="font-medium mb-2">Location</h4>
                    <p className="text-sm text-muted-foreground">{selectedComplaint.address}</p>
                  </div>
                )}
                
                {selectedComplaint.mediaFiles && selectedComplaint.mediaFiles.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">Media Evidence</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {selectedComplaint.mediaFiles.map((media: string, index: number) => (
                        <div key={index} className="aspect-video bg-muted rounded-md overflow-hidden">
                          {media.match(/\.(jpg|jpeg|png|webp)$/i) ? (
                            <img 
                              src={media} 
                              alt={`Evidence ${index + 1}`} 
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <i className="fas fa-file text-muted-foreground text-2xl"></i>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
