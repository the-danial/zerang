import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const PASSWORD_HASH = bcrypt.hashSync("123456", 10);

const CANONICAL_SKILLS = [
  {
    slug: "python",
    titleFa: "پایتون",
    category: "برنامه‌نویسی",
    aliases: ["پایتون", "Python", "پایتون مقدماتی", "کدنویسی پایتون"],
    baseTier: 2,
    iconName: "Code",
  },
  {
    slug: "web-design",
    titleFa: "طراحی وب",
    category: "برنامه‌نویسی",
    aliases: ["طراحی وب", "Web Design", "HTML", "CSS", "فرانت‌اند"],
    baseTier: 2,
    iconName: "Globe",
  },
  {
    slug: "poster-photoshop",
    titleFa: "طراحی پوستر و فتوشاپ",
    category: "طراحی و گرافیک",
    aliases: ["فتوشاپ", "Photoshop", "ادیت عکس", "طراحی پوستر", "گرافیک"],
    baseTier: 2,
    iconName: "Palette",
  },
  {
    slug: "portrait-photography",
    titleFa: "عکاسی پرتره",
    category: "موسیقی و هنر",
    aliases: ["عکاسی", "Photography", "عکاسی پرتره", "پرتره", "نورپردازی"],
    baseTier: 2,
    iconName: "Camera",
  },
  {
    slug: "3d-modeling",
    titleFa: "مدل‌سازی سه‌بعدی",
    category: "طراحی و گرافیک",
    aliases: ["مدل‌سازی سه‌بعدی", "3D Modeling", "Blender", "سه‌بعدی"],
    baseTier: 2,
    iconName: "Box",
  },
  {
    slug: "ielts-speaking",
    titleFa: "مکالمه آیلتس",
    category: "زبان‌های خارجی",
    aliases: ["آیلتس", "IELTS", "مکالمه انگلیسی", "Speaking", "انگلیسی"],
    baseTier: 2,
    iconName: "Languages",
  },
  {
    slug: "resume-writing",
    titleFa: "نگارش رزومه",
    category: "مهارت‌های نرم",
    aliases: ["رزومه", "Resume", "CV", "نگارش رزومه", "رزومه‌نویسی"],
    baseTier: 1,
    iconName: "FileText",
  },
  {
    slug: "advanced-excel",
    titleFa: "اکسل پیشرفته",
    category: "دروس دانشگاهی",
    aliases: ["اکسل", "Excel", "اکسل پیشرفته", "اسپردشیت", "تحلیل داده"],
    baseTier: 2,
    iconName: "Table",
  },
  {
    slug: "public-speaking",
    titleFa: "فن بیان و ارائه",
    category: "مهارت‌های نرم",
    aliases: ["فن بیان", "ارائه", "Public Speaking", "سخنرانی", "پرزنتیشن"],
    baseTier: 1,
    iconName: "Mic",
  },
  {
    slug: "ui-ux-design",
    titleFa: "طراحی UI/UX",
    category: "طراحی و گرافیک",
    aliases: ["UI/UX", "طراحی رابط کاربری", "تجربه کاربری", "Figma", "رابط کاربری"],
    baseTier: 3,
    iconName: "Layout",
  },
  {
    slug: "guitar",
    titleFa: "نواختن گیتار",
    category: "موسیقی و هنر",
    aliases: ["گیتار", "Guitar", "نواختن گیتار", "آکورد", "موسیقی"],
    baseTier: 1,
    iconName: "Music",
  },
  {
    slug: "javascript",
    titleFa: "جاوااسکریپت",
    category: "برنامه‌نویسی",
    aliases: ["جاوااسکریپت", "JavaScript", "JS", "برنامه‌نویسی وب"],
    baseTier: 2,
    iconName: "Code2",
  },
  {
    slug: "react",
    titleFa: "ری‌اکت",
    category: "برنامه‌نویسی",
    aliases: ["ری‌اکت", "React", "ReactJS", "کامپوننت"],
    baseTier: 2,
    iconName: "Component",
  },
  {
    slug: "data-analysis",
    titleFa: "تحلیل داده",
    category: "دروس دانشگاهی",
    aliases: ["تحلیل داده", "Data Analysis", "آمار", "داده"],
    baseTier: 2,
    iconName: "BarChart",
  },
  {
    slug: "french",
    titleFa: "زبان فرانسه",
    category: "زبان‌های خارجی",
    aliases: ["فرانسه", "French", "زبان فرانسه", "فرانسوی"],
    baseTier: 1,
    iconName: "Languages",
  },
  {
    slug: "calligraphy",
    titleFa: "خوشنویسی",
    category: "موسیقی و هنر",
    aliases: ["خوشنویسی", "Calligraphy", "خطاطی", "نستعلیق"],
    baseTier: 1,
    iconName: "PenTool",
  },
  {
    slug: "time-management",
    titleFa: "مدیریت زمان",
    category: "مهارت‌های نرم",
    aliases: ["مدیریت زمان", "Time Management", "برنامه‌ریزی", "بهره‌وری"],
    baseTier: 1,
    iconName: "Clock",
  },
  {
    slug: "machine-learning",
    titleFa: "یادگیری ماشین",
    category: "برنامه‌نویسی",
    aliases: ["یادگیری ماشین", "Machine Learning", "ML", "هوش مصنوعی"],
    baseTier: 3,
    iconName: "Brain",
  },
  {
    slug: "video-editing",
    titleFa: "تدوین ویدیو",
    category: "طراحی و گرافیک",
    aliases: ["تدوین", "Video Editing", "پریمیر", "ادیت ویدیو"],
    baseTier: 2,
    iconName: "Film",
  },
  {
    slug: "academic-writing",
    titleFa: "نگارش آکادمیک",
    category: "دروس دانشگاهی",
    aliases: ["نگارش آکادمیک", "Academic Writing", "مقاله", "پژوهش"],
    baseTier: 2,
    iconName: "BookOpen",
  },
];

