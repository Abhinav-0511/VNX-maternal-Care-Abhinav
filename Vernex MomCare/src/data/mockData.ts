import { Patient, Article, GuideItem, Message, HealthEntry } from '@/types';

export const mockPatients: Patient[] = [
  {
    id: 'pat-001',
    name: 'Emily Johnson',
    email: 'emily.j@email.com',
    age: 28,
    pregnancyStartDate: new Date('2024-06-15'),
    gestationalWeek: 24,
    contactPhone: '+1 (555) 123-4567',
    medicalNotes: 'First pregnancy. No complications observed.',
    riskStatus: 'normal',
    doctorId: 'doc-001',
    createdAt: new Date('2024-07-01'),
  },
  {
    id: 'pat-002',
    name: 'Sarah Williams',
    email: 'sarah.w@email.com',
    age: 34,
    pregnancyStartDate: new Date('2024-05-20'),
    gestationalWeek: 28,
    contactPhone: '+1 (555) 234-5678',
    medicalNotes: 'Previous C-section. Monitoring closely.',
    riskStatus: 'attention',
    doctorId: 'doc-001',
    createdAt: new Date('2024-06-15'),
  },
  {
    id: 'pat-003',
    name: 'Maria Garcia',
    email: 'maria.g@email.com',
    age: 31,
    pregnancyStartDate: new Date('2024-04-10'),
    gestationalWeek: 34,
    contactPhone: '+1 (555) 345-6789',
    medicalNotes: 'Gestational diabetes. Requires frequent monitoring.',
    riskStatus: 'high-risk',
    doctorId: 'doc-001',
    createdAt: new Date('2024-05-01'),
  },
  {
    id: 'pat-004',
    name: 'Jennifer Lee',
    email: 'jennifer.l@email.com',
    age: 26,
    pregnancyStartDate: new Date('2024-08-01'),
    gestationalWeek: 18,
    contactPhone: '+1 (555) 456-7890',
    riskStatus: 'normal',
    doctorId: 'doc-001',
    createdAt: new Date('2024-08-15'),
  },
  {
    id: 'pat-005',
    name: 'Amanda Chen',
    email: 'amanda.c@email.com',
    age: 29,
    pregnancyStartDate: new Date('2024-07-05'),
    gestationalWeek: 22,
    contactPhone: '+1 (555) 567-8901',
    medicalNotes: 'Twin pregnancy. Additional monitoring required.',
    riskStatus: 'attention',
    doctorId: 'doc-001',
    createdAt: new Date('2024-07-20'),
  },
];



