import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, AlertTriangle, XCircle, ArrowRight } from "lucide-react";

type Question = {
  id: string;
  text: string;
  weight: number;
};

const questions: Question[] = [
  { id: "q1", text: "Do you own the property, or have written permission from the owner?", weight: 3 },
  { id: "q2", text: "Is there parking space available for EVs?", weight: 2 },
  { id: "q3", text: "Is mains electricity available at the site?", weight: 3 },
  { id: "q4", text: "Is there an external wall, post, or dedicated space for a charger?", weight: 1 },
  { id: "q5", text: "Is the site publicly accessible, semi-public, or private?", weight: 1 },
  { id: "q6", text: "Is the site near a highway, busy road, hotel, market, or fleet route?", weight: 1 },
  { id: "q7", text: "Is mobile/Wi-Fi coverage available near the proposed location?", weight: 1 },
  { id: "q8", text: "Do you already know your sanctioned electrical load?", weight: 1 },
];

export const EligibilityChecker = ({ onProceed }: { onProceed: () => void }) => {
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [showResult, setShowResult] = useState(false);

  const handleAnswer = (questionId: string, value: boolean) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const calculateResult = () => {
    let score = 0;
    questions.forEach((q) => {
      if (answers[q.id]) score += q.weight;
    });

    // Check critical failure (Ownership & Electricity are heavily weighted)
    if (answers["q1"] === false) return "not_ready";
    
    if (score >= 10) return "high_potential";
    if (score >= 6) return "needs_assessment";
    return "not_ready";
  };

  const handleSubmit = () => {
    setShowResult(true);
  };

  const result = showResult ? calculateResult() : null;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-bold tracking-tight mb-4">Is your site suitable for EV charging?</h2>
        <p className="text-muted-foreground">
          Find out if your property meets the preliminary requirements for a fast, guided installation process. 
          Takes just 1 minute.
        </p>
      </div>

      <Card className="glass shadow-lg">
        <CardContent className="p-6">
          {!showResult ? (
            <div className="space-y-6">
              <div className="grid md:grid-cols-2 gap-4">
                {questions.map((q, index) => (
                  <div key={q.id} className="flex flex-col justify-between space-y-3 bg-muted/20 p-4 rounded-lg border">
                    <p className="text-sm font-medium">
                      {index + 1}. {q.text}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant={answers[q.id] === true ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleAnswer(q.id, true)}
                      >
                        Yes
                      </Button>
                      <Button
                        type="button"
                        variant={answers[q.id] === false ? "destructive" : "outline"}
                        size="sm"
                        onClick={() => handleAnswer(q.id, false)}
                      >
                        No
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <Button 
                className="w-full" 
                onClick={handleSubmit}
                disabled={Object.keys(answers).length < questions.length}
              >
                Check Eligibility
              </Button>
            </div>
          ) : (
            <div className="py-6 text-center space-y-4 animate-in fade-in slide-in-from-bottom-4">
              {result === "high_potential" && (
                <>
                  <div className="mx-auto w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle2 className="h-8 w-8 text-green-500" />
                  </div>
                  <h3 className="text-xl font-bold text-green-500">High Potential</h3>
                  <p className="text-muted-foreground">Your site appears highly suitable for detailed review. Let's start the formal application.</p>
                </>
              )}
              {result === "needs_assessment" && (
                <>
                  <div className="mx-auto w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center mb-4">
                    <AlertTriangle className="h-8 w-8 text-yellow-500" />
                  </div>
                  <h3 className="text-xl font-bold text-yellow-500">Needs Assessment</h3>
                  <p className="text-muted-foreground">Your site has potential, but requires technical inspection to confirm electrical & space constraints.</p>
                </>
              )}
              {result === "not_ready" && (
                <>
                  <div className="mx-auto w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mb-4">
                    <XCircle className="h-8 w-8 text-red-500" />
                  </div>
                  <h3 className="text-xl font-bold text-red-500">Not Ready Yet</h3>
                  <p className="text-muted-foreground">Key requirements like property ownership permission or electricity supply are missing. Resolve these before applying.</p>
                </>
              )}
              
              <div className="pt-4 flex flex-col gap-2">
                <Button onClick={onProceed} className="w-full gap-2">
                  Proceed to Application <ArrowRight className="h-4 w-4" />
                </Button>
                <Button variant="ghost" onClick={() => setShowResult(false)}>
                  Re-take check
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
