import { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Send, User, Stethoscope } from 'lucide-react';
import { cn } from '@/lib/utils';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';

interface ChatMessage {
  id: string;
  sender: 'doctor' | 'patient';
  content: string;
  time: Date;
}

interface ChatMessageDto {
  _id: string;
  senderRole: 'doctor' | 'patient';
  content: string;
  createdAt: string;
}

interface DoctorChatThreadResponse {
  success: true;
  chat: {
    doctor: {
      _id: string;
      name: string;
    };
    patient: {
      _id: string;
      name: string;
      ongoing: boolean;
    };
    messages: ChatMessageDto[];
  };
}

interface SendDoctorMessageResponse {
  success: true;
  message: string;
  data: ChatMessageDto;
}

const mapMessage = (message: ChatMessageDto): ChatMessage => ({
  id: message._id,
  sender: message.senderRole,
  content: message.content,
  time: new Date(message.createdAt),
});

export default function DoctorChatRoom() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [patientName, setPatientName] = useState('Patient');
  const [patientOngoing, setPatientOngoing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const loadThread = async () => {
      if (!user?.id || !patientId) return;

      try {
        setIsLoading(true);
        setError('');
        const data = await apiFetch<DoctorChatThreadResponse>(
          `/api/auth/doctor/chat/${user.id}/${patientId}`
        );
        setPatientName(data.chat.patient.name);
        setPatientOngoing(data.chat.patient.ongoing);
        setMessages(data.chat.messages.map(mapMessage));
      } catch (err: any) {
        setError(err.message || 'Failed to load chat');
      } finally {
        setIsLoading(false);
      }
    };

    void loadThread();
  }, [patientId, user?.id]);

  const handleSend = async () => {
    const content = input.trim();
    if (!content || !user?.id || !patientId) return;

    try {
      const data = await apiFetch<SendDoctorMessageResponse>(
        `/api/auth/doctor/chat/${user.id}/${patientId}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ content }),
        }
      );
      setMessages((prev) => [...prev, mapMessage(data.data)]);
      setInput('');
    } catch (err: any) {
      setError(err.message || 'Failed to send message');
    }
  };

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-8rem)] flex flex-col">
        <div className="flex items-center gap-3 mb-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/doctor/chat')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-lg font-semibold">Patient Chat</h1>
            <div className="mt-1 flex items-center gap-2">
              <p className="text-sm text-muted-foreground">{patientName}</p>
              <Badge variant={patientOngoing ? 'secondary' : 'outline'}>
                {patientOngoing ? 'Ongoing' : 'Not Ongoing'}
              </Badge>
            </div>
          </div>
        </div>

        <Card className="flex-1 flex flex-col overflow-hidden">
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {isLoading && <p className="text-sm text-muted-foreground">Loading chat...</p>}
              {!isLoading && error && <p className="text-sm text-destructive">{error}</p>}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn('flex gap-3', msg.sender === 'doctor' && 'flex-row-reverse')}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                    {msg.sender === 'doctor' ? (
                      <Stethoscope className="h-4 w-4 text-primary" />
                    ) : (
                      <User className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>

                  <div
                    className={cn(
                      'rounded-2xl px-4 py-3 max-w-[70%]',
                      msg.sender === 'doctor'
                        ? 'bg-primary text-primary-foreground rounded-tr-sm'
                        : 'bg-accent rounded-tl-sm'
                    )}
                  >
                    <p className="text-sm">{msg.content}</p>
                    <p className="text-[10px] mt-1 opacity-70">
                      {msg.time.toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
          </ScrollArea>

          <div className="border-t p-4 flex gap-2">
            <Input
              placeholder="Message patient..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleSend()}
            />
            <Button onClick={() => void handleSend()} size="icon">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