export const mockArticles: Article[] = [
  /* ---------------- Pregnancy Stages ---------------- */
  {
    id: 'ps-1',
    title: 'First Trimester: What to Expect',
    category: 'Pregnancy Stages',
    summary: 'A comprehensive guide to the first 12 weeks of pregnancy.',
    content:
      'The first trimester is a period of rapid development for your baby and major changes for your body.',
    readTime: 8,
  },
  {
    id: 'ps-2',
    title: 'Second Trimester: Changes & Growth',
    category: 'Pregnancy Stages',
    summary: 'Understand body changes and baby development during weeks 13–26.',
    content:
      'The second trimester is often called the honeymoon phase of pregnancy as symptoms ease.',
    readTime: 7,
  },
  {
    id: 'ps-3',
    title: 'Third Trimester: Preparing for Birth',
    category: 'Pregnancy Stages',
    summary: 'What to expect as your body prepares for labor and delivery.',
    content:
      'The final trimester focuses on baby growth and preparing for childbirth.',
    readTime: 7,
  },

  /* ---------------- Diet & Nutrition ---------------- */
  {
    id: 'dn-1',
    title: 'Nutrition During Pregnancy',
    category: 'Diet & Nutrition',
    summary: 'Essential nutrients and foods for a healthy pregnancy.',
    content:
      'A balanced diet supports fetal growth and maternal health.',
    readTime: 6,
  },
  {
    id: 'dn-2',
    title: 'Foods to Avoid During Pregnancy',
    category: 'Diet & Nutrition',
    summary: 'Learn which foods can be harmful during pregnancy.',
    content:
      'Certain foods may increase the risk of infections or complications.',
    readTime: 5,
  },
  {
    id: 'dn-3',
    title: 'Essential Vitamins & Minerals',
    category: 'Diet & Nutrition',
    summary: 'Key supplements required for pregnancy health.',
    content:
      'Folic acid, iron, calcium, and vitamin D play vital roles.',
    readTime: 6,
  },

  /* ---------------- Symptoms & Relief ---------------- */
  {
    id: 'sr-1',
    title: 'Managing Morning Sickness',
    category: 'Symptoms & Relief',
    summary: 'Tips and remedies for dealing with nausea.',
    content:
      'Morning sickness is common and usually peaks in the first trimester.',
    readTime: 5,
  },
  {
    id: 'sr-2',
    title: 'Back Pain & Leg Cramps',
    category: 'Symptoms & Relief',
    summary: 'Why these symptoms occur and how to relieve them.',
    content:
      'Postural changes and mineral deficiencies can cause discomfort.',
    readTime: 6,
  },
  {
    id: 'sr-3',
    title: 'Fatigue & Sleep Issues',
    category: 'Symptoms & Relief',
    summary: 'Managing tiredness and improving sleep quality.',
    content:
      'Hormonal changes can significantly impact energy levels.',
    readTime: 6,
  },

  /* ---------------- Fitness ---------------- */
  {
    id: 'ft-1',
    title: 'Safe Exercises During Pregnancy',
    category: 'Fitness',
    summary: 'Recommended physical activities for expectant mothers.',
    content:
      'Regular exercise improves circulation, mood, and endurance.',
    readTime: 6,
  },
  {
    id: 'ft-2',
    title: 'Yoga & Stretching',
    category: 'Fitness',
    summary: 'Gentle yoga poses to stay flexible and relaxed.',
    content:
      'Prenatal yoga helps relieve stress and prepare for labor.',
    readTime: 5,
  },
  {
    id: 'ft-3',
    title: 'Walking & Light Cardio',
    category: 'Fitness',
    summary: 'Simple ways to stay active throughout pregnancy.',
    content:
      'Walking is one of the safest and most effective exercises.',
    readTime: 5,
  },

  /* ---------------- Birth Preparation ---------------- */
  {
    id: 'bp-1',
    title: 'Birth Plan Checklist',
    category: 'Birth Preparation',
    summary: 'Create a birth plan that reflects your preferences.',
    content:
      'A birth plan helps communicate your wishes to healthcare providers.',
    readTime: 6,
  },
  {
    id: 'bp-2',
    title: 'Hospital Bag Essentials',
    category: 'Birth Preparation',
    summary: 'What to pack for labor and delivery.',
    content:
      'Preparing your hospital bag early reduces last-minute stress.',
    readTime: 5,
  },
  {
    id: 'bp-3',
    title: 'Signs of Labor',
    category: 'Birth Preparation',
    summary: 'How to recognize when labor begins.',
    content:
      'Understanding labor signs helps you know when to seek care.',
    readTime: 6,
  },

  /* ---------------- Medical Care ---------------- */
  {
    id: 'mc-1',
    title: 'Prenatal Checkups',
    category: 'Medical Care',
    summary: 'Why regular doctor visits are essential.',
    content:
      'Prenatal visits monitor both maternal and fetal health.',
    readTime: 6,
  },
  {
    id: 'mc-2',
    title: 'Ultrasound & Screening Tests',
    category: 'Medical Care',
    summary: 'Understanding common pregnancy tests.',
    content:
      'Screening tests assess fetal development and potential risks.',
    readTime: 7,
  },
  {
    id: 'mc-3',
    title: 'When to Call the Doctor',
    category: 'Medical Care',
    summary: 'Warning signs that require medical attention.',
    content:
      'Prompt care can prevent complications and ensure safety.',
    readTime: 5,
  },

  /* ---------------- Music & Relaxation ---------------- */
{
  id: 'music-1',
  title: 'Prenatal Relaxation Music',
  category: 'Music & Relaxation',
  summary: 'Calming music to reduce stress and promote relaxation during pregnancy.',
  content: 'spotify',
  readTime: 0,
  externalLink: 'https://open.spotify.com/playlist/37i9dQZF1DX3rxVfibe1L0',
},
{
  id: 'music-2',
  title: 'Baby Bonding Music',
  category: 'Music & Relaxation',
  summary: 'Soft melodies that help mothers bond emotionally with their baby.',
  content: 'spotify',
  readTime: 0,
  externalLink: 'https://open.spotify.com/playlist/37i9dQZF1DWUZ5bk6qqDSy',
},
{
  id: 'music-3',
  title: 'Sleep & Calm Music',
  category: 'Music & Relaxation',
  summary: 'Relaxing music to support better sleep and emotional calm.',
  content: 'spotify',
  readTime: 0,
  externalLink: 'https://open.spotify.com/playlist/37i9dQZF1DWZd79rJ6a7lp',
},

];


