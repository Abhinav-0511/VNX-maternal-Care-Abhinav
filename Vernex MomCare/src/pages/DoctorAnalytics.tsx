import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users } from "lucide-react";

interface DoctorPatient {
  id: string;
  name: string;
  week: number;
  risk: "normal" | "attention" | "high";
}

const mockPatients: DoctorPatient[] = [
  { id: "p1", name: "Emily Johnson", week: 24, risk: "normal" },
  { id: "p2", name: "Sophia Williams", week: 32, risk: "attention" },
  { id: "p3", name: "Olivia Brown", week: 18, risk: "high" },
];

export default function DoctorAnalytics() {
  const navigate = useNavigate();

  const getRiskStyles = (risk: DoctorPatient["risk"]) => {
    switch (risk) {
      case "normal":
        return "bg-success/10 text-success";
      case "attention":
        return "bg-warning/10 text-warning";
      case "high":
        return "bg-destructive/10 text-destructive";
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold">Patient Analytics</h1>
          <p className="text-muted-foreground">
            Select a patient to view detailed health analytics
          </p>
        </div>

        {/* Patient Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mockPatients.map((patient) => (
            <Card
              key={patient.id}
              onClick={() => navigate(`/doctor/analytics/${patient.id}`)}
              className="
                cursor-pointer
                border
                transition
                hover:border-primary
                hover:shadow-md
              "
            >
              <CardContent className="space-y-4 pt-6">

                {/* Top Row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold leading-none">
                        {patient.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Ongoing Patient
                      </p>
                    </div>
                  </div>

                  <Badge className={getRiskStyles(patient.risk)}>
                    {patient.risk}
                  </Badge>
                </div>

                {/* Pregnancy Info */}
                <div className="rounded-lg bg-muted/40 px-4 py-3">
                  <p className="text-sm text-muted-foreground">
                    Pregnancy Week
                  </p>
                  <p className="text-lg font-semibold">
                    Week {patient.week}
                  </p>
                </div>

              </CardContent>
            </Card>
          ))}
        </div>

      </div>
    </DashboardLayout>
  );
}
