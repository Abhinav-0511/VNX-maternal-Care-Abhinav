import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { apiFetch } from '@/lib/api';
import {
  User,
  Mail,
  Phone,
  Shield,
  Hospital,
  MapPin,
  ArrowLeft,
  Save,
} from 'lucide-react';

const emptyDoctorProfile = {
  name: '',
  email: '',
  phone: '',
  specialty: '',
  qualification: '',
  experience: '',
  hospital: '',
  location: '',
};

export default function DoctorEditProfile() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [form, setForm] = useState(emptyDoctorProfile);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleChange = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
    const fetchDoctorProfile = async () => {
      if (!user?.id || user.role !== 'doctor') return;

      try {
        setLoading(true);
        const data = await apiFetch<{
          success: boolean;
          doctor: Partial<typeof emptyDoctorProfile>;
        }>(`/api/auth/doctor/profile/${user.id}`);

        const doctor = data.doctor || {};
        setForm({
          name: doctor.name || '',
          email: doctor.email || '',
          phone: doctor.phone || '',
          specialty: doctor.specialty || '',
          qualification: doctor.qualification || '',
          experience: doctor.experience || '',
          hospital: doctor.hospital || '',
          location: doctor.location || '',
        });
      } catch (error: any) {
        toast({
          title: 'Failed to load profile',
          description: error.message || 'Could not fetch profile details.',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchDoctorProfile();
  }, [user?.id, user?.role, toast]);

  const handleSave = async () => {
    if (!user?.id || user.role !== 'doctor') {
      toast({
        title: 'Authentication error',
        description: 'Doctor session is missing. Please login again.',
        variant: 'destructive',
      });
      return;
    }

    if (!form.name.trim() || !form.email.trim()) {
      toast({
        title: 'Missing required fields',
        description: 'Name and email are required.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSaving(true);
      await apiFetch<{ success: boolean }>(`/api/auth/doctor/profile/${user.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(form),
      });

      updateUser({
        name: form.name.trim(),
        email: form.email.trim(),
      });

      toast({
        title: 'Profile updated',
        description: 'Doctor profile saved successfully.',
      });
      navigate('/doctor/profile');
    } catch (error: any) {
      toast({
        title: 'Failed to update profile',
        description: error.message || 'Could not save profile changes.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl space-y-6">

        {/* Back */}
        <Button
          variant="ghost"
          className="gap-2"
          onClick={() => navigate('/doctor/profile')}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Profile
        </Button>

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold">Edit Doctor Profile</h1>
          <p className="text-muted-foreground">
            {loading ? 'Loading profile details...' : 'Update your professional information'}
          </p>
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">

            <Field
              icon={User}
              label="Full Name"
              value={form.name}
              onChange={(v) => handleChange('name', v)}
            />

            <Field
              icon={Mail}
              label="Email"
              value={form.email}
              onChange={(v) => handleChange('email', v)}
            />

            <Field
              icon={Phone}
              label="Phone Number"
              value={form.phone}
              onChange={(v) => handleChange('phone', v)}
            />

            <Field
              icon={Shield}
              label="Specialization"
              value={form.specialty}
              onChange={(v) => handleChange('specialty', v)}
            />

            <Field
              label="Qualification"
              value={form.qualification}
              onChange={(v) => handleChange('qualification', v)}
            />

            <Field
              label="Experience"
              value={form.experience}
              onChange={(v) => handleChange('experience', v)}
            />

            <Field
              icon={Hospital}
              label="Hospital / Clinic"
              value={form.hospital}
              onChange={(v) => handleChange('hospital', v)}
            />

            <Field
              icon={MapPin}
              label="Location"
              value={form.location}
              onChange={(v) => handleChange('location', v)}
            />

          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => navigate('/doctor/profile')}
          >
            Cancel
          </Button>
          <Button className="gap-2" onClick={handleSave} disabled={loading || saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>

      </div>
    </DashboardLayout>
  );
}

function Field({
  label,
  value,
  onChange,
  icon: Icon,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  icon?: any;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className="relative">
        {Icon && (
          <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        )}
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`rounded-xl ${Icon ? 'pl-9' : ''}`}
        />
      </div>
    </div>
  );
}