const USERS = [
  {
    studentId: "40110001",
    name: "علی رضایی",
    major: "مهندسی کامپیوتر",
    entryYear: 1401,
    bio: "علاقه‌مند به برنامه‌نویسی و آموزش پایتون به هم‌دانشگاهی‌ها. همیشه دنبال یادگیری مهارت‌های جدید هستم.",
    avatarColor: "#4F46E5",
    xp: 380,
    level: 2,
    streakWeeks: 3,
    trustScore: 4.7,
    offers: ["python", "web-design"],
    wants: ["portrait-photography"],
    availability: {
      sat: ["afternoon", "evening"],
      sun: ["morning", "afternoon"],
      mon: ["evening"],
      tue: ["afternoon"],
      wed: ["evening"],
      thu: ["afternoon", "evening"],
      fri: [],
    },
  },
  {
    studentId: "40110002",
    name: "سارا محمدی",
    major: "گرافیک",
    entryYear: 1400,
    bio: "طراح گرافیک با تمرکز روی پوستر و ادیت عکس. عاشق رنگ‌ها و ترکیب‌بندی هستم.",
    avatarColor: "#EC4899",
    xp: 520,
    level: 3,
    streakWeeks: 5,
    trustScore: 4.8,
    offers: ["poster-photoshop"],
    wants: ["python"],
    availability: {
      sat: ["afternoon"],
      sun: ["morning", "evening"],
      mon: ["afternoon", "evening"],
      tue: ["afternoon"],
      wed: ["morning"],
      thu: ["afternoon"],
      fri: [],
    },
  },
  {
    studentId: "40110003",
    name: "رضا کریمی",
    major: "معماری",
    entryYear: 1401,
    bio: "عکاس پرتره و مدل‌ساز سه‌بعدی. از نور و فضا الهام می‌گیرم.",
    avatarColor: "#10B981",
    xp: 290,
    level: 2,
    streakWeeks: 2,
    trustScore: 4.6,
    offers: ["portrait-photography", "3d-modeling"],
    wants: ["poster-photoshop"],
    availability: {
      sat: ["morning", "afternoon"],
      sun: ["afternoon"],
      mon: ["evening"],
      tue: ["afternoon", "evening"],
      wed: ["evening"],
      thu: ["morning"],
      fri: [],
    },
  },
  {
    studentId: "40110004",
    name: "مریم حسینی",
    major: "زبان انگلیسی",
    entryYear: 1399,
    bio: "مدرس مکالمه آیلتس و نگارش رزومه. کمک می‌کنم انگلیسی‌تان روان شود.",
    avatarColor: "#F59E0B",
    xp: 640,
    level: 3,
    streakWeeks: 6,
    trustScore: 4.9,
    offers: ["ielts-speaking", "resume-writing"],
    wants: ["advanced-excel"],
    availability: {
      sat: ["morning", "evening"],
      sun: ["afternoon"],
      mon: ["morning", "afternoon"],
      tue: ["evening"],
      wed: ["afternoon"],
      thu: ["evening"],
      fri: [],
    },
  },
  {
    studentId: "40110005",
    name: "امیر نادری",
    major: "مدیریت",
    entryYear: 1400,
    bio: "متخصص اکسل و فن بیان. داده‌ها را به داستان تبدیل می‌کنم.",
    avatarColor: "#6366F1",
    xp: 210,
    level: 2,
    streakWeeks: 1,
    trustScore: 4.4,
    offers: ["advanced-excel", "public-speaking"],
    wants: ["ui-ux-design"],
    availability: {
      sat: ["evening"],
      sun: ["afternoon", "evening"],
      mon: ["afternoon"],
      tue: ["evening"],
      wed: ["afternoon", "evening"],
      thu: ["morning"],
      fri: [],
    },
  },
  {
    studentId: "40110006",
    name: "نگار شریفی",
    major: "علوم شناختی",
    entryYear: 1402,
    bio: "طراح UI/UX و نوازنده گیتار. رابط‌های ساده و موسیقی آرام دوست دارم.",
    avatarColor: "#8B5CF6",
    xp: 890,
    level: 3,
    streakWeeks: 4,
    trustScore: 5.0,
    offers: ["ui-ux-design", "guitar"],
    wants: ["ielts-speaking"],
    availability: {
      sat: ["morning", "evening"],
      sun: ["morning", "afternoon"],
      mon: ["morning", "evening"],
      tue: ["afternoon"],
      wed: ["afternoon", "evening"],
      thu: ["evening"],
      fri: [],
    },
  },
];

