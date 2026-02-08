import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  User,
  Mail,
  Phone,
  Shield,
  Hospital,
  Briefcase,
  Edit2,
  Users,
  CalendarDays,
  LogOut,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { apiFetch } from '@/lib/api';

interface DoctorProfileData {
  name: string;
  email: string;
  phone: string;
  specialty: string;
  qualification: string;
  experience: string;
  hospital: string;
  location: string;
}

interface DoctorStats {
  totalPatients: number;
  ongoingPatients: number;
  appointmentsToday: number;
}

const emptyProfile: DoctorProfileData = {
  name: '',
  email: '',
  phone: '',
  specialty: '',
  qualification: '',
  experience: '',
  hospital: '',
  location: '',
};

export default function DoctorProfile() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [doctorData, setDoctorData] = useState<DoctorProfileData>(emptyProfile);
  const [stats, setStats] = useState<DoctorStats>({
    totalPatients: 0,
    ongoingPatients: 0,
    appointmentsToday: 0,
  });

  useEffect(() => {
    const fetchDoctorProfile = async () => {
      if (!user?.id || user.role !== 'doctor') return;

      try {
        setLoading(true);
        const data = await apiFetch<{
          success: boolean;
          doctor: Partial<DoctorProfileData>;
          stats?: Partial<DoctorStats>;
        }>(`/api/auth/doctor/profile/${user.id}`);

        const doctor = data.doctor || {};
        setDoctorData({
          name: doctor.name || '',
          email: doctor.email || '',
          phone: doctor.phone || '',
          specialty: doctor.specialty || '',
          qualification: doctor.qualification || '',
          experience: doctor.experience || '',
          hospital: doctor.hospital || '',
          location: doctor.location || '',
        });
        setStats({
          totalPatients: data.stats?.totalPatients ?? 0,
          ongoingPatients: data.stats?.ongoingPatients ?? 0,
          appointmentsToday: data.stats?.appointmentsToday ?? 0,
        });

        if (
          (doctor.name && doctor.name !== user.name) ||
          (doctor.email && doctor.email !== user.email)
        ) {
          updateUser({
            name: doctor.name || user.name,
            email: doctor.email || user.email,
          });
        }
      } catch (error: any) {
        toast({
          title: 'Failed to load profile',
          description: error.message || 'Could not fetch doctor profile data.',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDoctorProfile();
  }, [user?.id, user?.role, user?.name, user?.email, updateUser, toast]);

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold">Doctor Profile</h1>
          <p className="text-muted-foreground">
            {loading ? 'Loading your profile...' : 'Manage your professional information'}
          </p>
        </div>

        {/* Profile Card */}
        <Card className="overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-primary/20 via-primary/10 to-accent/20" />
          <CardContent className="relative pt-0">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12">
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-4 border-background bg-primary/10">
                <User className="h-10 w-10 text-primary" />
              </div>

              <div className="flex-1 pb-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold">{doctorData.name || user?.name}</h2>
                  <Badge variant="secondary">Doctor</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {doctorData.email || user?.email}
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="gap-2 rounded-xl"
                onClick={() => navigate('/doctor/profile/edit')}
              >
                <Edit2 className="h-4 w-4" />
                Edit Profile
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Info Sections */}
        <div className="grid gap-6 lg:grid-cols-2">

          {/* Professional Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Professional Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Specialization" value={doctorData.specialty} />
              <Field label="Qualification" value={doctorData.qualification} />
              <Field label="Experience" value={doctorData.experience} />
              <Field label="Hospital / Clinic" value={doctorData.hospital} />
            </CardContent>
          </Card>

          {/* Contact Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Mail className="h-5 w-5 text-primary" />
                Contact Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ContactItem icon={Mail} label="Email" value={doctorData.email || user?.email || ''} />
              <ContactItem icon={Phone} label="Phone" value={doctorData.phone} />
              <ContactItem icon={Hospital} label="Location" value={doctorData.location} />
            </CardContent>
          </Card>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard icon={Users} label="Total Patients" value={stats.totalPatients} />
          <StatCard icon={Briefcase} label="Ongoing Patients" value={stats.ongoingPatients} />
          <StatCard icon={CalendarDays} label="Appointments Today" value={stats.appointmentsToday} />
        </div>

        {/* Logout */}
        <Card>
          <CardContent className="p-4">
            <Button
              variant="ghost"
              className="w-full justify-start gap-3 text-destructive"
              onClick={() => {
                logout();
                navigate('/login');
              }}
            >
              <LogOut className="h-5 w-5" />
              Logout
            </Button>
          </CardContent>
        </Card>

      </div>
    </DashboardLayout>
  );
}

/* ---------------- SMALL COMPONENTS ---------------- */

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input value={value} readOnly className="bg-muted/50 rounded-xl" />
    </div>
  );
}

function ContactItem({
  icon: Icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-accent/30 p-4">
      <Icon className="h-5 w-5 text-primary" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: number;
}) {
  return (
    <Card>
      <CardContent className="p-4 flex items-center gap-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
          <Icon className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-lg font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
