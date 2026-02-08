import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { User, Mail, Phone, Heart, Shield, Edit2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

type PatientProfile = {
  age: number;
  contactPhone: string;
  husbandName?: string;
  pregnancyStartDate?: string;
  dueDate?: string;
  gestationalWeek: number;
  assignedDoctorName?: string;
  doctorId?: string;
};

const DAY_MS = 1000 * 60 * 60 * 24;
const GESTATION_DAYS = 280;

const parseDateSafe = (value?: string) => {
  if (!value) return null;

  const direct = new Date(value);
  if (!Number.isNaN(direct.getTime())) return direct;

  const ddmmyyyyMatch = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (ddmmyyyyMatch) {
    const [, dd, mm, yyyy] = ddmmyyyyMatch;
    const parsed = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  return null;
};

const normalizeDoctorId = (doctorId: any): string => {
  if (!doctorId) return '';
  if (typeof doctorId === 'string') return doctorId;
  if (typeof doctorId === 'object') {
    if (doctorId._id) return String(doctorId._id);
    if (doctorId.id) return String(doctorId.id);
    return String(doctorId);
  }
  return String(doctorId);
};

export default function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const isDoctor = user?.role === 'doctor';

  const [loading, setLoading] = useState(false);
  const [patientData, setPatientData] = useState<PatientProfile | null>(null);

  useEffect(() => {
    const fetchPatientProfile = async () => {
      if (!user?.id || user.role !== 'patient') return;

      try {
        setLoading(true);
        const res = await fetch(`http://localhost:4000/api/auth/patient/${user.id}`);
        const contentType = res.headers.get('content-type') || '';
        const rawBody = await res.text();

        if (!contentType.includes('application/json')) {
          throw new Error(
            `Invalid API response (${res.status}). Expected JSON from backend at /api/auth/patient/${user.id}.`
          );
        }

        const data = rawBody ? JSON.parse(rawBody) : null;
        if (!res.ok || !data?.success || !data?.patient) {
          throw new Error(data?.message || 'Failed to load patient profile');
        }

        const patient = data.patient;
        setPatientData({
          age: Number(patient.age) || 0,
          contactPhone: patient.contactPhone ?? '',
          husbandName: patient.husbandName ?? '',
          pregnancyStartDate: patient.pregnancyStartDate,
          dueDate: patient.dueDate,
          gestationalWeek: Number(patient.gestationalWeek) || 0,
          assignedDoctorName:
            patient.assignedDoctorName ||
            (patient.doctorId && typeof patient.doctorId === 'object' ? patient.doctorId.name : ''),
          doctorId: normalizeDoctorId(patient.doctorId),
        });
      } catch (error: any) {
        toast({
          title: 'Error',
          description: error.message || 'Failed to load profile',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchPatientProfile();
  }, [user, toast]);

  useEffect(() => {
    const fetchDoctorNameFallback = async () => {
      if (!user?.id || user.role !== 'patient') return;
      if (!patientData?.doctorId || patientData?.assignedDoctorName) return;

      try {
        const res = await fetch(`http://localhost:4000/api/auth/doctor/basic/${patientData.doctorId}`);
        const data = await res.json();
        if (!res.ok || !data?.success || !data?.doctor?.name) return;

        setPatientData((prev) =>
          prev
            ? {
                ...prev,
                assignedDoctorName: data.doctor.name,
              }
            : prev
        );
      } catch {
        // Keep silent; field will stay '-' if lookup fails.
      }
    };

    fetchDoctorNameFallback();
  }, [user, patientData?.doctorId, patientData?.assignedDoctorName]);

  const startDate = parseDateSafe(patientData?.pregnancyStartDate);
  const apiDueDate = parseDateSafe(patientData?.dueDate);

  const elapsedDays = startDate
    ? Math.max(0, Math.floor((Date.now() - startDate.getTime()) / DAY_MS))
    : 0;

  const computedWeek = Math.min(40, Math.floor(elapsedDays / 7) + 1);
  const effectiveWeek = startDate
    ? computedWeek
    : Math.min(40, Math.max(1, patientData?.gestationalWeek || 1));

  const computedDueDate = startDate
    ? new Date(startDate.getTime() + GESTATION_DAYS * DAY_MS)
    : null;

  const effectiveDueDate = apiDueDate || computedDueDate;

  const pregnancyStartDateLabel = startDate ? startDate.toLocaleDateString() : '-';
  const dueDateLabel = effectiveDueDate ? effectiveDueDate.toLocaleDateString() : '-';

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Profile</h1>
          <p className="text-muted-foreground">
            {isDoctor ? 'Manage your doctor profile' : 'View your pregnancy profile'}
          </p>
        </div>

        <Card className="overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-primary/20 via-primary/10 to-accent/20" />
          <CardContent className="relative pt-0">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12">
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-background bg-primary/10">
                <User className="h-10 w-10 text-primary" />
              </div>
              <div className="flex-1 pb-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold">{user?.name}</h2>
                  <Badge variant="secondary" className="capitalize">
                    {user?.role}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="gap-2 rounded-xl"
                onClick={() => navigate('/profile/edit')}
              >
                <Edit2 className="h-4 w-4" />
                Edit Profile
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Full Name</Label>
                <Input value={user?.name || ''} readOnly className="bg-muted/50 rounded-xl" />
              </div>

              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Email Address</Label>
                <Input value={user?.email || ''} readOnly className="bg-muted/50 rounded-xl" />
              </div>

              {!isDoctor && (
                <>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Age</Label>
                    <Input
                      value={loading ? 'Loading...' : String(patientData?.age ?? '-')}
                      readOnly
                      className="bg-muted/50 rounded-xl"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Phone Number</Label>
                    <Input
                      value={loading ? 'Loading...' : patientData?.contactPhone || '-'}
                      readOnly
                      className="bg-muted/50 rounded-xl"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Husband&apos;s Name</Label>
                    <Input
                      value={loading ? 'Loading...' : patientData?.husbandName || '-'}
                      readOnly
                      className="bg-muted/50 rounded-xl"
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                {isDoctor ? (
                  <>
                    <Shield className="h-5 w-5 text-primary" />
                    Professional Information
                  </>
                ) : (
                  <>
                    <Heart className="h-5 w-5 text-primary" />
                    Pregnancy Details
                  </>
                )}
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4">
              {!isDoctor && (
                <>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Pregnancy Start Date</Label>
                    <Input
                      value={loading ? 'Loading...' : pregnancyStartDateLabel}
                      readOnly
                      className="bg-muted/50 rounded-xl"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Expected Due Date</Label>
                    <Input
                      value={loading ? 'Loading...' : dueDateLabel}
                      readOnly
                      className="bg-muted/50 rounded-xl"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Current Week</Label>
                    <Input
                      value={loading ? 'Loading...' : `Week ${effectiveWeek} of 40`}
                      readOnly
                      className="bg-muted/50 rounded-xl"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Assigned Doctor</Label>
                    <Input
                      value={loading ? 'Loading...' : patientData?.assignedDoctorName || '-'}
                      readOnly
                      className="bg-muted/50 rounded-xl"
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              Contact Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl bg-accent/30 p-4">
                <Mail className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="text-sm font-medium">{user?.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-accent/30 p-4">
                <Phone className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <p className="text-sm font-medium">
                    {loading ? 'Loading...' : patientData?.contactPhone || '-'}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
