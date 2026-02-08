import { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Calendar, Image, Smile, Edit, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { apiFetch } from '@/lib/api';

type Mood = 'happy' | 'calm' | 'tired' | 'sad';

interface DiaryEntry {
  _id?: string;
  patientId?: string;
  entryDate: string;
  text: string;
  mood?: Mood | '';
  photos: string[];
}

const moodOptions: Mood[] = ['happy', 'calm', 'tired', 'sad'];

const emptyEntry: Omit<DiaryEntry, 'entryDate'> = {
  text: '',
  mood: '',
  photos: [],
};

const getLocalToday = () => {
  const now = new Date();
  const tzOffsetMs = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - tzOffsetMs).toISOString().slice(0, 10);
};

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read selected image'));
    reader.readAsDataURL(file);
  });

export default function Diary() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [selectedDate, setSelectedDate] = useState(getLocalToday());
  const [loadingEntry, setLoadingEntry] = useState(false);
  const [saving, setSaving] = useState(false);
  const [entry, setEntry] = useState<Omit<DiaryEntry, 'entryDate'>>(emptyEntry);
  const [savedEntry, setSavedEntry] = useState<DiaryEntry | null>(null);

  const loadEntry = async (date: string) => {
    if (!user?.id || user.role !== 'patient') return;

    try {
      setLoadingEntry(true);
      const data = await apiFetch<{
        success: boolean;
        entry: DiaryEntry | null;
      }>(`/api/auth/patient/diary/${user.id}/${date}`);

      if (data.entry) {
        const normalized: DiaryEntry = {
          ...data.entry,
          photos: Array.isArray(data.entry.photos) ? data.entry.photos : [],
          text: data.entry.text || '',
          mood: (data.entry.mood as Mood | '') || '',
          entryDate: data.entry.entryDate || date,
        };
        setSavedEntry(normalized);
        setEntry({
          text: normalized.text,
          mood: normalized.mood,
          photos: normalized.photos,
        });
      } else {
        setSavedEntry(null);
        setEntry(emptyEntry);
      }
    } catch (error: any) {
      toast({
        title: 'Failed to load diary',
        description: error.message || 'Could not fetch this day entry.',
        variant: 'destructive',
      });
      setSavedEntry(null);
      setEntry(emptyEntry);
    } finally {
      setLoadingEntry(false);
    }
  };

  useEffect(() => {
    loadEntry(selectedDate);
  }, [selectedDate, user?.id, user?.role]);

  const handleSave = async () => {
    if (!user?.id || user.role !== 'patient') {
      toast({
        title: 'Authentication error',
        description: 'Please login again to save diary entries.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSaving(true);
      const data = await apiFetch<{
        success: boolean;
        entry: DiaryEntry;
      }>(`/api/auth/patient/diary/${user.id}/${selectedDate}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: entry.text,
          mood: entry.mood || '',
          photos: entry.photos,
        }),
      });

      const normalized: DiaryEntry = {
        ...data.entry,
        photos: Array.isArray(data.entry.photos) ? data.entry.photos : [],
        text: data.entry.text || '',
        mood: (data.entry.mood as Mood | '') || '',
        entryDate: data.entry.entryDate || selectedDate,
      };
      setSavedEntry(normalized);
      setEntry({
        text: normalized.text,
        mood: normalized.mood,
        photos: normalized.photos,
      });

      toast({
        title: 'Diary saved',
        description: `Your entry for ${selectedDate} has been saved.`,
      });
    } catch (error: any) {
      toast({
        title: 'Save failed',
        description: error.message || 'Could not save diary entry.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (files: FileList | null) => {
    if (!files?.length) return;

    try {
      const urls = await Promise.all(Array.from(files).map(readFileAsDataUrl));
      setEntry((prev) => ({
        ...prev,
        photos: [...prev.photos, ...urls].slice(0, 8),
      }));
    } catch (error: any) {
      toast({
        title: 'Image upload failed',
        description: error.message || 'Could not add image.',
        variant: 'destructive',
      });
    }
  };

  const removePhoto = (index: number) => {
    setEntry((prev) => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== index),
    }));
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold">My Pregnancy Diary</h1>
          <p className="text-muted-foreground">
            A safe space to write, reflect, and remember
          </p>
        </div>

        <Card>
          <CardContent className="flex items-center gap-3 pt-6">
            <Calendar className="h-5 w-5 text-primary" />
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-fit"
            />
          </CardContent>
        </Card>

        {savedEntry && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Edit className="h-5 w-5 text-primary" />
                Your Story for {selectedDate}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {savedEntry.mood && (
                <p className="text-sm">
                  Mood: <span className="capitalize">{savedEntry.mood}</span>
                </p>
              )}
              <p className="whitespace-pre-line text-muted-foreground">
                {savedEntry.text}
              </p>
              {savedEntry.photos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {savedEntry.photos.map((photo, index) => (
                    <img
                      key={`${savedEntry.entryDate}-saved-${index}`}
                      src={photo}
                      alt={`Diary saved ${index + 1}`}
                      className="rounded-xl h-28 w-full object-cover"
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>How was your day, mom?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              {moodOptions.map((m) => (
                <Button
                  key={m}
                  variant={entry.mood === m ? 'default' : 'outline'}
                  size="sm"
                  onClick={() =>
                    setEntry((prev) => ({
                      ...prev,
                      mood: prev.mood === m ? '' : m,
                    }))
                  }
                  className="capitalize"
                >
                  <Smile className="h-4 w-4 mr-1" />
                  {m}
                </Button>
              ))}
            </div>

            <Textarea
              placeholder="Write anything you feel like today..."
              value={entry.text}
              onChange={(e) =>
                setEntry((prev) => ({ ...prev, text: e.target.value }))
              }
              rows={6}
            />

            <div>
              <label className="flex items-center gap-2 cursor-pointer text-sm text-primary">
                <Image className="h-4 w-4" />
                Add image(s)
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => handleImageUpload(e.target.files)}
                />
              </label>

              {entry.photos.length > 0 && (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {entry.photos.map((photo, index) => (
                    <div key={`draft-${index}`} className="relative">
                      <img
                        src={photo}
                        alt={`Draft ${index + 1}`}
                        className="rounded-xl h-28 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        className="absolute top-1 right-1 h-6 w-6 rounded-full bg-black/60 text-white flex items-center justify-center"
                        aria-label={`Remove photo ${index + 1}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Button
              onClick={handleSave}
              className="w-full"
              disabled={saving || loadingEntry}
            >
              {saving ? 'Saving...' : `Save Story for ${selectedDate}`}
            </Button>
          </CardContent>
        </Card>

        {!loadingEntry && !savedEntry && !entry.text && entry.photos.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">
            You have not written anything for this day yet.
          </p>
        )}
      </div>
    </DashboardLayout>
  );
}
