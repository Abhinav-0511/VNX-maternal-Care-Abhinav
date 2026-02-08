import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

type EditForm = {
  fullName: string;
  email: string;
  age: string;
  phone: string;
  husbandName: string;
  pregnancyStartDate: string;
  expectedDueDate: string;
  assignedDoctorName: string;
};

const DAY_MS = 1000 * 60 * 60 * 24;
const GESTATION_DAYS = 280;

const toDateInput = (value?: string | Date) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
};

export default function EditProfile() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<EditForm>({
    fullName: '',
    email: '',
    age: '',
    phone: '',
    husbandName: '',
    pregnancyStartDate: '',
    expectedDueDate: '',
    assignedDoctorName: '',
  });

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.id || user.role !== 'patient') {
        setLoading(false);
        return;
      }

      try {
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
          throw new Error(data?.message || 'Failed to load profile');
        }

        const patient = data.patient;
        const pregnancyStartDate = toDateInput(patient.pregnancyStartDate);
        const expectedDueDate = patient.dueDate
          ? toDateInput(patient.dueDate)
          : pregnancyStartDate
            ? toDateInput(new Date(new Date(pregnancyStartDate).getTime() + GESTATION_DAYS * DAY_MS))
            : '';

        setForm({
          fullName: patient.name ?? '',
          email: patient.email ?? '',
          age: String(patient.age ?? ''),
          phone: patient.contactPhone ?? '',
          husbandName: patient.husbandName ?? '',
          pregnancyStartDate,
          expectedDueDate,
          assignedDoctorName:
            patient.assignedDoctorName ||
            (patient.doctorId && typeof patient.doctorId === 'object' ? patient.doctorId.name : '') ||
            '',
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

    fetchProfile();
  }, [user, toast]);

  const computedDueDate = useMemo(() => {
    if (!form.pregnancyStartDate) return '';
    const date = new Date(form.pregnancyStartDate);
    if (Number.isNaN(date.getTime())) return '';
    return toDateInput(new Date(date.getTime() + GESTATION_DAYS * DAY_MS));
  }, [form.pregnancyStartDate]);

  const handleChange = (key: keyof EditForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    if (!user?.id || user.role !== 'patient') return;

    if (!form.fullName.trim() || !form.email.trim() || !form.pregnancyStartDate) {
      toast({
        title: 'Missing required fields',
        description: 'Full name, email, and pregnancy start date are required.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSaving(true);
      const res = await fetch(`http://localhost:4000/api/auth/patient/${user.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: form.fullName.trim(),
          email: form.email.trim(),
          age: Number(form.age) || 0,
          contactPhone: form.phone.trim(),
          husbandName: form.husbandName.trim(),
          pregnancyStartDate: form.pregnancyStartDate,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Failed to save profile');
      }

      toast({
        title: 'Profile updated',
        description: 'Your profile details were saved successfully.',
      });
      navigate('/profile');
    } catch (error: any) {
      toast({
        title: 'Update failed',
        description: error.message || 'Failed to save profile changes.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl space-y-6">
        <h1 className="text-2xl font-bold">Edit Profile</h1>

        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Full Name</Label>
              <Input
                value={form.fullName}
                onChange={(e) => handleChange('fullName', e.target.value)}
                disabled={loading || saving}
              />
            </div>

            <div>
              <Label>Email</Label>
              <Input
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
                disabled={loading || saving}
              />
            </div>

            <div>
              <Label>Age</Label>
              <Input
                value={form.age}
                onChange={(e) => handleChange('age', e.target.value)}
                disabled={loading || saving}
              />
            </div>

            <div>
              <Label>Phone</Label>
              <Input
                value={form.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                disabled={loading || saving}
              />
            </div>

            <div>
              <Label>Husband&apos;s Name</Label>
              <Input
                value={form.husbandName}
                onChange={(e) => handleChange('husbandName', e.target.value)}
                disabled={loading || saving}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pregnancy Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Pregnancy Start Date</Label>
              <Input
                type="date"
                value={form.pregnancyStartDate}
                onChange={(e) => handleChange('pregnancyStartDate', e.target.value)}
                disabled={loading || saving}
              />
            </div>

            <div>
              <Label>Expected Due Date</Label>
              <Input type="date" value={computedDueDate || form.expectedDueDate} disabled />
            </div>

            <div>
              <Label>Assigned Doctor</Label>
              <Input value={form.assignedDoctorName || '-'} disabled />
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button onClick={handleSave} disabled={loading || saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
          <Button variant="outline" onClick={() => navigate('/profile')} disabled={saving}>
            Cancel
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
}
