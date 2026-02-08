import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  AlertTriangle,
  Calendar,
  Plus,
  Search,
  Filter,
} from 'lucide-react';

import { StatCard } from '@/components/ui/stat-card';
import { PatientCard } from '@/components/ui/patient-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PatientRegistrationDialog } from './PatientRegistrationDialog';
import { PatientDetailDialog } from './PatientDetailDialog';
import { Patient } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export function DoctorDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth(); // 👈 logged in doctor
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [isRegistrationOpen, setIsRegistrationOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(false);

  /* ================= FETCH PATIENTS ================= */
  const fetchPatients = async () => {
    try {
      if (!user?.id) return; // 🔒 safety

      setLoading(true);

      const res = await fetch(
        `http://localhost:4000/api/auth/doctor/patients/${user.id}`
      );

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to load patients');
      }

      // 🔥 IMPORTANT FIX: ensure _id → id mapping
      const formattedPatients: Patient[] = data.patients.map((p: any) => ({
        id: p._id,
        name: p.name,
        email: p.email,
        age: p.age,
        gestationalWeek: p.gestationalWeek,
        riskStatus: p.riskStatus,
        medicalNotes: p.medicalNotes,
        pregnancyStartDate: p.pregnancyStartDate
          ? new Date(p.pregnancyStartDate)
          : new Date(),
        contactPhone: p.contactPhone ?? p.phone ?? '',
        doctorId: p.doctorId,
        createdAt: p.createdAt ? new Date(p.createdAt) : new Date(),
      }));

      setPatients(formattedPatients);
    } catch (error) {
      console.error(error);
      toast({
        title: 'Error',
        description: 'Failed to load patients',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchPatients();
    }
  }, [user]);

  const totalPatients = patients.length;
  const highRiskPatients = patients.filter(
    (p) => p.riskStatus === 'high-risk'
  ).length;
  const upcomingFollowups = patients.filter(
    (p) => p.riskStatus !== 'normal'
  ).length;

  const filteredPatients = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handlePatientRegistered = (newPatient: Patient) => {
    setPatients((prev) => [...prev, newPatient]);
  };

  return (
    <div className="space-y-8">

      {/* ================= HEADER ================= */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Doctor Dashboard
          </h1>
          <p className="text-muted-foreground">
            Manage your patients and monitor their pregnancy journey
          </p>
        </div>

        <Button
          onClick={() => setIsRegistrationOpen(true)}
          className="gap-2 rounded-xl"
        >
          <Plus className="h-4 w-4" />
          Register New Patient
        </Button>
      </div>

      {/* ================= STATS ================= */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

        <div
          className="cursor-pointer transition hover:shadow-md"
          onClick={() => navigate('/patients')}
        >
          <StatCard
            title="Total Patients"
            value={totalPatients}
            subtitle="Active in system"
            icon={<Users className="h-6 w-6" />}
            variant="primary"
          />
        </div>

        <div
          className="cursor-pointer transition hover:shadow-md"
          onClick={() => navigate('/patients?filter=high-risk')}
        >
          <StatCard
            title="High-Risk Patients"
            value={highRiskPatients}
            subtitle="Require close monitoring"
            icon={<AlertTriangle className="h-6 w-6" />}
            variant="danger"
          />
        </div>

        <div
          className="cursor-pointer transition hover:shadow-md"
          onClick={() => navigate('/doctor/appointments')}
        >
          <StatCard
            title="Upcoming Follow-ups"
            value={upcomingFollowups}
            subtitle="This week"
            icon={<Calendar className="h-6 w-6" />}
            variant="warning"
          />
        </div>
      </div>

      {/* ================= PATIENT MANAGEMENT ================= */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold">Your Patients</h2>

          <div className="flex gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search patients..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 rounded-xl"
              />
            </div>

            <Button
              variant="outline"
              size="icon"
              className="rounded-xl"
            >
              <Filter className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Patient Grid */}
        {loading ? (
          <p className="text-muted-foreground">Loading patients...</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPatients.map((patient) => (
              <PatientCard
                key={patient.id}
                patient={patient}
                onClick={() => setSelectedPatient(patient)}
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredPatients.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12">
            <Users className="mb-4 h-12 w-12 text-muted-foreground/50" />
            <p className="text-muted-foreground text-center">
              {searchQuery
                ? 'No patients found matching your search'
                : 'No patients registered yet'}
            </p>
            {!searchQuery && (
              <Button
                variant="link"
                className="mt-2"
                onClick={() => setIsRegistrationOpen(true)}
              >
                Register your first patient
              </Button>
            )}
          </div>
        )}
      </div>

      {/* ================= DIALOGS ================= */}
      <PatientRegistrationDialog
        open={isRegistrationOpen}
        onOpenChange={setIsRegistrationOpen}
        onPatientRegistered={handlePatientRegistered}
      />

      {selectedPatient && (
        <PatientDetailDialog
          patient={selectedPatient}
          open={!!selectedPatient}
          onOpenChange={(open) => !open && setSelectedPatient(null)}
        />
      )}
    </div>
  );
}
