import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import {
  Loader2,
  UploadCloud,
  MapPin,
  Building,
  Zap,
  FileText,
  Check,
} from "lucide-react";
import { useAuth } from "@/contexts/useAuth";
import { useNavigate } from "react-router-dom";
import LocationPickerMap from "@/components/LocationPickerMap";

const steps = [
  { id: 1, title: "Property Details", icon: Building },
  { id: 2, title: "Site Location", icon: MapPin },
  { id: 3, title: "Technical Details", icon: Zap },
  { id: 4, title: "Documents & Declaration", icon: FileText },
];

export const HostApplicationForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState({
    businessName: "",
    propertyType: "",
    ownershipStatus: "",
    contactName: "",
    contactEmail: "",
    contactPhone: "",
    address: "",
    city: "",
    state: "",
    district: "",
    taluka: "",
    parkingSlots: "",
    landAreaSqft: "",
    expectedDailyTraffic: "",
    amenities: "",
    powerAvailability: "",
    electricityConnectionType: "",
    sanctionedLoadKw: "",
    docUrl: "",
    lat: 0,
    lng: 0,
    declarationAgreed: false,
  });

  const updateForm = (key: string, value: string | number | boolean) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    try {
      if (!event.target.files || event.target.files.length === 0) return;
      if (!user) {
        toast({
          title: "Please sign in to upload documents",
          variant: "destructive",
        });
        return;
      }

      setUploading(true);
      const file = event.target.files[0];
      if (
        file.size > 10485760 ||
        !["application/pdf", "image/jpeg", "image/png"].includes(file.type)
      )
        throw new Error("Choose a PDF, JPEG or PNG under 10 MB");
      const fileExt = file.name.split(".").pop();
      const filePath = `${user.id}/${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("application_documents")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      updateForm("docUrl", filePath);
      toast({ title: "Document uploaded successfully" });
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (draft = false) => {
    if (
      ![
        formData.propertyType,
        formData.city,
        formData.state,
        formData.address,
      ].every((s) => s.trim())
    )
      return toast({
        title: "Complete required site or business details",
        variant: "destructive",
      });
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please log in to submit.",
        variant: "destructive",
      });
      navigate("/login");
      return;
    }

    try {
      setIsSubmitting(true);
      const { error } = await supabase.from("host_applications").insert({
        user_id: user.id,
        site_name: formData.businessName,
        property_type: formData.propertyType,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        district: formData.district || null,
        taluka: formData.taluka || null,
        parking_slots: parseInt(formData.parkingSlots) || 0,
        land_area_sqft: parseFloat(formData.landAreaSqft) || null,
        expected_daily_traffic: parseInt(formData.expectedDailyTraffic) || null,
        power_availability: formData.powerAvailability,
        electricity_connection_type: formData.electricityConnectionType || null,
        sanctioned_load_kw: parseFloat(formData.sanctionedLoadKw) || null,
        amenities: formData.amenities ? [formData.amenities] : [],
        contact_name: formData.contactName || null,
        contact_email: formData.contactEmail || user.email,
        contact_phone: formData.contactPhone || null,
        notes: `Ownership: ${formData.ownershipStatus}`,
        latitude: formData.lat || null,
        longitude: formData.lng || null,
        document_path: formData.docUrl || null,
        status: draft ? "draft" : "submitted",
      });

      if (error) throw error;

      toast({
        title: draft ? "Draft saved" : "Application Submitted!",
        description: draft
          ? "Submit from your dashboard."
          : "We will review your application and contact you shortly.",
      });
      navigate("/dashboard");
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      toast({
        title: "Submission failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="max-w-3xl mx-auto glass shadow-xl">
      <CardHeader className="border-b bg-muted/20">
        <div className="flex justify-between items-center px-4">
          {steps.map((step) => (
            <div key={step.id} className="flex flex-col items-center gap-2">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                  currentStep >= step.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {currentStep > step.id ? (
                  <Check className="w-5 h-5" />
                ) : (
                  <step.icon className="w-5 h-5" />
                )}
              </div>
              <span
                className={`text-xs font-medium hidden md:block ${currentStep >= step.id ? "text-foreground" : "text-muted-foreground"}`}
              >
                {step.title}
              </span>
            </div>
          ))}
        </div>
      </CardHeader>

      <CardContent className="p-6 md:p-8">
        <div className="min-h-[300px]">
          {/* Step 1 */}
          {currentStep === 1 && (
            <div className="space-y-6 animate-in slide-in-from-right-4">
              <h3 className="text-xl font-semibold">Property Details</h3>
              <div className="space-y-4">
                <div className="grid gap-2">
                  <Label>Business Name / Property Owner Name</Label>
                  <Input
                    value={formData.businessName}
                    onChange={(e) => updateForm("businessName", e.target.value)}
                    placeholder="e.g. Acme Plaza"
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Property Type</Label>
                  <Select
                    value={formData.propertyType}
                    onValueChange={(v) => updateForm("propertyType", v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hotel">Hotel / Resort</SelectItem>
                      <SelectItem value="retail">
                        Retail Mall / Market
                      </SelectItem>
                      <SelectItem value="petrol_pump">
                        Petrol Pump / Forecourt
                      </SelectItem>
                      <SelectItem value="commercial">
                        Commercial Office Space
                      </SelectItem>
                      <SelectItem value="land">Open Land Parcel</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Ownership or Authorization Status</Label>
                  <Select
                    value={formData.ownershipStatus}
                    onValueChange={(v) => updateForm("ownershipStatus", v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="owner">I own the property</SelectItem>
                      <SelectItem value="lease">
                        I hold a long-term lease with permission
                      </SelectItem>
                      <SelectItem value="authorized">
                        I have written authorization from the owner
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Contact Name</Label>
                    <Input
                      value={formData.contactName}
                      onChange={(e) =>
                        updateForm("contactName", e.target.value)
                      }
                      placeholder="John Doe"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Contact Phone</Label>
                    <Input
                      value={formData.contactPhone}
                      onChange={(e) =>
                        updateForm("contactPhone", e.target.value)
                      }
                      placeholder="+91 98765 43210"
                    />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label>Contact Email</Label>
                  <Input
                    type="email"
                    value={formData.contactEmail}
                    onChange={(e) => updateForm("contactEmail", e.target.value)}
                    placeholder="john@example.com"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2 */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-in slide-in-from-right-4">
              <h3 className="text-xl font-semibold">Site Location & Parking</h3>
              <div className="space-y-4">
                <div className="grid gap-2">
                  <Label>Street Address</Label>
                  <Input
                    value={formData.address}
                    onChange={(e) => updateForm("address", e.target.value)}
                    placeholder="123 Main St"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>City</Label>
                    <Input
                      value={formData.city}
                      onChange={(e) => updateForm("city", e.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>State</Label>
                    <Input
                      value={formData.state}
                      onChange={(e) => updateForm("state", e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>District</Label>
                    <Input
                      value={formData.district}
                      onChange={(e) => updateForm("district", e.target.value)}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Taluka</Label>
                    <Input
                      value={formData.taluka}
                      onChange={(e) => updateForm("taluka", e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Dedicated Parking Slots</Label>
                    <Input
                      type="number"
                      value={formData.parkingSlots}
                      onChange={(e) =>
                        updateForm("parkingSlots", e.target.value)
                      }
                      placeholder="e.g. 4"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Nearby Amenities</Label>
                    <Input
                      value={formData.amenities}
                      onChange={(e) => updateForm("amenities", e.target.value)}
                      placeholder="Washroom, food, seating..."
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Total Land Area (sq. ft.)</Label>
                    <Input
                      type="number"
                      value={formData.landAreaSqft}
                      onChange={(e) =>
                        updateForm("landAreaSqft", e.target.value)
                      }
                      placeholder="e.g. 2000"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Expected Daily Traffic (vehicles)</Label>
                    <Input
                      type="number"
                      value={formData.expectedDailyTraffic}
                      onChange={(e) =>
                        updateForm("expectedDailyTraffic", e.target.value)
                      }
                      placeholder="e.g. 50"
                    />
                  </div>
                </div>
                <div className="grid gap-2 mt-2">
                  <Label>Exact Site Coordinates</Label>
                  <LocationPickerMap
                    onLocationSelect={(lat, lng) => {
                      updateForm("lat", lat);
                      updateForm("lng", lng);
                    }}
                  />
                  {formData.lat !== 0 && (
                    <p className="text-xs text-green-600 font-medium mt-1">
                      Location captured: {formData.lat.toFixed(4)},{" "}
                      {formData.lng.toFixed(4)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 3 */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in slide-in-from-right-4">
              <h3 className="text-xl font-semibold">Technical Details</h3>
              <div className="space-y-4">
                <div className="grid gap-2">
                  <Label>Existing Power Availability / Sanctioned Load</Label>
                  <Select
                    value={formData.powerAvailability}
                    onValueChange={(v) => updateForm("powerAvailability", v)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select load status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">
                        High (&gt; 50 kW) - Ready for Fast Chargers
                      </SelectItem>
                      <SelectItem value="medium">
                        Medium (10 - 50 kW) - Good for Level 2
                      </SelectItem>
                      <SelectItem value="low">
                        Low (&lt; 10 kW) - Upgrade Required
                      </SelectItem>
                      <SelectItem value="unknown">
                        I don't know / Need Site Survey
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Electricity Connection Type</Label>
                    <Select
                      value={formData.electricityConnectionType}
                      onValueChange={(v) =>
                        updateForm("electricityConnectionType", v)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="LT">Low Tension (LT)</SelectItem>
                        <SelectItem value="HT">High Tension (HT)</SelectItem>
                        <SelectItem value="unknown">Not Sure</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Sanctioned Load (kW)</Label>
                    <Input
                      type="number"
                      value={formData.sanctionedLoadKw}
                      onChange={(e) =>
                        updateForm("sanctionedLoadKw", e.target.value)
                      }
                      placeholder="e.g. 50"
                    />
                  </div>
                </div>
                <div className="bg-muted p-4 rounded-lg flex items-start gap-3">
                  <Zap className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                  <p className="text-sm text-muted-foreground">
                    Don't worry if you aren't sure about your electrical
                    capacity. Our technical team will verify this during the
                    site survey step.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Step 4 */}
          {currentStep === 4 && (
            <div className="space-y-6 animate-in slide-in-from-right-4">
              <h3 className="text-xl font-semibold">
                Document Upload & Declaration
              </h3>

              <div className="border-2 border-dashed rounded-lg p-6 text-center hover:bg-muted/50 transition-colors">
                <UploadCloud className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
                <Label htmlFor="doc-upload" className="cursor-pointer">
                  <span className="text-primary font-medium hover:underline">
                    Click to upload
                  </span>
                  <span className="text-muted-foreground">
                    {" "}
                    or drag and drop
                  </span>
                  <p className="text-xs text-muted-foreground mt-1">
                    Upload combined site photos, latest electricity bill,
                    lease/ownership proof, or authorization letter if required
                    (PDF, JPG, PNG)
                  </p>
                </Label>
                <Input
                  id="doc-upload"
                  type="file"
                  className="hidden"
                  onChange={handleFileUpload}
                  disabled={uploading}
                />
                {uploading && (
                  <p className="text-sm text-primary mt-2 flex items-center justify-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Uploading...
                  </p>
                )}
                {formData.docUrl && (
                  <p className="text-sm text-green-500 mt-2 flex items-center justify-center gap-1">
                    <Check className="h-4 w-4" /> Document attached
                  </p>
                )}
              </div>

              <div className="flex items-start space-x-3 pt-4 border-t">
                <Checkbox
                  id="declaration"
                  checked={formData.declarationAgreed}
                  onCheckedChange={(c) =>
                    updateForm("declarationAgreed", c === true)
                  }
                />
                <div className="grid gap-1.5 leading-none">
                  <Label
                    htmlFor="declaration"
                    className="font-medium cursor-pointer"
                  >
                    I confirm the submitted details are accurate.
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    I consent to a feasibility review and agree to be contacted
                    for a site inspection.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-between mt-8 pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => setCurrentStep((p) => Math.max(1, p - 1))}
            disabled={currentStep === 1 || isSubmitting}
          >
            Back
          </Button>

          {currentStep < 4 ? (
            <Button onClick={() => setCurrentStep((p) => p + 1)}>
              Next Step
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={isSubmitting || uploading}
                onClick={() => handleSubmit(true)}
              >
                Save draft
              </Button>
              <Button
                onClick={() => handleSubmit(false)}
                disabled={
                  !formData.declarationAgreed || uploading || isSubmitting
                }
              >
                {isSubmitting && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                Submit Application
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
