import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Navigation from "@/components/navigation";
import ComplaintForm from "@/components/complaint-form";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { getCurrentLocation } from "@/lib/geolocation";

const complaintFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  category: z.enum(['pothole', 'garbage', 'sewage', 'streetlight', 'other']),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  address: z.string().optional(),
});

type ComplaintFormData = z.infer<typeof complaintFormSchema>;

export default function Report() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [location, setLocation] = useState<{ lat: number; lng: number; address?: string } | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  const form = useForm<ComplaintFormData>({
    resolver: zodResolver(complaintFormSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "pothole",
    },
  });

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

  const createComplaintMutation = useMutation({
    mutationFn: async (data: ComplaintFormData & { files: File[] }) => {
      const formData = new FormData();
      
      // Append form fields
      Object.entries(data).forEach(([key, value]) => {
        if (key !== 'files' && value !== undefined) {
          formData.append(key, value.toString());
        }
      });
      
      // Append files
      data.files.forEach((file) => {
        formData.append('media', file);
      });

      const response = await fetch('/api/complaints', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`${response.status}: ${text}`);
      }

      return response.json();
    },
    onSuccess: (result) => {
      if (result.isDuplicate) {
        toast({
          title: "Similar Issue Found",
          description: result.message,
          variant: "default",
        });
      } else {
        toast({
          title: "Success",
          description: "Your complaint has been submitted successfully!",
          variant: "default",
        });
      }
      
      // Reset form and files
      form.reset();
      setFiles([]);
      setLocation(null);
      
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/complaints"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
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
        description: "Failed to submit complaint. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleDetectLocation = async () => {
    setIsDetectingLocation(true);
    try {
      const coords = await getCurrentLocation();
      setLocation({
        lat: coords.latitude,
        lng: coords.longitude,
      });
      
      form.setValue('latitude', coords.latitude);
      form.setValue('longitude', coords.longitude);
      
      // Reverse geocoding to get address (simplified)
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.latitude}&lon=${coords.longitude}`
        );
        const data = await response.json();
        if (data.display_name) {
          form.setValue('address', data.display_name);
          setLocation(prev => prev ? { ...prev, address: data.display_name } : null);
        }
      } catch (geocodeError) {
        console.warn('Geocoding failed:', geocodeError);
      }
      
      toast({
        title: "Location Detected",
        description: "Your location has been captured successfully.",
        variant: "default",
      });
    } catch (error) {
      toast({
        title: "Location Error",
        description: "Failed to detect location. Please enable location services.",
        variant: "destructive",
      });
    } finally {
      setIsDetectingLocation(false);
    }
  };

  const onSubmit = (data: ComplaintFormData) => {
    createComplaintMutation.mutate({
      ...data,
      files,
    });
  };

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

  return (
    <div className="min-h-screen bg-background">
      <Navigation activeTab="report" />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-foreground mb-2">Report a Civic Issue</h2>
            <p className="text-muted-foreground">Help improve your community by reporting local issues</p>
          </div>

          <ComplaintForm
            form={form}
            onSubmit={onSubmit}
            files={files}
            setFiles={setFiles}
            location={location}
            onDetectLocation={handleDetectLocation}
            isDetectingLocation={isDetectingLocation}
            isSubmitting={createComplaintMutation.isPending}
          />
        </div>
      </main>
    </div>
  );
}
