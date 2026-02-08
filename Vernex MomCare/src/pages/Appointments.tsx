import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  CalendarDays,
  Clock,
  User,
  Plus,
  List,
  Calendar,
} from 'lucide-react';

/* ---------------- TYPES ---------------- */
type AppointmentStatus = 'pending' | 'approved' | 'rejected';

interface Appointment {
  id: number;
  doctor: string;
  date: string; // yyyy-mm-dd
  time: string;
  notes?: string;
  status: AppointmentStatus;
}

export default function Appointments() {
  /* ---------------- STATE ---------------- */
  const [appointments, setAppointments] = useState<Appointment[]>([
    {
      id: 1,
      doctor: 'Dr. Sarah Mitchell',
      date: '2025-03-10',
      time: '10:30 AM',
      notes: 'Routine checkup',
      status: 'approved',
    },
    {
      id: 2,
      doctor: 'Dr. Sarah Mitchell',
      date: '2025-03-15',
      time: '11:00 AM',
      status: 'pending',
    },
  ]);

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  /* -------- CALENDAR STATE -------- */
  const [currentMonth, setCurrentMonth] = useState(2); // March (0-based)
  const [currentYear, setCurrentYear] = useState(2025);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const goPrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
    setSelectedDate(null);
  };

  const goNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
    setSelectedDate(null);
  };

  /* -------- FORM STATE -------- */
  const [form, setForm] = useState({
    doctor: 'Dr. Sarah Mitchell',
    date: '',
    time: '',
    notes: '',
  });

  const availableTimes = [
    '10:00 AM',
    '10:30 AM',
    '11:00 AM',
    '12:00 PM',
    '02:00 PM',
    '03:00 PM',
  ];

  /* ---------------- HANDLERS ---------------- */
  const handleBookAppointment = () => {
    if (!form.date || !form.time) return;

    setAppointments((prev) => [
      ...prev,
      {
        id: Date.now(),
        doctor: form.doctor,
        date: form.date,
        time: form.time,
        notes: form.notes,
        status: 'pending',
      },
    ]);

    setForm({
      doctor: 'Dr. Sarah Mitchell',
      date: '',
      time: '',
      notes: '',
    });

    setOpen(false);
  };

  const appointmentsByDate = appointments.filter(
    (a) => a.date === selectedDate
  );

  return (
    <DashboardLayout>
      <div className="max-w-4xl space-y-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">Appointments</h1>
            <p className="text-muted-foreground">
              View and manage your doctor appointments
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              variant={view === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setView('list')}
              className="gap-2"
            >
              <List className="h-4 w-4" />
              List
            </Button>
            <Button
              variant={view === 'calendar' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setView('calendar')}
              className="gap-2"
            >
              <Calendar className="h-4 w-4" />
              Calendar
            </Button>
            <Button onClick={() => setOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Book
            </Button>
          </div>
        </div>

        {/* ================= LIST VIEW ================= */}
        {view === 'list' && (
          <div className="space-y-4">
            {appointments.map((appt) => (
              <Card key={appt.id}>
                <CardContent className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5">
                  <div className="space-y-1">
                    <p className="font-medium flex items-center gap-2">
                      <User className="h-4 w-4 text-primary" />
                      {appt.doctor}
                    </p>
                    <p className="text-sm text-muted-foreground flex items-center gap-2">
                      <CalendarDays className="h-4 w-4" />
                      {appt.date}
                    </p>
                    <p className="text-sm text-muted-foreground flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      {appt.time}
                    </p>
                    {appt.notes && (
                      <p className="text-xs text-muted-foreground">
                        Notes: {appt.notes}
                      </p>
                    )}
                  </div>

                  {/* STATUS BADGE */}
                  <span
                    className={`text-xs font-medium capitalize ${
                      appt.status === 'approved'
                        ? 'text-success'
                        : appt.status === 'pending'
                        ? 'text-warning'
                        : 'text-destructive'
                    }`}
                  >
                    {appt.status}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* ================= CALENDAR VIEW ================= */}
        {view === 'calendar' && (
          <Card>
            <CardContent className="p-4">
              {/* Calendar Header */}
              <div className="flex items-center justify-between mb-4">
                <Button variant="outline" size="sm" onClick={goPrevMonth}>
                  ←
                </Button>

                <p className="font-medium">
                  {monthNames[currentMonth]} {currentYear}
                </p>

                <Button variant="outline" size="sm" onClick={goNextMonth}>
                  →
                </Button>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-2 text-center text-sm">
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const day = i + 1;
                  const dateStr = `${currentYear}-${(currentMonth + 1)
                    .toString()
                    .padStart(2, '0')}-${day.toString().padStart(2, '0')}`;

                  const hasAppointment = appointments.some(
                    (a) => a.date === dateStr
                  );

                  return (
                    <button
                      key={day}
                      onClick={() => setSelectedDate(dateStr)}
                      className={`rounded-lg border p-2 ${
                        hasAppointment
                          ? 'bg-primary/10 text-primary'
                          : 'hover:bg-accent'
                      } ${
                        selectedDate === dateStr
                          ? 'ring-2 ring-primary'
                          : ''
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>

              {/* Selected Date Appointments */}
              {selectedDate && (
                <div className="mt-4 space-y-2">
                  <p className="text-sm font-medium">
                    Appointments on {selectedDate}
                  </p>

                  {appointmentsByDate.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No appointments on this day.
                    </p>
                  ) : (
                    appointmentsByDate.map((appt) => (
                      <div
                        key={appt.id}
                        className="rounded-lg bg-accent/40 p-3 text-sm flex justify-between"
                      >
                        <span>
                          {appt.time} · {appt.doctor}
                        </span>
                        <span className="capitalize text-xs">
                          {appt.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ================= BOOK APPOINTMENT MODAL ================= */}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Book New Appointment</DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Doctor</Label>
                <Input value={form.doctor} readOnly />
              </div>

              <div className="space-y-2">
                <Label>Date</Label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(e) =>
                    setForm({ ...form, date: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Available Time</Label>
                <div className="grid grid-cols-3 gap-2">
                  {availableTimes.map((time) => (
                    <Button
                      key={time}
                      type="button"
                      size="sm"
                      variant={form.time === time ? 'default' : 'outline'}
                      onClick={() => setForm({ ...form, time })}
                    >
                      {time}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Notes (optional)</Label>
                <Input
                  placeholder="Any symptoms or notes"
                  value={form.notes}
                  onChange={(e) =>
                    setForm({ ...form, notes: e.target.value })
                  }
                />
              </div>

              <Button className="w-full" onClick={handleBookAppointment}>
                Confirm Appointment
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
