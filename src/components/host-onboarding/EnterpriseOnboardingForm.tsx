import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Loader2, Building, Network, ShieldCheck, Check } from "lucide-react";
import { useAuth } from "@/contexts/useAuth";
import { useNavigate } from "react-router-dom";

const steps = [
  { id: 1, title: "Company Info", icon: Building },
  { id: 2, title: "Network Details", icon: Network },
  { id: 3, title: "Declaration", icon: ShieldCheck },
];

export const EnterpriseOnboardingForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    companyName: "",
    contactPerson: "",
    contactEmail: "",
    contactPhone: "",
    hqAddress: "",
    ocpiEndpointUrl: "",
    ocppServerUrl: "",
    totalStations: "",
    totalConnectors: "",
    integrationType: "",
    protocolVersion: "",
    backendProvider: "",
    declarationAgreed: false,
  });

  const updateForm = (key: string, value: string | number | boolean) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (draft = false) => {
    if (![formData.companyName, formData.contactPerson].every((s) => s.trim()))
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
      const { error } = await supabase
        .from("enterprise_onboarding_requests")
        .insert({
          user_id: user.id,
          organization_name: formData.companyName,
          business_type: "cpo",
          contact_name: formData.contactPerson,
          contact_email: formData.contactEmail || user.email,
          contact_phone: formData.contactPhone,
          site_count: parseInt(formData.totalStations) || 0,
          charger_count: parseInt(formData.totalConnectors) || 0,
          integration_type: (formData.integrationType || "manual") as
            "manual" | "ocpp" | "ocpi" | "partner_api",
          protocol_version: (formData.protocolVersion ||
            null) as import("@/integrations/supabase/types").Database["public"]["Enums"]["protocol_version"],
          backend_provider: formData.backendProvider || null,
          notes: `HQ: ${formData.hqAddress} | OCPI: ${formData.ocpiEndpointUrl || "none"} | OCPP: ${formData.ocppServerUrl || "none"}`,
          status: draft ? "draft" : "submitted",
        });

      if (error) throw error;

      toast({
        title: draft ? "Draft saved" : "Application Submitted!",
        description: draft
          ? "Submit from your dashboard."
          : "Our enterprise team will contact you shortly.",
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
          {currentStep === 1 && (
            <div className="space-y-6 animate-in slide-in-from-right-4">
              <h3 className="text-xl font-semibold">Company Information</h3>
              <div className="space-y-4">
                <div className="grid gap-2">
                  <Label>Company / Network Name</Label>
                  <Input
                    value={formData.companyName}
                    onChange={(e) => updateForm("companyName", e.target.value)}
                    placeholder="e.g. Acme Chargers Ltd."
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Contact Person</Label>
                    <Input
                      value={formData.contactPerson}
                      onChange={(e) =>
                        updateForm("contactPerson", e.target.value)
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
                    placeholder="operations@acme.com"
                  />
                </div>
                <div className="grid gap-2">
                  <Label>HQ Address</Label>
                  <Input
                    value={formData.hqAddress}
                    onChange={(e) => updateForm("hqAddress", e.target.value)}
                    placeholder="Corporate office address..."
                  />
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6 animate-in slide-in-from-right-4">
              <h3 className="text-xl font-semibold">Network Details</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>Total Stations</Label>
                    <Input
                      type="number"
                      value={formData.totalStations}
                      onChange={(e) =>
                        updateForm("totalStations", e.target.value)
                      }
                      placeholder="e.g. 15"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Total Connectors (EVSEs)</Label>
                    <Input
                      type="number"
                      value={formData.totalConnectors}
                      onChange={(e) =>
                        updateForm("totalConnectors", e.target.value)
                      }
                      placeholder="e.g. 45"
                    />
                  </div>
                </div>
                <div className="grid gap-2 mt-4">
                  <Label>Integration Type</Label>
                  <select
                    className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={formData.integrationType}
                    onChange={(e) =>
                      updateForm("integrationType", e.target.value)
                    }
                  >
                    <option value="" disabled>
                      Select Integration Type
                    </option>
                    <option value="manual">Manual</option>
                    <option value="ocpp">OCPP</option>
                    <option value="ocpi">OCPI</option>
                    <option value="partner_api">Partner API</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4 mt-2">
                  <div className="grid gap-2">
                    <Label>Protocol Version (Optional)</Label>
                    <select
                      value={formData.protocolVersion}
                      onChange={(e) =>
                        updateForm("protocolVersion", e.target.value)
                      }
                    >
                      <option value="">Unspecified</option>
                      {[
                        "ocpp_1_6",
                        "ocpp_2_0_1",
                        "ocpi_2_1_1",
                        "ocpi_2_2_1",
                        "other",
                      ].map((v) => (
                        <option key={v} value={v}>
                          {v.replace(/_/g, " ")}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Backend Provider (Optional)</Label>
                    <Input
                      value={formData.backendProvider}
                      onChange={(e) =>
                        updateForm("backendProvider", e.target.value)
                      }
                      placeholder="e.g. Driivz, GreenFlux"
                    />
                  </div>
                </div>
                <div className="grid gap-2 mt-4">
                  <Label>OCPI Endpoint URL (Optional)</Label>
                  <Input
                    value={formData.ocpiEndpointUrl}
                    onChange={(e) =>
                      updateForm("ocpiEndpointUrl", e.target.value)
                    }
                    placeholder="https://api.acme.com/ocpi/cpo/2.2.1"
                  />
                </div>
                <div className="grid gap-2">
                  <Label>OCPP Server URL (Optional)</Label>
                  <Input
                    value={formData.ocppServerUrl}
                    onChange={(e) =>
                      updateForm("ocppServerUrl", e.target.value)
                    }
                    placeholder="wss://ocpp.acme.com/steve"
                  />
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6 animate-in slide-in-from-right-4">
              <h3 className="text-xl font-semibold">Declaration</h3>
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
                  <p className="text-sm text-muted-foreground mt-2">
                    I consent to the ChargeGo team contacting me for OCPI
                    roaming or OCPP hardware integration.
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

          {currentStep < 3 ? (
            <Button onClick={() => setCurrentStep((p) => p + 1)}>
              Next Step
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={isSubmitting}
                onClick={() => handleSubmit(true)}
              >
                Save draft
              </Button>
              <Button
                onClick={() => handleSubmit(false)}
                disabled={!formData.declarationAgreed || isSubmitting}
              >
                {isSubmitting && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                Submit Request
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
