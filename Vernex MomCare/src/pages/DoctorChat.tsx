import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

interface DoctorChatPatient {
  id: string;
  name: string;
  lastMessage: string;
  time: string;
  ongoing: boolean;
  unreadCount: number;
}

interface DoctorChatListResponse {
  success: true;
  totalUnreadCount: number;
  chats: Array<{
    patientId: string;
    patientName: string;
    ongoing: boolean;
    unreadCount: number;
    lastMessage: {
      _id: string;
      content: string;
      senderRole: 'doctor' | 'patient';
      createdAt: string;
    } | null;
    lastMessageAt: string | null;
  }>;
}

const formatRelativeTime = (dateString: string | null): string => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffMinutes = Math.round(diffMs / (1000 * 60));

  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

  if (Math.abs(diffMinutes) < 60) return rtf.format(diffMinutes, 'minute');
  const diffHours = Math.round(diffMinutes / 60);
  if (Math.abs(diffHours) < 24) return rtf.format(diffHours, 'hour');
  const diffDays = Math.round(diffHours / 24);
  return rtf.format(diffDays, 'day');
};

export default function DoctorChat() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [chats, setChats] = useState<DoctorChatPatient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadChats = async () => {
      if (!user?.id) return;

      try {
        setIsLoading(true);
        setError('');
        const data = await apiFetch<DoctorChatListResponse>(`/api/auth/doctor/chat/list/${user.id}`);
        setChats(
          data.chats.map((chat) => ({
            id: chat.patientId,
            name: chat.patientName,
            lastMessage: chat.lastMessage?.content || 'No messages yet',
            time: formatRelativeTime(chat.lastMessageAt),
            ongoing: chat.ongoing,
            unreadCount: chat.unreadCount,
          }))
        );
      } catch (err: any) {
        setError(err.message || 'Failed to load chats');
      } finally {
        setIsLoading(false);
      }
    };

    void loadChats();
  }, [user?.id]);

  const handleOpenChat = (patientId: string) => {
    setChats((prev) =>
      prev.map((chat) => (chat.id === patientId ? { ...chat, unreadCount: 0 } : chat))
    );

    navigate(`/doctor/chat/${patientId}`);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold">Patient Chats</h1>
          <p className="text-muted-foreground">Communicate with your patients</p>
        </div>

        {/* Chat List */}
        <div className="space-y-3">
          {isLoading && (
            <Card>
              <CardContent className="p-4 text-sm text-muted-foreground">Loading chats...</CardContent>
            </Card>
          )}

          {!isLoading && error && (
            <Card>
              <CardContent className="p-4 text-sm text-destructive">{error}</CardContent>
            </Card>
          )}

          {!isLoading && !error && chats.length === 0 && (
            <Card>
              <CardContent className="p-4 text-sm text-muted-foreground">
                No patient chats yet.
              </CardContent>
            </Card>
          )}

          {chats.map((patient) => (
            <Card
              key={patient.id}
              onClick={() => handleOpenChat(patient.id)}
              className="cursor-pointer transition hover:shadow-md hover:border-primary"
            >
              <CardContent className="flex items-center justify-between p-4">
                {/* Left */}
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <Users className="h-5 w-5 text-primary" />
                  </div>

                  <div>
                    <p className="font-medium leading-none">{patient.name}</p>
                    <p className="text-sm text-muted-foreground line-clamp-1 mt-1">
                      {patient.lastMessage}
                    </p>
                  </div>
                </div>

                {/* Right */}
                <div className="flex flex-col items-end gap-2">
                  <span className="text-xs text-muted-foreground">{patient.time}</span>

                  <div className="flex items-center gap-2">
                    <Badge variant={patient.ongoing ? 'secondary' : 'outline'}>
                      {patient.ongoing ? 'Ongoing' : 'Not Ongoing'}
                    </Badge>

                    {patient.unreadCount > 0 && (
                      <span
                        className="
                        flex h-5 min-w-[20px] items-center justify-center
                        rounded-full bg-primary px-1.5
                        text-[11px] font-medium text-primary-foreground
                      "
                      >
                        {patient.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
