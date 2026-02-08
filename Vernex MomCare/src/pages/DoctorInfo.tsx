import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import {
  User,
  Stethoscope,
  Phone,
  Mail,
  Clock,
  Hospital,
} from 'lucide-react';

interface PatientDoctorRefResponse {
  success: true;
  patient: {
    doctorId?: string | { _id?: string; id?: string } | null;
  };
}

interface DoctorProfileResponse {
  success: true;
  doctor: {
    _id: string;
    name?: string;
    email?: string;
    specialty?: string;
    phone?: string;
    experience?: string | number;
    hospital?: string;
    location?: string;
  };
}

const normalizeDoctorId = (doctorId: unknown): string => {
  if (!doctorId) return '';
  if (typeof doctorId === 'string') return doctorId;
  if (typeof doctorId === 'object') {
    const ref = doctorId as { _id?: string; id?: string };
    return ref._id || ref.id || '';
  }
  return '';
};

export default function DoctorInfo() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [doctor, setDoctor] = useState<DoctorProfileResponse['doctor'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDoctorInfo = async () => {
      if (!user?.id || user.role !== 'patient') {
        setError('Doctor details are available for patient accounts only.');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError('');

        const patientData = await apiFetch<PatientDoctorRefResponse>(`/api/auth/patient/${user.id}`);
        const doctorId = normalizeDoctorId(patientData.patient?.doctorId);
        if (!doctorId) {
          throw new Error('No assigned doctor found for this patient.');
        }

        const doctorData = await apiFetch<DoctorProfileResponse>(`/api/auth/doctor/profile/${doctorId}`);
        setDoctor(doctorData.doctor);
      } catch (err: any) {
        setError(err.message || 'Failed to load doctor details');
        setDoctor(null);
      } finally {
        setIsLoading(false);
      }
    };

    void loadDoctorInfo();
  }, [user?.id, user?.role]);

  const doctorName = doctor?.name || 'Assigned Doctor';
  const specialty = doctor?.specialty || 'Specialty not provided';
  const experience =
    doctor?.experience && String(doctor.experience).trim()
      ? `${doctor.experience} experience`
      : 'Experience not provided';
  const hospital = doctor?.hospital || 'Hospital not provided';
  const location = doctor?.location || 'Location not provided';
  const phone = doctor?.phone || 'Phone not provided';
  const email = doctor?.email || 'Email not provided';
  const canCall = Boolean(doctor?.phone && doctor.phone.trim());
  const phoneHref = canCall ? `tel:${doctor!.phone!.replace(/[^\d+]/g, '')}` : '';

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Doctor Information</h1>
          <p className="text-muted-foreground">View details of your assigned doctor</p>
        </div>

        {isLoading && (
          <Card>
            <CardContent className="pt-6 text-sm text-muted-foreground">Loading doctor details...</CardContent>
          </Card>
        )}

        {!isLoading && error && (
          <Card>
            <CardContent className="pt-6 text-sm text-destructive">{error}</CardContent>
          </Card>
        )}

        {!isLoading && !error && doctor && (
          <>
            <Card>
              <CardContent className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pt-6">
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-primary/10">
                  <User className="h-12 w-12 text-primary" />
                </div>

                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-semibold">{doctorName}</h2>
                    <Badge variant="secondary">Assigned Doctor</Badge>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Stethoscope className="h-4 w-4" />
                    {specialty}
                  </div>

                  <p className="text-sm text-muted-foreground">{experience}</p>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Phone className="h-5 w-5 text-primary" />
                    Contact Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{phone}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{email}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Hospital className="h-5 w-5 text-primary" />
                    Hospital & Availability
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Hospital className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{hospital}</span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    {location}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardContent className="flex flex-col sm:flex-row gap-4 pt-6">
                <Button
                  className="flex-1"
                  disabled={!canCall}
                  onClick={() => {
                    if (phoneHref) window.location.href = phoneHref;
                  }}
                >
                  Call Doctor
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => navigate('/chat')}>
                  Message Doctor
                </Button>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