const MINI_COURSES = [
  {
    studentId: "40110001",
    skillSlug: "python",
    title: "پایتون از صفر تا حلقه",
    description: "مقدمات پایتون برای دانشجویانی که تازه شروع می‌کنند.",
    durationUnits: 1.0,
    syllabus: ["نصب و محیط اجرا", "متغیرها و انواع داده", "شرط و حلقه", "توابع ساده", "یک مینی‌پروژه"],
    prerequisites: "آشنایی اولیه با کامپیوتر",
  },
  {
    studentId: "40110001",
    skillSlug: "web-design",
    title: "صفحه شخصی با HTML و CSS",
    description: "ساخت یک صفحه معرفی ساده و واکنش‌گرا.",
    durationUnits: 1.0,
    syllabus: ["ساختار HTML", "استایل با CSS", "فلکس‌باکس", "ریسپانسیو ساده", "انتشار صفحه"],
    prerequisites: null,
  },
  {
    studentId: "40110002",
    skillSlug: "poster-photoshop",
    title: "پوستر رویداد دانشجویی",
    description: "طراحی یک پوستر حرفه‌ای برای رویداد دانشکده.",
    durationUnits: 1.0,
    syllabus: ["ترکیب‌بندی", "تایپوگرافی فارسی", "لایه‌ها در فتوشاپ", "رنگ و کنتراست", "خروجی چاپ"],
    prerequisites: "فتوشاپ نصب‌شده",
  },
  {
    studentId: "40110002",
    skillSlug: "poster-photoshop",
    title: "ادیت پرتره در ۳۰ دقیقه",
    description: "روتوش سریع و طبیعی عکس پرتره.",
    durationUnits: 0.5,
    syllabus: ["نور و پوست", "حذف لکه‌های جزئی", "رنگ پوست طبیعی"],
    prerequisites: null,
  },
  {
    studentId: "40110003",
    skillSlug: "portrait-photography",
    title: "نور طبیعی پرتره در پردیس",
    description: "عکاسی پرتره فقط با نور روز و گوشی یا دوربین.",
    durationUnits: 1.0,
    syllabus: ["جهت نور", "پس‌زمینه تمیز", "ژست ساده", "ویرایش اولیه", "انتخاب بهترین فریم"],
    prerequisites: "دوربین یا گوشی با حالت پرتره",
  },
  {
    studentId: "40110003",
    skillSlug: "3d-modeling",
    title: "حجم ساده در بلندر",
    description: "ساخت یک حجم معماری ساده.",
    durationUnits: 1.0,
    syllabus: ["رابط بلندر", "اکسترود", "متریال پایه", "نور صحنه", "رندر یک فریم"],
    prerequisites: "بلندر نصب‌شده",
  },
  {
    studentId: "40110004",
    skillSlug: "ielts-speaking",
    title: "پارت ۱ آیلتس: معرفی خود",
    description: "تمرین پاسخ‌های طبیعی برای سوالات آشنا.",
    durationUnits: 0.5,
    syllabus: ["ساختار پاسخ", "واژگان روزمره", "تمرین با تایمر"],
    prerequisites: "سطح متوسط انگلیسی",
  },
  {
    studentId: "40110004",
    skillSlug: "resume-writing",
    title: "رزومه یک‌صفحه‌ای",
    description: "چیدن رزومه دانشجویی برای کارآموزی.",
    durationUnits: 1.0,
    syllabus: ["ساختار رزومه", "فعل‌های قوی", "پروژه‌های درسی", "بازبینی نهایی"],
    prerequisites: null,
  },
  {
    studentId: "40110005",
    skillSlug: "advanced-excel",
    title: "پیوت و فرمول‌های کاربردی",
    description: "تحلیل یک جدول نمرات با اکسل.",
    durationUnits: 1.0,
    syllabus: ["پاکسازی داده", "VLOOKUP", "پیوت‌تیبل", "نمودار", "داشبورد کوچک"],
    prerequisites: "اکسل پایه",
  },
  {
    studentId: "40110006",
    skillSlug: "ui-ux-design",
    title: "وایرفریم یک اپ دانشجویی",
    description: "طراحی جریان سه صفحه‌ای در فیگما.",
    durationUnits: 1.0,
    syllabus: ["نیاز کاربر", "وایرفریم", "کامپوننت", "پروتوتایپ کلیک‌پذیر", "نقد طراحی"],
    prerequisites: "حساب رایگان فیگما",
  },
];

