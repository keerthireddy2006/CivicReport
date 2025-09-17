import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface MapViewProps {
  complaints: any[];
}

export default function MapView({ complaints }: MapViewProps) {
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleMarkerClick = (complaint: any) => {
    setSelectedComplaint(complaint);
    setIsModalOpen(true);
  };

  const getMarkerColor = (status: string, priority: string) => {
    if (status === 'resolved') return 'bg-green-500';
    if (priority === 'high') return 'bg-red-500';
    if (status === 'in_progress') return 'bg-yellow-500';
    return 'bg-orange-500';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'resolved': return 'fa-check';
      case 'in_progress': return 'fa-clock';
      default: return 'fa-exclamation';
    }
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

  return (
    <>
      {/* Map Container */}
      <div className="w-full h-full bg-gradient-to-br from-green-100 via-blue-50 to-gray-100 relative">
        {/* Mock markers based on complaints data */}
        {complaints.map((complaint, index) => (
          <div
            key={complaint.id}
            className={`absolute w-8 h-8 ${getMarkerColor(complaint.status, complaint.priority)} rounded-full border-2 border-white shadow-lg cursor-pointer transform hover:scale-110 transition-transform`}
            style={{
              top: `${20 + (index % 10) * 40}px`,
              left: `${100 + (index % 15) * 30}px`
            }}
            title={complaint.title}
            onClick={() => handleMarkerClick(complaint)}
            data-testid={`marker-complaint-${complaint.id}`}
          >
            <i className={`fas ${getStatusIcon(complaint.status)} text-white text-xs flex items-center justify-center h-full`}></i>
          </div>
        ))}

        {/* Map controls overlay */}
        <div className="absolute top-4 right-4 bg-card border border-border rounded-lg shadow-lg">
          <Button variant="ghost" size="sm" className="block w-10 h-10 border-b border-border rounded-none" title="Zoom In">
            <i className="fas fa-plus text-muted-foreground"></i>
          </Button>
          <Button variant="ghost" size="sm" className="block w-10 h-10 rounded-none" title="Zoom Out">
            <i className="fas fa-minus text-muted-foreground"></i>
          </Button>
        </div>

        {/* Legend */}
        <Card className="absolute bottom-4 left-4 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Issue Status</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-1 text-xs">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <span>High Priority</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                <span>In Progress</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span>Resolved</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                <span>Pending</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Issue Details Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-md">
          {selectedComplaint && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center space-x-3">
                  <i className={`fas ${getCategoryIcon(selectedComplaint.category)} text-primary`}></i>
                  <span>{selectedComplaint.title}</span>
                </DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant={selectedComplaint.priority === 'high' ? 'destructive' : 'secondary'}>
                    {selectedComplaint.priority} Priority
                  </Badge>
                  <Badge variant={selectedComplaint.status === 'resolved' ? 'default' : 'outline'}>
                    {selectedComplaint.status.replace('_', ' ')}
                  </Badge>
                </div>
                
                <p className="text-sm text-muted-foreground">
                  {selectedComplaint.description}
                </p>
                
                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                  <span>
                    <i className="fas fa-calendar mr-1"></i>
                    {new Date(selectedComplaint.createdAt).toLocaleDateString()}
                  </span>
                  <span>
                    <i className="fas fa-users mr-1"></i>
                    {selectedComplaint.supportCount} supporters
                  </span>
                </div>
                
                {selectedComplaint.mediaFiles && selectedComplaint.mediaFiles.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-medium">Media Evidence</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {selectedComplaint.mediaFiles.slice(0, 4).map((media: string, index: number) => (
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
