import { useState, useRef, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Message } from '@/types';
import { apiFetch } from '@/lib/api';
import { Send, Bot, User, Stethoscope, Info, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatMessageDto {
  _id: string;
  senderId: string;
  senderRole: 'doctor' | 'patient';
  content: string;
  createdAt: string;
}

interface PatientChatThreadResponse {
  success: true;
  chat: {
    doctor: {
      _id: string;
      name: string;
      email: string;
    };
    patient: {
      _id: string;
      name: string;
      ongoing: boolean;
    };
    messages: ChatMessageDto[];
  };
}

interface SendPatientMessageResponse {
  success: true;
  message: string;
  data: ChatMessageDto;
}

const mapDoctorChatMessage = (message: ChatMessageDto): Message => ({
  id: message._id,
  content: message.content,
  senderId: message.senderId,
  senderType: message.senderRole === 'doctor' ? 'doctor' : 'user',
  timestamp: new Date(message.createdAt),
});

export default function Chat() {
  const { user } = useAuth();
  const isDoctor = user?.role === 'doctor';
  const [activeTab, setActiveTab] = useState<'ai' | 'doctor'>('ai');
  const [aiMessages, setAiMessages] = useState<Message[]>([]);
  const [doctorMessages, setDoctorMessages] = useState<Message[]>([]);
  const [doctorName, setDoctorName] = useState('Doctor');
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeTab, aiMessages, doctorMessages, isTyping, isChatLoading]);

  useEffect(() => {
    const loadPatientDoctorChat = async () => {
      if (activeTab !== 'doctor' || isDoctor || !user?.id) return;

      try {
        setIsChatLoading(true);
        setChatError('');
        const data = await apiFetch<PatientChatThreadResponse>(`/api/auth/patient/chat/${user.id}`);
        setDoctorName(data.chat.doctor.name || 'Doctor');
        setDoctorMessages(data.chat.messages.map(mapDoctorChatMessage));
      } catch (error: any) {
        setChatError(error.message || 'Failed to load chat');
      } finally {
        setIsChatLoading(false);
      }
    };

    void loadPatientDoctorChat();
  }, [activeTab, isDoctor, user?.id]);

  const handleSendMessage = async () => {
    const content = inputValue.trim();
    if (!content) return;

    if (activeTab === 'ai') {
      const newMessage: Message = {
        id: `msg-${Date.now()}`,
        content,
        senderId: user?.id || 'user',
        senderType: 'user',
        timestamp: new Date(),
      };

      setAiMessages((prev) => [...prev, newMessage]);
      setInputValue('');
      setIsTyping(true);
      await new Promise((resolve) => setTimeout(resolve, 1200));

      const aiResponse: Message = {
        id: `msg-${Date.now()}-ai`,
        content: getAIResponse(content),
        senderId: 'ai',
        senderType: 'ai',
        timestamp: new Date(),
        isAI: true,
      };

      setAiMessages((prev) => [...prev, aiResponse]);
      setIsTyping(false);
      return;
    }

    if (isDoctor || !user?.id) return;

    try {
      setChatError('');
      const data = await apiFetch<SendPatientMessageResponse>(`/api/auth/patient/chat/${user.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content }),
      });
      setDoctorMessages((prev) => [...prev, mapDoctorChatMessage(data.data)]);
      setInputValue('');
    } catch (error: any) {
      setChatError(error.message || 'Failed to send message');
    }
  };

  const getAIResponse = (userMessage: string): string => {
    const lowerMessage = userMessage.toLowerCase();

    if (lowerMessage.includes('pain') || lowerMessage.includes('hurt')) {
      return "I understand you're experiencing discomfort. Mild aches can be normal during pregnancy, but if pain is severe or persistent, contact your doctor immediately.";
    }
    if (
      lowerMessage.includes('food') ||
      lowerMessage.includes('eat') ||
      lowerMessage.includes('diet')
    ) {
      return 'Focus on a balanced diet with folate, iron, calcium, protein, and hydration. Avoid raw foods and unpasteurized dairy.';
    }
    if (lowerMessage.includes('exercise') || lowerMessage.includes('workout')) {
      return 'Gentle exercise like walking, swimming, and prenatal yoga is often helpful. Stop if you feel dizzy or uncomfortable.';
    }
    if (lowerMessage.includes('sleep')) {
      return 'Try sleeping on your left side with pillow support. Keep your bedtime routine calm and limit screens before sleep.';
    }

    return "I'm here to provide general pregnancy support. For diagnosis or urgent symptoms, contact your healthcare provider right away.";
  };

  const displayedMessages = activeTab === 'ai' ? aiMessages : doctorMessages;
  const isDoctorChatTabDisabled = activeTab === 'doctor' && isDoctor;

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-8rem)] flex flex-col">
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-foreground">Chat</h1>
          <p className="text-muted-foreground">
            {isDoctor ? 'Use Patient Chats from the doctor menu' : 'Get support from AI or your doctor'}
          </p>
        </div>

        <Card className="flex-1 flex flex-col overflow-hidden">
          <CardHeader className="pb-0 border-b">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'ai' | 'doctor')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="ai" className="gap-2">
                  <Sparkles className="h-4 w-4" />
                  AI Assistant
                </TabsTrigger>
                <TabsTrigger value="doctor" className="gap-2">
                  <Stethoscope className="h-4 w-4" />
                  {isDoctor ? 'Patient Chat' : 'Doctor Chat'}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>

          {activeTab === 'ai' && (
            <div className="flex items-center gap-2 bg-info/10 border-b border-info/20 px-4 py-2">
              <Info className="h-4 w-4 text-info shrink-0" />
              <p className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Pregnancy Support Assistant</span> - This
                assistant does not replace professional medical advice.
              </p>
            </div>
          )}

          <CardContent className="flex-1 p-0 overflow-hidden">
            <ScrollArea className="h-full p-4">
              <div className="space-y-4">
                {activeTab === 'ai' && displayedMessages.length === 0 && (
                  <div className="text-center py-8 animate-fade-in">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mx-auto mb-4">
                      <Bot className="h-8 w-8 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg mb-2">Pregnancy Support Assistant</h3>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto">
                      Ask me about pregnancy nutrition, symptoms, exercise, sleep, and general wellness.
                    </p>
                  </div>
                )}

                {activeTab === 'doctor' && isChatLoading && (
                  <p className="text-sm text-muted-foreground">Loading chat...</p>
                )}

                {activeTab === 'doctor' && chatError && (
                  <p className="text-sm text-destructive">{chatError}</p>
                )}

                {displayedMessages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      'flex gap-3 animate-fade-in',
                      !isDoctor && message.senderType === 'user' ? 'flex-row-reverse' : '',
                      isDoctor && message.senderType === 'doctor' ? 'flex-row-reverse' : ''
                    )}
                  >
                    <div
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                        message.isAI
                          ? 'bg-primary/10'
                          : message.senderType === 'doctor'
                          ? 'bg-info/10'
                          : 'bg-accent'
                      )}
                    >
                      {message.isAI ? (
                        <Bot className="h-4 w-4 text-primary" />
                      ) : message.senderType === 'doctor' ? (
                        <Stethoscope className="h-4 w-4 text-info" />
                      ) : (
                        <User className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>

                    <div
                      className={cn(
                        'rounded-2xl px-4 py-3 max-w-[75%]',
                        message.isAI
                          ? 'bg-primary/10 rounded-tl-sm'
                          : message.senderType === 'doctor'
                          ? isDoctor
                            ? 'bg-primary text-primary-foreground rounded-tr-sm'
                            : 'bg-info/10 rounded-tl-sm'
                          : !isDoctor && message.senderType === 'user'
                          ? 'bg-primary text-primary-foreground rounded-tr-sm'
                          : 'bg-accent rounded-tl-sm'
                      )}
                    >
                      <p className="text-sm leading-relaxed">{message.content}</p>
                      <p
                        className={cn(
                          'text-[10px] mt-1',
                          message.senderType === 'user' && !isDoctor
                            ? 'text-primary-foreground/70'
                            : isDoctor && message.senderType === 'doctor'
                            ? 'text-primary-foreground/70'
                            : 'text-muted-foreground'
                        )}
                      >
                        {message.timestamp.toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))}

                {activeTab === 'ai' && isTyping && (
                  <div className="flex gap-3 animate-fade-in">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                    <div className="rounded-2xl bg-primary/10 px-4 py-3 rounded-tl-sm">
                      <div className="flex gap-1">
                        <span className="h-2 w-2 rounded-full bg-primary/50 animate-pulse-soft" />
                        <span
                          className="h-2 w-2 rounded-full bg-primary/50 animate-pulse-soft"
                          style={{ animationDelay: '150ms' }}
                        />
                        <span
                          className="h-2 w-2 rounded-full bg-primary/50 animate-pulse-soft"
                          style={{ animationDelay: '300ms' }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>
          </CardContent>

          <div className="border-t p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendMessage();
              }}
              className="flex gap-2"
            >
              <Input
                placeholder={
                  activeTab === 'ai'
                    ? 'Ask a pregnancy-related question...'
                    : isDoctor
                    ? 'Use Doctor Chat from sidebar'
                    : `Message Dr. ${doctorName}...`
                }
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="rounded-xl"
                disabled={isDoctorChatTabDisabled}
              />
              <Button
                type="submit"
                size="icon"
                className="rounded-xl shrink-0"
                disabled={isDoctorChatTabDisabled}
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
