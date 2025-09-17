import { UseFormReturn } from "react-hook-form";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";

interface ComplaintFormProps {
  form: UseFormReturn<any>;
  onSubmit: (data: any) => void;
  files: File[];
  setFiles: (files: File[]) => void;
  location: { lat: number; lng: number; address?: string } | null;
  onDetectLocation: () => void;
  isDetectingLocation: boolean;
  isSubmitting: boolean;
}

const categories = [
  { value: 'pothole', label: 'Pothole', icon: 'fa-road' },
  { value: 'garbage', label: 'Garbage', icon: 'fa-trash' },
  { value: 'sewage', label: 'Sewage', icon: 'fa-tint' },
  { value: 'streetlight', label: 'Streetlight', icon: 'fa-lightbulb' },
  { value: 'other', label: 'Other', icon: 'fa-exclamation-triangle' },
];

export default function ComplaintForm({
  form,
  onSubmit,
  files,
  setFiles,
  location,
  onDetectLocation,
  isDetectingLocation,
  isSubmitting,
}: ComplaintFormProps) {
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setFiles([...files, ...newFiles].slice(0, 5)); // Limit to 5 files
    }
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardContent className="p-6 space-y-6">
            {/* Location Detection */}
            <div className="bg-muted/30 border border-border rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <i className="fas fa-location-dot text-primary text-xl"></i>
                <div className="flex-1">
                  <h3 className="text-sm font-medium text-foreground">Location Detection</h3>
                  <p className="text-xs text-muted-foreground" data-testid="text-location-status">
                    {location ? location.address || `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}` : "Location not detected"}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={onDetectLocation}
                  disabled={isDetectingLocation}
                  data-testid="button-detect-location"
                >
                  {isDetectingLocation ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-1"></i>
                      Detecting...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-crosshairs mr-1"></i>
                      Detect
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Title */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Issue Title *</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Brief title of the issue..." 
                      {...field}
                      data-testid="input-title"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Category Selection */}
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Issue Category *</FormLabel>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    {categories.map((category) => (
                      <label
                        key={category.value}
                        className={`flex flex-col items-center p-4 border rounded-lg cursor-pointer transition-all ${
                          field.value === category.value
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:border-primary hover:bg-primary/5'
                        }`}
                      >
                        <input
                          type="radio"
                          value={category.value}
                          checked={field.value === category.value}
                          onChange={field.onChange}
                          className="sr-only"
                          data-testid={`radio-category-${category.value}`}
                        />
                        <div className={`p-3 rounded-lg transition-colors ${
                          field.value === category.value 
                            ? 'bg-primary text-primary-foreground' 
                            : 'bg-primary/10'
                        }`}>
                          <i className={`fas ${category.icon} text-xl`}></i>
                        </div>
                        <span className={`text-sm font-medium mt-2 ${
                          field.value === category.value ? 'text-primary' : ''
                        }`}>
                          {category.label}
                        </span>
                      </label>
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description *</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={4}
                      placeholder="Please provide a detailed description of the issue..."
                      {...field}
                      data-testid="textarea-description"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Photo Upload */}
            <div>
              <Label className="text-sm font-medium text-foreground mb-2 block">
                Photo Evidence
              </Label>
              <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors">
                <input
                  type="file"
                  accept="image/*,video/*,audio/*"
                  multiple
                  className="hidden"
                  id="media-upload"
                  onChange={handleFileChange}
                  data-testid="input-media-upload"
                />
                <label htmlFor="media-upload" className="cursor-pointer">
                  <i className="fas fa-camera text-3xl text-muted-foreground mb-2"></i>
                  <p className="text-sm text-muted-foreground">Click to upload media or drag and drop</p>
                  <p className="text-xs text-muted-foreground mt-1">Images, videos, audio up to 10MB each (max 5 files)</p>
                </label>
              </div>
              
              {/* File preview */}
              {files.length > 0 && (
                <div className="mt-4 space-y-2" data-testid="file-preview">
                  {files.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-muted/50 rounded-md">
                      <div className="flex items-center space-x-2">
                        <i className={`fas ${getFileIcon(file.type)} text-primary`}></i>
                        <span className="text-sm">{file.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {(file.size / 1024 / 1024).toFixed(1)} MB
                        </Badge>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index)}
                        data-testid={`button-remove-file-${index}`}
                      >
                        <i className="fas fa-times"></i>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-3">
              <Button 
                type="button" 
                variant="outline"
                data-testid="button-save-draft"
              >
                Save Draft
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting}
                data-testid="button-submit-complaint"
              >
                {isSubmitting ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Submitting...
                  </>
                ) : (
                  <>
                    <i className="fas fa-paper-plane mr-2"></i>
                    Submit Report
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </Form>
  );
}

function getFileIcon(mimeType: string): string {
  if (mimeType.startsWith('image/')) return 'fa-image';
  if (mimeType.startsWith('video/')) return 'fa-video';
  if (mimeType.startsWith('audio/')) return 'fa-microphone';
  return 'fa-file';
}