async function main() {
  console.log("Seeding Zerang...");

  await prisma.chatMessage.deleteMany();
  await prisma.chatRoom.deleteMany();
  await prisma.review.deleteMany();
  await prisma.ledgerEntry.deleteMany();
  await prisma.session.deleteMany();
  await prisma.cycleParticipant.deleteMany();
  await prisma.exchangeCycle.deleteMany();
  await prisma.userBadge.deleteMany();
  await prisma.miniCourse.deleteMany();
  await prisma.userSkill.deleteMany();
  await prisma.user.deleteMany();
  await prisma.canonicalSkill.deleteMany();

  const skillMap = new Map<string, string>();
  for (const skill of CANONICAL_SKILLS) {
    const created = await prisma.canonicalSkill.create({
      data: {
        slug: skill.slug,
        titleFa: skill.titleFa,
        category: skill.category,
        aliasesJson: JSON.stringify(skill.aliases),
        baseTier: skill.baseTier,
        iconName: skill.iconName,
      },
    });
    skillMap.set(skill.slug, created.id);
  }
  console.log(`Created ${CANONICAL_SKILLS.length} canonical skills`);

  const userMap = new Map<string, string>();
  for (const u of USERS) {
    const user = await prisma.user.create({
      data: {
        studentId: u.studentId,
        passwordHash: PASSWORD_HASH,
        name: u.name,
        major: u.major,
        entryYear: u.entryYear,
        bio: u.bio,
        avatarColor: u.avatarColor,
        xp: u.xp,
        level: u.level,
        streakWeeks: u.streakWeeks,
        trustScore: u.trustScore,
        availabilityJson: JSON.stringify(u.availability),
      },
    });
    userMap.set(u.studentId, user.id);

    for (const slug of u.offers) {
      await prisma.userSkill.create({
        data: {
          userId: user.id,
          skillId: skillMap.get(slug)!,
          type: "OFFER",
          proficiency: "ADVANCED",
          mode: "BOTH",
        },
      });
    }
    for (const slug of u.wants) {
      await prisma.userSkill.create({
        data: {
          userId: user.id,
          skillId: skillMap.get(slug)!,
          type: "WANT",
          proficiency: "BEGINNER",
          mode: "BOTH",
        },
      });
    }
  }
  console.log(`Created ${USERS.length} users with skills`);

  for (const course of MINI_COURSES) {
    await prisma.miniCourse.create({
      data: {
        userId: userMap.get(course.studentId)!,
        skillId: skillMap.get(course.skillSlug)!,
        title: course.title,
        description: course.description,
        durationUnits: course.durationUnits,
        syllabusJson: JSON.stringify(course.syllabus),
        prerequisites: course.prerequisites,
        isActive: true,
      },
    });
  }
  console.log(`Created ${MINI_COURSES.length} mini-courses`);

  const ali = userMap.get("40110001")!;
  const sara = userMap.get("40110002")!;
  const reza = userMap.get("40110003")!;
  const maryam = userMap.get("40110004")!;
  const amir = userMap.get("40110005")!;
  const negar = userMap.get("40110006")!;

  // Active 3-person cycle: Ali -> Sara (Python), Sara -> Reza (Photoshop), Reza -> Ali (Portrait Photography)
  const cycle = await prisma.exchangeCycle.create({
    data: {
      status: "IN_PROGRESS",
      matchScore: 0.88,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  for (const uid of [ali, sara, reza]) {
    await prisma.cycleParticipant.create({
      data: {
        cycleId: cycle.id,
        userId: uid,
        accepted: true,
        acceptedAt: new Date(),
      },
    });
  }

  const room = await prisma.chatRoom.create({
    data: {
      cycleId: cycle.id,
      title: "زنجیره علی → سارا → رضا",
    },
  });

  const messages = [
    {
      senderId: null as string | null,
      type: "SYSTEM",
      content: "زنجیره سه‌نفره قفل شد و اعتبار هر یال در امانت قرار گرفت.",
      metadataJson: JSON.stringify({ event: "ESCROW_LOCKED" }),
    },
    {
      senderId: ali,
      type: "TEXT",
      content: "سلام سارا و رضا! برای جلسه پایتون سه‌شنبه عصر چطورید؟",
    },
    {
      senderId: sara,
      type: "TIME_PROPOSAL",
      content: "سه‌شنبه ۱۷:۳۰ — کافه دانشکده",
      metadataJson: JSON.stringify({
        day: "سه‌شنبه",
        time: "17:30",
        spot: "کافه دانشکده",
        status: "pending",
      }),
    },
    {
      senderId: reza,
      type: "SPOT_SUGGESTION",
      content: "برای عکاسی پرتره با علی، حیاط کتابخانه مرکزی نور بهتری داره.",
      metadataJson: JSON.stringify({ spot: "حیاط کتابخانه مرکزی" }),
    },
    {
      senderId: sara,
      type: "TEXT",
      content: "عالیه، من هم بعدش برای آموزش فتوشاپ به رضا آماده‌ام.",
    },
  ];

  for (const m of messages) {
    await prisma.chatMessage.create({
      data: {
        roomId: room.id,
        senderId: m.senderId,
        type: m.type,
        content: m.content,
        metadataJson: m.metadataJson ?? null,
      },
    });
  }

  // Leg 1: Ali teaches Python to Sara (SCHEDULED -> Ali can enter Sara's OTP 482913)
  const sessionAliTeachesSara = await prisma.session.create({
    data: {
      cycleId: cycle.id,
      providerId: ali,
      receiverId: sara,
      skillId: skillMap.get("python")!,
      durationUnits: 1.0,
      tierMultiplier: 1.25,
      creditAmount: 1.25,
      mode: "CAMPUS",
      locationOrLink: "کافه دانشکده",
      startOtp: "482913",
      status: "SCHEDULED",
      agendaJson: JSON.stringify([
        { text: "متغیرها و انواع داده", done: false },
        { text: "حلقه و شرط", done: false },
        { text: "مینی‌اسکریپت تمرینی", done: false },
      ]),
    },
  });

  // Leg 2: Sara teaches Poster & Photoshop to Reza (CHECKED_IN -> ready for completion / 72h auto-settle demo)
  const sessionSaraTeachesReza = await prisma.session.create({
    data: {
      cycleId: cycle.id,
      providerId: sara,
      receiverId: reza,
      skillId: skillMap.get("poster-photoshop")!,
      durationUnits: 1.0,
      tierMultiplier: 1.25,
      creditAmount: 1.25,
      mode: "CAMPUS",
      locationOrLink: "سالن مطالعه",
      startOtp: "193847",
      status: "CHECKED_IN",
      autoSettleAt: new Date(Date.now() + 72 * 60 * 60 * 1000),
      agendaJson: JSON.stringify([
        { text: "مرور ترکیب‌بندی پوستر", done: true },
        { text: "تمرین تایپ فارسی", done: true },
        { text: "خروجی نهایی چاپ", done: false },
      ]),
    },
  });

  // Leg 3: Reza teaches Portrait Photography to Ali (SCHEDULED)
  const sessionRezaTeachesAli = await prisma.session.create({
    data: {
      cycleId: cycle.id,
      providerId: reza,
      receiverId: ali,
      skillId: skillMap.get("portrait-photography")!,
      durationUnits: 1.0,
      tierMultiplier: 1.25,
      creditAmount: 1.25,
      mode: "CAMPUS",
      locationOrLink: "حیاط کتابخانه مرکزی",
      startOtp: "550221",
      status: "SCHEDULED",
      agendaJson: JSON.stringify([
        { text: "تشخیص جهت نور طبیعی", done: false },
        { text: "ژست و کادربندی", done: false },
        { text: "انتخاب بهترین فریم", done: false },
      ]),
    },
  });

  // Historical completed sessions so leaderboard & Tier 3 eligibility (3+ completed & 4.5+ trust) are real
  const pastSessions = [
    { providerId: negar, receiverId: ali, skillSlug: "guitar", rating: 5, comment: "آموزش بسیار روان و منظم آکوردها!", key: "past-1" },
    { providerId: negar, receiverId: amir, skillSlug: "guitar", rating: 5, comment: "خیلی صبور و مسلط بودند.", key: "past-2" },
    { providerId: negar, receiverId: maryam, skillSlug: "guitar", rating: 5, comment: "در یک ساعت اولین قطعه رو زدم.", key: "past-3" },
    { providerId: maryam, receiverId: sara, skillSlug: "resume-writing", rating: 5, comment: "رزومه‌ام خیلی حرفه‌ای‌تر شد.", key: "past-4" },
    { providerId: sara, receiverId: amir, skillSlug: "poster-photoshop", rating: 5, comment: "نکات تایپوگرافی فوق‌العاده بود.", key: "past-5" },
  ];

  const ledgerSeeds: {
    userId: string;
    sessionId: string | null;
    bucket: string;
    delta: number;
    entryType: string;
    description: string;
    key: string;
  }[] = [
    { userId: ali, sessionId: null, bucket: "AVAILABLE", delta: 3.0, entryType: "BONUS", description: "اعتبار اولیه خوش‌آمدگویی", key: "seed-bonus-ali" },
    { userId: sara, sessionId: null, bucket: "AVAILABLE", delta: 3.5, entryType: "BONUS", description: "اعتبار اولیه خوش‌آمدگویی", key: "seed-bonus-sara" },
    { userId: reza, sessionId: null, bucket: "AVAILABLE", delta: 2.5, entryType: "BONUS", description: "اعتبار اولیه خوش‌آمدگویی", key: "seed-bonus-reza" },
    { userId: maryam, sessionId: null, bucket: "AVAILABLE", delta: 3.0, entryType: "BONUS", description: "اعتبار اولیه خوش‌آمدگویی", key: "seed-bonus-maryam" },
    { userId: amir, sessionId: null, bucket: "AVAILABLE", delta: 3.0, entryType: "BONUS", description: "اعتبار اولیه خوش‌آمدگویی", key: "seed-bonus-amir" },
    { userId: negar, sessionId: null, bucket: "AVAILABLE", delta: 2.0, entryType: "BONUS", description: "اعتبار اولیه خوش‌آمدگویی", key: "seed-bonus-negar" },
    // Escrow locks for the 3 legs of the active Ali -> Sara -> Reza -> Ali cycle
    {
      userId: sara,
      sessionId: sessionAliTeachesSara.id,
      bucket: "ESCROW",
      delta: 1.25,
      entryType: "ESCROW_LOCK",
      description: "بلوکه در امانت برای یادگیری پایتون از علی",
      key: "seed-escrow-sara-python",
    },
    {
      userId: sara,
      sessionId: sessionAliTeachesSara.id,
      bucket: "AVAILABLE",
      delta: -1.25,
      entryType: "ESCROW_LOCK",
      description: "انتقال به امانت برای جلسه پایتون",
      key: "seed-escrow-sara-python-avail",
    },
    {
      userId: reza,
      sessionId: sessionSaraTeachesReza.id,
      bucket: "ESCROW",
      delta: 1.25,
      entryType: "ESCROW_LOCK",
      description: "بلوکه در امانت برای یادگیری فتوشاپ از سارا",
      key: "seed-escrow-reza-photoshop",
    },
    {
      userId: reza,
      sessionId: sessionSaraTeachesReza.id,
      bucket: "AVAILABLE",
      delta: -1.25,
      entryType: "ESCROW_LOCK",
      description: "انتقال به امانت برای جلسه فتوشاپ",
      key: "seed-escrow-reza-photoshop-avail",
    },
    {
      userId: ali,
      sessionId: sessionRezaTeachesAli.id,
      bucket: "ESCROW",
      delta: 1.25,
      entryType: "ESCROW_LOCK",
      description: "بلوکه در امانت برای یادگیری عکاسی از رضا",
      key: "seed-escrow-ali-photo",
    },
    {
      userId: ali,
      sessionId: sessionRezaTeachesAli.id,
      bucket: "AVAILABLE",
      delta: -1.25,
      entryType: "ESCROW_LOCK",
      description: "انتقال به امانت برای جلسه عکاسی پرتره",
      key: "seed-escrow-ali-photo-avail",
    },
  ];

  for (const ps of pastSessions) {
    const skId = skillMap.get(ps.skillSlug)!;
    const sk = CANONICAL_SKILLS.find((s) => s.slug === ps.skillSlug)!;
    const mult = sk.baseTier === 3 ? 1.5 : sk.baseTier === 2 ? 1.25 : 1.0;
    const createdSess = await prisma.session.create({
      data: {
        providerId: ps.providerId,
        receiverId: ps.receiverId,
        skillId: skId,
        durationUnits: 1.0,
        tierMultiplier: mult,
        creditAmount: mult,
        mode: "CAMPUS",
        locationOrLink: "کتابخانه مرکزی",
        startOtp: "123456",
        status: "COMPLETED",
        agendaJson: JSON.stringify([
          { text: "معارفه و هدف", done: true },
          { text: "تمرین عملی", done: true },
          { text: "جمع‌بندی", done: true },
        ]),
      },
    });
    await prisma.review.create({
      data: {
        sessionId: createdSess.id,
        reviewerId: ps.receiverId,
        revieweeId: ps.providerId,
        rating: ps.rating,
        comment: ps.comment,
        isUniquePeerCounted: true,
      },
    });
    ledgerSeeds.push(
      {
        userId: ps.receiverId,
        sessionId: createdSess.id,
        bucket: "AVAILABLE",
        delta: -mult,
        entryType: "ESCROW_LOCK",
        description: `رزرو جلسه ${sk.titleFa}`,
        key: `${ps.key}-lock-avail`,
      },
      {
        userId: ps.receiverId,
        sessionId: createdSess.id,
        bucket: "ESCROW",
        delta: mult,
        entryType: "ESCROW_LOCK",
        description: `امانت جلسه ${sk.titleFa}`,
        key: `${ps.key}-lock-escrow`,
      },
      {
        userId: ps.receiverId,
        sessionId: createdSess.id,
        bucket: "ESCROW",
        delta: -mult,
        entryType: "SESSION_SETTLE",
        description: "آزادسازی امانت پس از تکمیل جلسه",
        key: `${ps.key}-settle-escrow`,
      },
      {
        userId: ps.providerId,
        sessionId: createdSess.id,
        bucket: "AVAILABLE",
        delta: mult,
        entryType: "SESSION_SETTLE",
        description: `دریافت اعتبار تدریس ${sk.titleFa}`,
        key: `${ps.key}-settle-provider`,
      }
    );
  }

  for (const entry of ledgerSeeds) {
    await prisma.ledgerEntry.create({
      data: {
        userId: entry.userId,
        sessionId: entry.sessionId,
        bucket: entry.bucket,
        delta: entry.delta,
        entryType: entry.entryType,
        description: entry.description,
        idempotencyKey: entry.key,
      },
    });
  }

  const badges = [
    { userId: ali, badgeCode: "FIRST_TEACH" },
    { userId: ali, badgeCode: "MULTI_SKILL" },
    { userId: sara, badgeCode: "FIRST_LOOP" },
    { userId: sara, badgeCode: "FIVE_STAR" },
    { userId: reza, badgeCode: "FIRST_LOOP" },
    { userId: reza, badgeCode: "MULTI_SKILL" },
    { userId: maryam, badgeCode: "MULTI_SKILL" },
    { userId: maryam, badgeCode: "PUNCTUAL" },
    { userId: negar, badgeCode: "CYCLE_PRO" },
    { userId: negar, badgeCode: "FIVE_STAR" },
    { userId: negar, badgeCode: "MULTI_SKILL" },
  ];

  for (const b of badges) {
    await prisma.userBadge.create({ data: b });
  }

  console.log("Seed complete.");
  console.log("Demo login: any of 40110001–40110006 / password 123456");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
