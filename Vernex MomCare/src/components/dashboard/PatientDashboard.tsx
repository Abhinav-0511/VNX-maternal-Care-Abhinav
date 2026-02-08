import { useEffect, useState } from 'react';
import { Baby, Calendar, Heart, Bell, Sparkles } from 'lucide-react';
import { StatCard } from '@/components/ui/stat-card';
import { getBabyDevelopment } from '@/data/mockData';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { Patient } from '@/types';
import { useToast } from '@/hooks/use-toast';

const DAY_MS = 1000 * 60 * 60 * 24;
const GESTATION_DAYS = 280;

const getBabySizeComparison = (week: number) => {
  if (week <= 4) return { icon: '🌱', label: 'poppy seed', length: '~0.1 cm long' };
  if (week <= 8) return { icon: '🫐', label: 'raspberry', length: '~1.6 cm long' };
  if (week <= 12) return { icon: '🍋', label: 'lime', length: '~5.4 cm long' };
  if (week <= 16) return { icon: '🥑', label: 'avocado', length: '~11.6 cm long' };
  if (week <= 20) return { icon: '🍌', label: 'banana', length: '~16.4 cm long' };
  if (week <= 24) return { icon: '🌽', label: 'ear of corn', length: '~30 cm long' };
  if (week <= 28) return { icon: '🍆', label: 'eggplant', length: '~37 cm long' };
  if (week <= 32) return { icon: '🍍', label: 'pineapple', length: '~42 cm long' };
  if (week <= 36) return { icon: '🥬', label: 'romaine lettuce', length: '~47 cm long' };
  return { icon: '🍉', label: 'small watermelon', length: '~50 cm long' };
};

const getWeeklyHighlights = (week: number): string[] => {
  if (week <= 12) {
    return [
      'Major organs and neural pathways are developing rapidly',
      'Tiny fingers and toes are now forming clearly',
      'Early heartbeat and movement patterns are established',
    ];
  }

  if (week <= 27) {
    return [
      'Baby can hear your voice and respond to sounds',
      'Sleep-wake cycles are becoming more regular',
      'Lung and brain development are accelerating each week',
    ];
  }

  return [
    'Lungs continue maturing for life outside the womb',
    'Fat stores build to support temperature regulation',
    'Baby is practicing breathing and stronger movements',
  ];
};

const mapApiPatientToUi = (patient: any): Patient => ({
  id: patient._id,
  name: patient.name,
  email: patient.email,
  age: patient.age ?? 0,
  pregnancyStartDate: patient.pregnancyStartDate
    ? new Date(patient.pregnancyStartDate)
    : patient.createdAt
      ? new Date(patient.createdAt)
      : new Date(),
  gestationalWeek: Number(patient.gestationalWeek) || 0,
  contactPhone: patient.contactPhone ?? '',
  medicalNotes: patient.medicalNotes ?? '',
  riskStatus: patient.riskStatus ?? 'normal',
  doctorId: patient.doctorId,
  expectedDueDate: patient.dueDate ? new Date(patient.dueDate) : undefined,
  createdAt: patient.createdAt ? new Date(patient.createdAt) : new Date(),
});