export const mockGuideItems: GuideItem[] = [
  {
    id: 'guide-001',
    title: 'Folic Acid Intake',
    category: 'diet',
    content: 'Take 400-800 mcg of folic acid daily to prevent birth defects.',
    icon: 'pill',
  },
  {
    id: 'guide-002',
    title: 'Stay Hydrated',
    category: 'diet',
    content: 'Drink at least 8-10 glasses of water daily.',
    icon: 'droplet',
  },
  {
    id: 'guide-003',
    title: 'Gentle Walking',
    category: 'exercise',
    content: '30 minutes of walking daily helps maintain fitness.',
    icon: 'footprints',
  },
  {
    id: 'guide-004',
    title: 'Prenatal Vitamins',
    category: 'dos',
    content: 'Take your prenatal vitamins as prescribed.',
    icon: 'check-circle',
  },
  {
    id: 'guide-005',
    title: 'Avoid Raw Fish',
    category: 'donts',
    content: 'Raw fish may contain harmful bacteria and parasites.',
    icon: 'x-circle',
  },
  {
    id: 'guide-006',
    title: 'Limit Caffeine',
    category: 'donts',
    content: 'Keep caffeine intake under 200mg per day.',
    icon: 'coffee',
  },
  {
    id: 'guide-007',
    title: 'Get Adequate Sleep',
    category: 'wellness',
    content: 'Aim for 7-9 hours of quality sleep each night.',
    icon: 'moon',
  },
  {
    id: 'guide-008',
    title: 'Attend All Check-ups',
    category: 'dos',
    content: 'Regular prenatal visits are essential for monitoring.',
    icon: 'calendar-check',
  },
];

export const mockMessages: Message[] = [
  {
    id: 'msg-001',
    content: 'Hello! I have a question about my recent symptoms.',
    senderId: 'pat-001',
    senderType: 'user',
    timestamp: new Date('2024-12-23T10:30:00'),
  },
  {
    id: 'msg-002',
    content: 'Of course! I\'m here to help. What symptoms are you experiencing?',
    senderId: 'ai',
    senderType: 'ai',
    timestamp: new Date('2024-12-23T10:30:30'),
    isAI: true,
  },
  {
    id: 'msg-003',
    content: 'I\'ve been feeling more tired than usual this week.',
    senderId: 'pat-001',
    senderType: 'user',
    timestamp: new Date('2024-12-23T10:31:00'),
  },
  {
    id: 'msg-004',
    content: 'Fatigue is very common during pregnancy, especially in the first and third trimesters. Your body is working hard to support your growing baby. Make sure you\'re getting enough rest, staying hydrated, and eating iron-rich foods. If the fatigue is severe or accompanied by other symptoms, please consult with your doctor.',
    senderId: 'ai',
    senderType: 'ai',
    timestamp: new Date('2024-12-23T10:31:30'),
    isAI: true,
  },
];

export const mockHealthData: HealthEntry[] = [
  { date: new Date('2024-12-01'), weight: 65.2, mood: 'good' },
  { date: new Date('2024-12-08'), weight: 65.8, mood: 'great' },
  { date: new Date('2024-12-15'), weight: 66.3, mood: 'good' },
  { date: new Date('2024-12-22'), weight: 66.9, mood: 'okay' },
];

export const getBabyDevelopment = (week: number): string => {
  const developments: Record<number, string> = {
    24: 'Your baby is about the size of an ear of corn. They can now hear sounds from the outside world and may respond to your voice.',
    18: 'Your baby is about the size of a sweet potato. They are developing unique fingerprints and can yawn and hiccup.',
    22: 'Your baby is about the size of a papaya. Their eyes are formed but the irises still lack pigment.',
    28: 'Your baby is about the size of an eggplant. They can open and close their eyes and have regular sleep cycles.',
    34: 'Your baby is about the size of a cantaloupe. Most of their basic physical development is complete.',
  };
  return developments[week] || 'Your baby continues to grow and develop every day.';
};