export function PatientDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(() => Date.now());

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

        if (!res.ok || !data?.success) {
          throw new Error(data?.message || 'Failed to load patient profile');
        }

        setPatient(mapApiPatientToUi(data.patient));
      } catch (error: any) {
        console.error(error);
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
    const intervalId = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  if (loading) {
    return <p className="text-muted-foreground">Loading your dashboard...</p>;
  }

  if (!patient) {
    return <p className="text-muted-foreground">Patient profile not found.</p>;
  }

  const pregnancyStartMs = new Date(patient.pregnancyStartDate).getTime();
  const hasValidStartDate = Number.isFinite(pregnancyStartMs);
  const baseGestationalWeek = Math.min(40, Math.max(1, patient.gestationalWeek || 1));

  const elapsedDays = hasValidStartDate
    ? Math.max(0, Math.floor((now - pregnancyStartMs) / DAY_MS))
    : (baseGestationalWeek - 1) * 7;

  const gestationalWeek = hasValidStartDate
    ? Math.min(40, Math.floor(elapsedDays / 7) + 1)
    : baseGestationalWeek;

  const gestationalDay = (elapsedDays % 7) + 1;
  const progressPercent = Math.min(100, Math.max(0, (elapsedDays / GESTATION_DAYS) * 100));

  const dueDateMsFromStart = hasValidStartDate
    ? pregnancyStartMs + GESTATION_DAYS * DAY_MS
    : now + Math.max(0, GESTATION_DAYS - elapsedDays) * DAY_MS;
  const dueDateMsFromApi = patient.expectedDueDate ? new Date(patient.expectedDueDate).getTime() : NaN;
  const dueDateMs = Number.isFinite(dueDateMsFromApi) ? dueDateMsFromApi : dueDateMsFromStart;
  const dueDate = new Date(dueDateMs);

  const timeUntilDueMs = Math.max(0, dueDate.getTime() - now);
  const countdownDays = Math.floor(timeUntilDueMs / DAY_MS);
  const countdownHours = Math.floor((timeUntilDueMs % DAY_MS) / (1000 * 60 * 60));
  const countdownMinutes = Math.floor((timeUntilDueMs % (1000 * 60 * 60)) / (1000 * 60));
  const countdownSeconds = Math.floor((timeUntilDueMs % (1000 * 60)) / 1000);
  const babySize = getBabySizeComparison(gestationalWeek);
  const weeklyHighlights = getWeeklyHighlights(gestationalWeek);

  const reminders = [
    { icon: '💊', text: 'Take prenatal vitamins', time: 'Daily' },
    { icon: '🗓️', text: 'Next ultrasound appointment', time: 'Check Appointments' },
    { icon: '🏃‍♀️', text: '30 min walk completed', time: 'Today' },
    { icon: '💧', text: 'Stay hydrated - 8 glasses', time: 'Daily goal' },
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-foreground">Hello, {patient.name.split(' ')[0]}!</h1>
        <p className="text-muted-foreground">Here&apos;s your pregnancy journey at a glance</p>
      </div>

      <Card className="overflow-hidden border-none bg-gradient-to-br from-primary/10 via-primary/5 to-accent/10 animate-fade-in">
        <CardContent className="p-6">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-4 flex-1">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/20">
                  <Baby className="h-7 w-7 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Current Progress</p>
                  <p className="text-3xl font-bold text-foreground">
                    Week {gestationalWeek}, Day {gestationalDay}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Pregnancy Progress</span>
                  <span className="font-medium text-primary">{Math.round(progressPercent)}%</span>
                </div>
                <Progress value={progressPercent} className="h-3 rounded-full" />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Conception</span>
                  <span>
                    Due:{' '}
                    {dueDate.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center md:w-48">
              <div className="text-center p-6 rounded-2xl bg-background/60">
                <p className="text-4xl mb-2">{babySize.icon}</p>
                <p className="text-sm font-medium text-foreground">Size of a {babySize.label}</p>
                <p className="text-xs text-muted-foreground">{babySize.length}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Time Until Due"
          value={`${countdownDays}d ${countdownHours}h`}
          subtitle={`${countdownMinutes}m ${countdownSeconds}s`}
          icon={<Calendar className="h-6 w-6" />}
          variant="primary"
        />
        <StatCard
          title="Week Milestone"
          value={
            gestationalWeek >= 28 ? 'Third Trimester' : gestationalWeek >= 13 ? 'Second Trimester' : 'First Trimester'
          }
          subtitle={`Week ${gestationalWeek} of 40`}
          icon={<Heart className="h-6 w-6" />}
          variant="default"
        />
        <StatCard
          title="Health Score"
          value="Excellent"
          subtitle="Based on your logs"
          icon={<Sparkles className="h-6 w-6" />}
          variant="primary"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="animate-fade-in" style={{ animationDelay: '100ms' }}>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Baby className="h-5 w-5 text-primary" />
              Baby Development
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground leading-relaxed">{getBabyDevelopment(gestationalWeek)}</p>
            <div className="rounded-xl bg-accent/50 p-4">
              <p className="text-sm font-medium text-foreground mb-2">This Week&apos;s Highlights:</p>
              <ul className="space-y-1 text-sm text-muted-foreground">
                {weeklyHighlights.map((highlight) => (
                  <li key={highlight}>- {highlight}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card className="animate-fade-in" style={{ animationDelay: '200ms' }}>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bell className="h-5 w-5 text-primary" />
              Health Reminders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {reminders.map((reminder, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-xl border bg-background p-3 transition-colors hover:bg-accent/30"
                >
                  <span className="text-2xl">{reminder.icon}</span>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{reminder.text}</p>
                    <p className="text-xs text-muted-foreground">{reminder.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div
        className="rounded-2xl bg-gradient-to-r from-primary/10 to-accent/20 p-6 text-center animate-fade-in"
        style={{ animationDelay: '300ms' }}
      >
        <p className="text-lg font-medium text-foreground mb-1">You&apos;re doing great, mom!</p>
        <p className="text-sm text-muted-foreground">
          Every step of this journey matters. Your baby is growing healthy and strong.
        </p>
      </div>
    </div>
  );
}
