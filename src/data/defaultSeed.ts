import type {
  ActivityLogItem,
  AdminProfile,
  FaqItem,
  MediaAsset,
  PageContent,
  ProjectItem,
  SeoMetaItem,
  ServiceItem,
  SiteSettings,
} from '../types/cms';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 'default',
  companyNameAr: 'تقنية متقدمة',
  companyNameEn: 'Advanced Technology',
  taglineAr: 'تقنية اليوم… تصنع نجاح الغد',
  taglineEn: "Today's Technology... Shapes Tomorrow's Success",
  email: 'advancedtechnology7710@gmail.com',
  phone: '',
  locationAr: 'صنعاء، اليمن',
  locationEn: "Sana'a, Yemen",
  facebookUrl: 'https://www.facebook.com/people/Advanced-Technology/61597042212999/',
  logoUrl: '/assets/facebook/61597042212999.jpg',
  faviconUrl: '/assets/facebook/61597042212999.jpg',
  socialLinks: {
    facebook: 'https://www.facebook.com/people/Advanced-Technology/61597042212999/',
    instagram: '',
    x: '',
    linkedin: '',
    youtube: '',
    whatsapp: '',
  },
  sectionVisibility: {
    hero: true,
    about: true,
    services: true,
    whyUs: true,
    approach: true,
    projects: true,
    systems: true,
    faq: true,
    startProject: true,
  },
  defaultLang: 'ar',
  themeMode: 'always-light',
  showThemeToggle: true,
  updatedAt: '2026-12-10T00:00:00.000Z',
};

export const DEFAULT_PAGE_CONTENT: PageContent = {
  heroEyebrowAr: 'بناء المستقبل الرقمي · ابتكار، اتصال، ريادة',
  heroEyebrowEn: 'Building the Digital Future · Innovation, Connection, Leadership',
  heroTitleAr: 'لا تكتفِ بحضور رقمي تقليدي… امتلك تقنية متقدمة تصنع نجاح الغد.',
  heroTitleEn: 'Go Beyond Ordinary Tech… Build Digital Systems That Shape Tomorrow.',
  heroSubtitleAr:
    'نقدّم حلولاً تقنية متكاملة للشركات والأفراد: تصميم المواقع والمتاجر الإلكترونية التي تستقبل الطلبات على مدار الساعة، الأنظمة الإدارية، الشبكات وكاميرات المراقبة، والذكاء الاصطناعي — لنحوّل أفكارك الطموحة إلى نجاح عملي مستدام.',
  heroSubtitleEn:
    'We deliver integrated technology solutions for organizations and entrepreneurs: modern responsive websites, 24/7 e-commerce stores, enterprise management systems, structured networks, surveillance, and applied AI—turning ambitious ideas into lasting success.',
  heroPrimaryCtaAr: 'ابدأ مشروعك الرقمي معنا',
  heroPrimaryCtaEn: 'Start Your Project Today',
  heroSecondaryCtaAr: 'استكشف خدماتنا التقنية',
  heroSecondaryCtaEn: 'Explore Our Services',

  introTitleAr: 'موقعك الإلكتروني ليس مجرد واجهة… إنه استثمار لمستقبل أعمالك',
  introTitleEn: 'Your Website Is Not Just a Page… It Is an Investment in Your Business Future',
  introBodyAr:
    'نحن شركة متخصصة في تقديم أحدث الحلول التقنية المبتكرة، نعمل بشغف لتمكين الشركات والأفراد من قيادة التطور بخطوات واثقة، من خلال حلول ذكية تُلبّي احتياجاتهم وتتجاوز تطلعاتهم. ننطلق من إيمان راسخ بأن التكنولوجيا هي المحرك الأساسي للنمو والتميّز؛ لذا نكرّس خبراتنا لتحويل الأفكار الطموحة إلى حلول عملية متكاملة تساهم في تطوير الأعمال، رفع كفاءة الأداء، وبناء مستقبل تقني واعد.',
  introBodyEn:
    'We specialize in delivering modern, innovative technology solutions, working passionately to empower companies and individuals to lead digital progress with confidence. Grounded in the conviction that technology is the core engine of growth and excellence, we dedicate our expertise to turning ambitious ideas into integrated practical solutions that elevate performance and build a promising digital future.',

  aboutVisionAr: 'أن نكون شريككم التقني الموثوق والمفضّل نحو الريادة والنجاح.',
  aboutVisionEn: 'To be your trusted and preferred technology partner toward leadership and success.',
  aboutMissionAr:
    'تحويل الأفكار الطموحة إلى حلول تقنية عملية متكاملة تصنع الفرق، وتطوّر الأعمال، وترفع كفاءة الأداء.',
  aboutMissionEn:
    'Transforming ambitious ideas into practical, integrated technology solutions that make a real difference, grow businesses, and elevate efficiency.',

  aboutValuesAr: [
    {
      title: 'أمان وموثوقية',
      description:
        'حماية وأمان واهتمام كامل بخصوصية البيانات واستقرار الشبكات والأنظمة لتعمل أعمالك بثقة دون انقطاع.',
    },
    {
      title: 'حلول ذكية وابتكار دائم',
      description:
        'توظيف أحدث تقنيات الويب والذكاء الاصطناعي والحوسبة السحابية لتطوير الأعمال وتسهيل المهام ورفع الإنتاجية.',
    },
    {
      title: 'نمو الأعمال والتركيز على النتائج',
      description:
        'نصمّم كل موقع ومتجر ونظام لزيادة فرص المبيعات، تعزيز الثقة والمصداقية، والوصول إلى عملاء جدد على مدار الساعة.',
    },
    {
      title: 'شراكة موثوقة ودعم مستمر',
      description:
        'جودة عالية ومرافقة مستمرة بعد الإطلاق مع إمكانيات متقدمة للتطوير والتوسع المستقبلي مع نمو مشروعك.',
    },
  ],
  aboutValuesEn: [
    {
      title: 'Security & Reliability',
      description:
        'Data privacy, hardened systems, and dependable network stability so your organization operates with uninterrupted confidence.',
    },
    {
      title: 'Smart Solutions & Continuous Innovation',
      description:
        'Modern web technologies, applied AI, and cloud architecture engineered to simplify daily tasks and boost productivity.',
    },
    {
      title: 'Business Growth & Real Results',
      description:
        'Every website, store, and system is built to expand sales opportunities, strengthen credibility, and reach new customers 24/7.',
    },
    {
      title: 'Trusted Partnership & Ongoing Support',
      description:
        'High-craft delivery backed by lasting post-launch support and scalable foundations ready for future expansion.',
    },
  ],

  whyUsTitleAr: 'لماذا تثق الشركات الطموحة في «تقنية متقدمة» لبناء حضورها وبنيتها التقنية؟',
  whyUsTitleEn: 'Why Ambitious Businesses Trust Advanced Technology',
  whyUsItems: [
    {
      id: 'w1',
      number: '01',
      titleAr: 'حضور دائم ومبيعات لا تتوقف 24/7',
      titleEn: '24/7 Digital Presence & Always-On Sales',
      descAr:
        'مواقع ومتاجر إلكترونية تعرض خدماتك ومنتجاتك وأسعارك بطريقة منظمة وتستقبل الطلبات حتى خارج ساعات العمل.',
      descEn:
        'Websites and online stores that showcase your services and products clearly and capture customer orders around the clock.',
    },
    {
      id: 'w2',
      number: '02',
      titleAr: 'سرعة وتجربة مستخدم تعزّز الثقة',
      titleEn: 'Speed & UX That Build Instant Credibility',
      descAr:
        'تصميم عصري متجاوب مع الهواتف والأجهزة اللوحية والحواسيب، بأداء فائق يعكس احترافية علامتك التجارية من أول زيارة.',
      descEn:
        'Modern interfaces responsive across phones, tablets, and desktops—engineered for fast loading and immediate brand authority.',
    },
    {
      id: 'w3',
      number: '03',
      titleAr: 'منظومة واحدة للبرمجيات والبنية التحتية',
      titleEn: 'Unified Software, Networks & Security Partner',
      descAr:
        'نجمع لك تطوير المواقع والمتاجر والأنظمة الإدارية مع الشبكات وكاميرات المراقبة والذكاء الاصطناعي تحت شريك واحد موثوق.',
      descEn:
        'Web platforms, e-commerce, admin systems, structured networks, surveillance, and AI aligned under one accountable engineering team.',
    },
    {
      id: 'w4',
      number: '04',
      titleAr: 'حماية متقدمة وقابلية للتوسع المستقبلي',
      titleEn: 'Built-In Security & Room to Scale',
      descAr:
        'تنظيم دقيق للبيانات، وحماية واهتمام بخصوصية عملائك، ولوحة تحكم تمنحك استقلالية كاملة وإمكانيات مفتوحة للنمو.',
      descEn:
        'Structured data organization, strict privacy protection, and bilingual admin controls engineered to grow with your enterprise.',
    },
  ],

  approachTitleAr: 'منهجية واضحة تحوّل فكرتك إلى تجربة رقمية متكاملة تصنع الفرق',
  approachTitleEn: 'Four Clear Stages From Idea to Practical Digital Impact',
  approachSteps: [
    {
      id: 's1',
      step: '01',
      titleAr: 'فهم النشاط ورسم خطة الحل',
      titleEn: 'Business Discovery & Solution Blueprint',
      descAr:
        'ندرس طبيعة مشروعك وجمهورك وأهدافك التشغيلية لنحدّد الحل التقني الأنسب الذي يحقق أعلى عائد ووضوح.',
      descEn:
        'We analyze your business model, audience, and operational needs to define a clear, high-impact technical roadmap.',
    },
    {
      id: 's2',
      step: '02',
      titleAr: 'تصميم عصري وبرمجة بأحدث التقنيات',
      titleEn: 'Modern Design & Clean Engineering',
      descAr:
        'ننفّذ واجهات متجاوبة تعكس هوية نشاطك، وأنظمة برمجية أو بنية شبكية ومراقبة بمعايير جودة عالية.',
      descEn:
        'We build responsive interfaces reflecting your identity alongside clean software architecture and structured infrastructure.',
    },
    {
      id: 's3',
      step: '03',
      titleAr: 'اختبار السرعة والأمان والتوافق الكامل',
      titleEn: 'Speed, Security & Cross-Device QA',
      descAr:
        'نختبر الأداء وحماية البيانات وتجربة الاستخدام على الهواتف والأجهزة اللوحية والحواسيب لضمان انطلاقة مثالية.',
      descEn:
        'We verify loading speed, data security, and responsive UX across mobile, tablet, and desktop before launch.',
    },
    {
      id: 's4',
      step: '04',
      titleAr: 'الإطلاق والتسليم والدعم المستمر',
      titleEn: 'Launch, Handover & Continuous Support',
      descAr:
        'نُطلق مشروعك للعالم مع تدريب عملي على الإدارة ودعم تقني مستمر يرافق توسّع أعمالك مستقبلاً.',
      descEn:
        'We launch your platform smoothly with practical management handover and dependable ongoing support as you expand.',
    },
  ],

  ctaTitleAr: 'استثمر اليوم في حضورك الرقمي… واصنع فرص الغد',
  ctaTitleEn: "Invest in Your Digital Presence Today… Shape Tomorrow's Opportunities",
  ctaSubtitleAr:
    'اجعل مشروعك متاحاً للعالم ولا تجعل ساعات العمل تحدّ من فرص نموّك. تواصل معنا الآن لبدء موقعك الإلكتروني أو متجرك أو منظومتك التقنية المتكاملة.',
  ctaSubtitleEn:
    'Make your business accessible worldwide and stop letting working hours cap your growth. Contact us today to launch your website, online store, or integrated technical stack.',
  ctaButtonAr: 'ابدأ حضورك الرقمي معنا',
  ctaButtonEn: 'Start Your Digital Presence',
  /* Main Hero Visual Studio Defaults (preserves exact live 3D look until switched) */
  heroMode: '3d',
  heroBackdropUrl: '/src/assets/images/hero_studio_centerpiece_1796852141384.jpg',
  heroMobileBackdropUrl: '/src/assets/images/hero_executive_mobile_1797138653651.jpg',
  heroBackdropOpacity: 12,
  heroBackdropBrightness: 100,
  heroBackdropContrast: 100,
  heroBackdropBlur: 0,
  heroOverlayOpacity: 100,
  heroOverlayColor: '#040B16',
  heroFocalPoint: 'center center',
  heroMobileFocalPoint: 'center center',
  heroMobileHeight: 'balanced',
  heroTextAlign: 'center',
  hero3DOpacity: 100,
  heroShow3D: true,
  heroShowEyebrow: true,
  heroShowHighlights: true,
  heroShowScrollCue: true,
  /* Independent Footer Hero Visual Studio Defaults (preserves exact classic look until switched) */
  footerHeroMode: 'classic',
  footerLayout: 'vertical',
  footerHeroImageUrl: '/src/assets/images/footer_horizon_pro_1797135584882.jpg',
  footerHeroMobileImageUrl: '/src/assets/images/footer_horizon_mobile_1797138651331.jpg',
  footerHeroOpacity: 72,
  footerHeroBrightness: 95,
  footerHeroContrast: 105,
  footerHeroBlur: 0,
  footerHeroOverlayOpacity: 70,
  footerHeroOverlayColor: '#040E1A',
  footerHeroFocalPoint: 'center center',
  footerHeroMobileFocalPoint: 'center bottom',
  footerHeroShowBanner: false,
  footerHeroTitleAr: 'شريكك التقني الموثوق نحو مستقبل رقمي متكامل',
  footerHeroTitleEn: 'Your Trusted Technology Partner for a Resilient Digital Future',
  footerHeroSubtitleAr:
    'نبني معكم المواقع والأنظمة والبنية التحتية الذكية بأعلى معايير الجودة والاستدامة.',
  footerHeroSubtitleEn:
    'Engineering websites, enterprise platforms, and intelligent infrastructure built to scale.',
  footerHeroCtaAr: 'ابدأ مشروعك الآن',
  footerHeroCtaEn: 'Start Your Project',
  /* Section Visuals */
  introImageUrl: '/src/assets/images/intro_workspace_arch_1796781054206.jpg',
  approachBackdropUrl: '/src/assets/images/service_network_datacenter_1796781054805.jpg',
  techShowcaseImageUrl: '/src/assets/images/digital_platform_showcase_1796945678659.jpg',
  ctaBackdropUrl: '/src/assets/images/cta_tech_horizon_1796781055521.jpg',
};

export const PRO_HERO_IMAGE_URL = '/src/assets/images/hero_executive_pro_1797135585290.jpg';
export const PRO_HERO_MOBILE_IMAGE_URL = '/src/assets/images/hero_executive_mobile_1797138653651.jpg';
export const PRO_FOOTER_HERO_IMAGE_URL = '/src/assets/images/footer_horizon_pro_1797135584882.jpg';
export const PRO_FOOTER_HERO_MOBILE_IMAGE_URL = '/src/assets/images/footer_horizon_mobile_1797138651331.jpg';

// 8 verified core services directly published on Advanced Technology's official Facebook page
export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'srv-web',
    slug: 'web-design-development',
    category: 'software',
    titleAr: 'تصميم وتطوير المواقع الإلكترونية',
    titleEn: 'Web Design & Development',
    shortDescAr:
      'مواقع عصرية ومتجاوبة تعكس هوية أعمالكم وتمنحكم حضوراً رقمياً مميزاً يعزّز الثقة ويجذب عملاء جدد على مدار الساعة.',
    shortDescEn:
      'Modern, responsive websites reflecting your brand identity—built for speed, credibility, and 24/7 customer acquisition.',
    problemAr:
      'الموقع التقليدي محدود التصميم أو البطيء في التصفح لا يعكس حجم طموح شركتك، ويُضعف ثقة العملاء ويُضيّع فرصاً حقيقية على الهواتف الذكية.',
    problemEn:
      'Traditional, slow, or poorly adapted websites weaken brand credibility, frustrate mobile visitors, and miss daily business opportunities.',
    solutionAr:
      'نصمّم ونطوّر مواقع احترافية بأحدث لغات وتقنيات الويب، متوافقة تماماً مع الهواتف والأجهزة اللوحية والحواسيب، مع حماية للبيانات وسرعة فائقة ولوحة تحكم مرنة.',
    solutionEn:
      'We design and engineer custom websites using modern web stacks with full mobile/tablet/desktop responsiveness, strong data security, rapid loading, and full CMS control.',
    benefitsAr: [
      'تصميم مواقع عصرية ومتجاوبة مع جميع الأجهزة',
      'برمجة احترافية بأحدث لغات وتقنيات الويب',
      'حماية وأمان واهتمام بخصوصية البيانات',
      'سرعة وأداء وتجربة استخدام مميزة',
      'توافق كامل مع الهواتف والأجهزة اللوحية والحواسيب',
    ],
    benefitsEn: [
      'Modern responsive design tailored to your business identity',
      'Clean engineering with modern web languages and standards',
      'Strong security and full attention to data privacy',
      'Fast loading speeds and effortless user experience',
      'Full compatibility across phones, tablets, and desktops',
    ],
    imageUrl: '/src/assets/images/service_web_systems_1796781053832.jpg',
    sortOrder: 1,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'srv-ecommerce',
    slug: 'ecommerce-online-stores',
    category: 'software',
    titleAr: 'المتاجر الإلكترونية وحلول التجارة الرقمية',
    titleEn: 'E-Commerce & Online Store Platforms',
    shortDescAr:
      'تخيّل أن مشروعك يستقبل الطلبات حتى وأنت نائم! متجر إلكتروني احترافي يعرض منتجاتك وأسعارك بنظام ويفتح تجارتك للعملاء في أي مكان 24/7.',
    shortDescEn:
      'Imagine your business receiving orders even while you sleep—a structured online store showcasing products and prices to customers anywhere 24/7.',
    problemAr:
      'الاعتماد على ساعات العمل المحدودة أو الرسائل العشوائية يُبطئ المبيعات ويصعّب عرض المنتجات والأسعار بوضوح، مما يحدّ من فرص نمو تجارتك.',
    problemEn:
      'Relying on fixed store hours or scattered chat messages slows down purchases, hides product catalogs, and caps your market reach.',
    solutionAr:
      'نبني لك متجراً إلكترونياً احترافياً متجاوباً مع الجوال، يعرض منتجاتك وتصنيفاتك وأسعارك بشكل منظم، ويُسهّل عملية الطلب والتواصل مع لوحة إدارة كاملة للطلبات والمخزون.',
    solutionEn:
      'We build mobile-first e-commerce storefronts with organized product/price catalogs, streamlined ordering and customer communication, and full order management controls.',
    benefitsAr: [
      'استقبال الطلبات إلكترونياً على مدار الساعة 24/7',
      'عرض المنتجات والأسعار بطريقة منظمة وواضحة',
      'الوصول إلى العملاء من أي مكان دون قيود جغرافية',
      'تسهيل عملية الشراء والتواصل المباشر مع العملاء',
      'فرص أكبر لتطوير تجارتك وتوسيع أعمالك مستقبلاً',
    ],
    benefitsEn: [
      'Automated 24/7 online order intake beyond business hours',
      'Clean, structured presentation of products and pricing',
      'Reach customers anywhere without geographic barriers',
      'Frictionless shopping flow and direct buyer communication',
      'Scalable foundation built to expand sales and inventory',
    ],
    imageUrl: '/src/assets/images/service_ecommerce_store_1796944612700.jpg',
    sortOrder: 2,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'srv-systems',
    slug: 'administrative-digital-systems',
    category: 'software',
    titleAr: 'الأنظمة الإدارية وحلول الشركات',
    titleEn: 'Administrative Systems & Enterprise Software',
    shortDescAr:
      'أنظمة ذكية وتطبيقات ويب مخصصة لتنظيم الأعمال، وإدارة العمليات الداخلية، وتحسين كفاءة الأداء بدقة ووضوح.',
    shortDescEn:
      'Smart custom web applications and management systems that organize workflows, centralize operations, and boost team efficiency.',
    problemAr:
      'الاعتماد على الملفات المتفرقة أو الإجراءات اليدوية يسبّب تضارب البيانات وبطء متابعة الطلبات وتراجع كفاءة العمل اليومي.',
    problemEn:
      'Scattered spreadsheets and manual processes lead to inconsistent records, slow approvals, and limited visibility over operations.',
    solutionAr:
      'نطوّر أنظمة إدارية وتطبيقات ويب مركزية بصلاحيات دقيقة وسجلات منظمة ولوحات تقارير فورية مصمّمة خصيصاً لطبيعة عمل شركتك.',
    solutionEn:
      'We engineer centralized management systems and web apps featuring role-based access control, structured data records, and real-time operational reporting.',
    benefitsAr: [
      'تنظيم الأعمال والبيانات في قاعدة موحدة وآمنة',
      'إدارة العمليات اليومية وصلاحيات الفرق بدقة',
      'تقارير وإحصاءات فورية تدعم اتخاذ القرار',
      'رفع كفاءة الأداء وتقليل الأخطاء اليدوية',
    ],
    benefitsEn: [
      'Centralized, protected database for business records',
      'Granular multi-role access and workflow tracking',
      'Real-time operational reports for faster decisions',
      'Higher team efficiency with fewer manual errors',
    ],
    imageUrl: '/src/assets/images/intro_workspace_arch_1796781054206.jpg',
    sortOrder: 3,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'srv-networks-surveillance',
    slug: 'networks-surveillance-systems',
    category: 'infrastructure',
    titleAr: 'الشبكات وكاميرات المراقبة وأنظمة الأمان',
    titleEn: 'Networks & Surveillance Systems',
    shortDescAr:
      'حلول متكاملة للشبكات المؤسسية وغرف الخوادم وأنظمة كاميرات المراقبة عالية الدقة لتعزيز الاتصال والأمان في منشأتك.',
    shortDescEn:
      'Integrated enterprise networking, server rooms, and HD IP surveillance installations built to strengthen connectivity and facility security.',
    problemAr:
      'الانقطاعات المتكررة في الشبكة أو ضعف تغطية المراقبة يسبّبان توقف الأعمال وترك ثغرات أمنية في المرافق والفروع.',
    problemEn:
      'Unstructured wiring, network downtime, and blind spots in camera coverage disrupt daily operations and weaken site security.',
    solutionAr:
      'نخطّط وننفّذ الشبكات الداخلية وغرف الخوادم مع تقسيم VLANs، ونركّب كاميرات مراقبة IP عالية الدقة برؤية ليلية ووحدات تسجيل آمنة ومتابعة مشفّرة.',
    solutionEn:
      'We architect structured LAN/WAN networks and server racks paired with night-vision IP surveillance, redundant NVR retention, and encrypted monitoring.',
    benefitsAr: [
      'تعزيز استقرار الاتصال الداخلي والخارجي وتنظيم الكبائن',
      'تغطية شاملة بكاميرات عالية الدقة دون زوايا عمياء',
      'تسجيل موثوق وإدارة مركزية آمنة عن بُعد',
      'تأمين نقاط الشبكة وقنوات البث ضد الوصول غير المصرح',
    ],
    benefitsEn: [
      'Stable enterprise connectivity with documented rack layouts',
      'Calculated HD camera coverage eliminating critical blind spots',
      'Reliable NVR recording with encrypted remote monitoring',
      'Protected network access policies across all departments',
    ],
    imageUrl: '/src/assets/images/service_network_datacenter_1796781054805.jpg',
    sortOrder: 4,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'srv-cloud',
    slug: 'cloud-computing-solutions',
    category: 'infrastructure',
    titleAr: 'الحوسبة السحابية والاستضافة المؤسسية',
    titleEn: 'Cloud Computing & Enterprise Hosting',
    shortDescAr:
      'بنية سحابية واستضافة عالية التوافر مع نسخ احتياطي آلي يحمي بياناتك ويبقي مواقعك وأنظمتك متاحة لعملائك دون توقف.',
    shortDescEn:
      'High-availability cloud computing and hosting environments with automated backups to keep platforms online and protected.',
    problemAr:
      'الخوادم غير المهيأة أو غياب النسخ الاحتياطي يعرّض المواقع والمتاجر والأنظمة الإدارية للتوقف المفاجئ أو فقدان البيانات.',
    problemEn:
      'Unoptimized servers and missing backup policies expose websites, stores, and internal systems to outages or data loss.',
    solutionAr:
      'نهيّئ بيئات حوسبة سحابية مستقرة مع نسخ احتياطي مجدول، وشهادات تشفير SSL، وتوزيع سريع يضمن استجابة فورية في كل وقت.',
    solutionEn:
      'We architect resilient cloud infrastructure featuring automated backups, end-to-end SSL encryption, and tuned edge delivery.',
    benefitsAr: [
      'توافر عالٍ وسرعة وصول لمواقعك ومتاجرك 24/7',
      'نسخ احتياطي مجدول واستعادة سريعة للبيانات',
      'تشفير الاتصال بشهادات SSL وأمان سحابي محكم',
      'مرونة في ترقية الموارد مع توسّع عدد عملائك',
    ],
    benefitsEn: [
      'High availability for websites and online stores 24/7',
      'Automated scheduled backups and verified recovery',
      'End-to-end TLS encryption and hardened cloud policies',
      'Elastic resource scaling as traffic and demand grow',
    ],
    imageUrl: '/src/assets/images/cta_tech_horizon_1796781055521.jpg',
    sortOrder: 5,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'srv-ai',
    slug: 'artificial-intelligence-solutions',
    category: 'intelligence',
    titleAr: 'حلول وتقنيات الذكاء الاصطناعي',
    titleEn: 'Artificial Intelligence Solutions',
    shortDescAr:
      'توظيف التقنيات الذكية لتطوير الأعمال وتسهيل المهام اليومية ورفع الإنتاجية بأسلوب عملي وآمن يتكامل مع أنظمتك.',
    shortDescEn:
      'Practical applied AI solutions engineered to accelerate daily tasks, automate workflows, and elevate organizational productivity.',
    problemAr:
      'تراكم المهام المتكررة والاستفسارات والمستندات يستهلك ساعات طويلة من وقت فريقك ويُبطئ سرعة الاستجابة للعملاء.',
    problemEn:
      'Repetitive inquiries, manual triage, and unstructured records consume valuable staff hours and slow customer responses.',
    solutionAr:
      'نوظّف حلول الذكاء الاصطناعي في حالات استخدام عملية ملموسة: أتمتة الردود، تحليل وتلخيص البيانات، وربط المساعدات الذكية بأنظمة شركتك بخصوصية كاملة.',
    solutionEn:
      'We deploy scoped AI tools for real business utility—smart triage, document intelligence, and secure workflow automation integrated with your systems.',
    benefitsAr: [
      'تسهيل المهام اليومية وأتمتة الأعمال المتكررة',
      'رفع الإنتاجية وتسريع الاستجابة للعملاء',
      'تحليل وتلخيص البيانات والمستندات بدقة عالية',
      'تكامل آمن مع أنظمتك مع حفظ خصوصية البيانات',
    ],
    benefitsEn: [
      'Streamlined daily operations and automated repetitive work',
      'Higher team productivity and faster client turnaround',
      'Accurate document analysis and structured summaries',
      'Secure integration with clear data privacy controls',
    ],
    imageUrl: '/src/assets/images/digital_platform_showcase_1796945678659.jpg',
    sortOrder: 6,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'srv-iot',
    slug: 'iot-smart-systems',
    category: 'intelligence',
    titleAr: 'إنترنت الأشياء والأنظمة الذكية (IoT)',
    titleEn: 'IoT & Smart Connected Systems',
    shortDescAr:
      'ربط الأجهزة والحساسات الذكية بلوحة متابعة مركزية تمنحك اتصالاً لحظياً وتحكماً ذكياً وتنبيهات استباقية للمرافق.',
    shortDescEn:
      'Connecting smart devices and facility sensors into a unified control hub for live monitoring and proactive operational alerts.',
    problemAr:
      'صعوبة متابعة حالة الأجهزة والمرافق عن بُعد أو ربط المستشعرات الميدانية بلوحات المتابعة الإدارية والتقنية.',
    problemEn:
      'Disconnected equipment and sensors prevent real-time visibility and delay response to operational anomalies.',
    solutionAr:
      'نصمّم ونربط حلول إنترنت الأشياء (IoT) لجمع القراءات الحية وعرضها مع تنبيهات ذكية عبر شبكتك الداخلية أو السحابية.',
    solutionEn:
      'We connect field sensors and smart controllers into clean live dashboards with automated threshold alerts.',
    benefitsAr: [
      'متابعة لحظية لحالة المرافق والأجهزة المتصلة',
      'تنبيهات استباقية مبكرة قبل تفاقم الأعطال',
      'تكامل سلس مع الشبكة الداخلية للمنشأة',
      'لوحات عرض واضحة وسهلة التحكم لفرق التشغيل',
    ],
    benefitsEn: [
      'Real-time visibility across connected devices and facilities',
      'Early proactive alerts before disruptions escalate',
      'Seamless integration with your local or cloud network',
      'Clear control interfaces tailored for operations teams',
    ],
    imageUrl: '/src/assets/images/service_surveillance_smart_1796781055204.jpg',
    sortOrder: 7,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'srv-cybersecurity',
    slug: 'cybersecurity-hardening',
    category: 'intelligence',
    titleAr: 'الأمن السيبراني وحماية الأنظمة',
    titleEn: 'Cybersecurity & System Protection',
    shortDescAr:
      'حماية متقدمة لمواقعك ومتاجرك وشبكاتك ضد الثغرات والاختراقات مع ضبط الصلاحيات لصون بيانات عملائك ومؤسستك.',
    shortDescEn:
      'Advanced protection for websites, stores, and networks—enforcing strict permissions and hardening to safeguard client and company data.',
    problemAr:
      'الإعدادات الافتراضية أو ضعف الحماية في المواقع والشبكات يجعل البيانات الحساسة عرضة للاختراق أو التوقف غير المتوقع.',
    problemEn:
      'Weak security posture and default configurations expose sensitive business and customer records to breaches.',
    solutionAr:
      'نطبّق معايير أمن سيبراني متقدمة تشمل تقييد الصلاحيات، وحماية قواعد البيانات، وتشفير الجلسات، ومراجعة الشبكات والواجهات.',
    solutionEn:
      'We implement defense-in-depth hardening covering access policies, database protection, encrypted sessions, and network reviews.',
    benefitsAr: [
      'حماية بيانات المؤسسة والعملاء وخصوصيتها',
      'تقليص الثغرات في المواقع والتطبيقات والشبكات',
      'مراجعة الصلاحيات وسجلات النشاط والدخول',
      'تعزيز ثقة العملاء في استقرار وأمان منصاتك',
    ],
    benefitsEn: [
      'Stronger protection for company and customer privacy',
      'Reduced attack surface across web and network layers',
      'Verified role-based permissions and activity auditing',
      'Higher client trust in the safety of your digital platforms',
    ],
    imageUrl: '/src/assets/images/portfolio_smart_surveillance_1796945681167.jpg',
    sortOrder: 8,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
];

// Showcase sample portfolio projects (fully editable, deletable & replaceable from Admin Dashboard)
export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: 'proj-corporate-portal',
    slug: 'al-ofoq-corporate-portal',
    titleAr: 'بوابة الأفق التجارية ثنائية اللغة',
    titleEn: 'Al-Ofoq Bilingual Corporate Portal',
    summaryAr:
      'موقع مؤسسي متكامل بتصميم عصري متجاوب ولوحة تحكم لإدارة الخدمات والمنتجات وطلبات الشراكة على مدار الساعة.',
    summaryEn:
      'Bespoke bilingual corporate web platform featuring responsive design, service directories, and a self-managed admin portal.',
    challengeAr:
      'كانت الشركة تعتمد على واجهة تقليدية بطيئة غير متوافقة مع الهواتف، مما تسبّب في تراجع استفسارات العملاء وصعوبة تحديث العروض.',
    challengeEn:
      'The company relied on an outdated slow site with poor mobile usability, reducing incoming inquiries and making updates difficult.',
    solutionAr:
      'صمّمنا وطوّرنا بوابة ويب سريعة تدعم العربية والإنجليزية مع هيكلة SEO متقدمة، ونماذج تواصل ذكية، ولوحة تحكم تمنح الفريق استقلالية كاملة.',
    solutionEn:
      'We engineered a fast RTL/LTR corporate platform with technical SEO architecture, direct lead routing, and an intuitive CMS dashboard.',
    categoryAr: 'المواقع الإلكترونية',
    categoryEn: 'Web Platforms',
    categorySlug: 'software',
    clientName: 'مجموعة الأفق للتجارة (نموذج عرض)',
    completionYear: '2026',
    imageUrl: '/src/assets/images/portfolio_corporate_portal_1796945679558.jpg',
    galleryUrls: [
      '/src/assets/images/portfolio_corporate_portal_1796945679558.jpg',
      '/src/assets/images/service_web_systems_1796781053832.jpg',
    ],
    deliverablesAr: [
      'تصميم واجهة متجاوبة للجوال والكمبيوتر',
      'لوحة تحكم ثنائية اللغة للمحتوى',
      'حماية بيانات وتهيئة SEO شاملة',
    ],
    deliverablesEn: [
      'Mobile-First Responsive UI',
      'Bilingual Admin Content Console',
      'Security Hardening & Technical SEO',
    ],
    impactSummaryAr: 'توحيد الحضور الرقمي للمؤسسة وتسهيل وصول العملاء وطلب الخدمات على مدار الساعة.',
    impactSummaryEn: 'Unified corporate credibility with faster mobile access and streamlined 24/7 client inquiries.',
    isFeatured: true,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'proj-ecommerce-247',
    slug: 'nokhbah-247-ecommerce-store',
    titleAr: 'متجر نخبة الإلكتروني للطلبات 24/7',
    titleEn: 'Nokhbah 24/7 E-Commerce Storefront',
    summaryAr:
      'متجر إلكتروني متكامل يعرض المنتجات والتصنيفات والأسعار بوضوح ويستقبل الطلبات مباشرة من الهواتف والحواسيب طوال اليوم.',
    summaryEn:
      'Mobile-first online retail storefront organizing product catalogs and pricing to capture customer orders around the clock.',
    challengeAr:
      'كان عرض المنتجات عبر الرسائل المتفرقة يستنزف وقت الفريق ويؤخر إتمام الطلبات خارج ساعات الدوام الرسمي.',
    challengeEn:
      'Managing product catalogs over manual chat threads slowed down ordering and missed after-hours sales opportunities.',
    solutionAr:
      'بنينا متجراً إلكترونياً سريعاً ببطاقات منتجات واضحة، وسلة شراء مبسّطة، وربط مباشر مع واتساب ولوحة إدارة للطلبات والمخزون.',
    solutionEn:
      'We launched a streamlined storefront with structured categories, quick checkout, WhatsApp order sync, and centralized order tracking.',
    categoryAr: 'المتاجر الإلكترونية',
    categoryEn: 'E-Commerce Stores',
    categorySlug: 'software',
    clientName: 'نخبة للتجزئة الحديثة (نموذج عرض)',
    completionYear: '2026',
    imageUrl: '/src/assets/images/portfolio_ecommerce_app_1796945678660.jpg',
    galleryUrls: [
      '/src/assets/images/portfolio_ecommerce_app_1796945678660.jpg',
      '/src/assets/images/service_ecommerce_store_1796944612700.jpg',
    ],
    deliverablesAr: [
      'كتالوج منتجات وأسعار منظم',
      'استقبال الطلبات إلكترونياً 24/7',
      'لوحة متابعة الطلبات والمخزون',
    ],
    deliverablesEn: [
      'Structured Product & Pricing Catalog',
      '24/7 Automated Order Intake',
      'Inventory & Order Admin Panel',
    ],
    impactSummaryAr: 'توسيع المبيعات خارج ساعات العمل الرسمية وتقليص خطوات الشراء للعملاء على الهواتف.',
    impactSummaryEn: 'Enabled round-the-clock sales capture and shortened mobile checkout from minutes to seconds.',
    isFeatured: true,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'proj-enterprise-erp',
    slug: 'madar-enterprise-management-suite',
    titleAr: 'نظام مدار للإدارة والعمليات المؤسسية',
    titleEn: 'Madar Enterprise Management Suite',
    summaryAr:
      'منصة إدارية مركزية لتنظيم الفواتير، الطلبات، صلاحيات الموظفين، والتقارير الفورية لعدة أقسام وفروع من لوحة واحدة.',
    summaryEn:
      'Centralized internal web application unifying operations, billing, multi-role permissions, and live executive reports.',
    challengeAr:
      'تشتّت السجلات بين جداول منفصلة أدّى إلى تأخر التقارير الشهرية وتكرار الإدخالات اليدوية بين الإدارات.',
    challengeEn:
      'Fragmented spreadsheets across departments delayed executive reporting and created costly manual data entry errors.',
    solutionAr:
      'طوّرنا نظام ويب إدارياً متكاملاً بصلاحيات متدرجة، وسجل تدقيق للعمليات، ولوحة مؤشرات لحظية تعمل بكفاءة عالية.',
    solutionEn:
      'We delivered a role-governed management dashboard featuring audit trails, unified databases, and live operational charts.',
    categoryAr: 'الأنظمة الإدارية',
    categoryEn: 'Management Systems',
    categorySlug: 'software',
    clientName: 'شركة مدار للخدمات اللوجستية (نموذج عرض)',
    completionYear: '2026',
    imageUrl: '/src/assets/images/portfolio_admin_erp_1796945679279.jpg',
    galleryUrls: [
      '/src/assets/images/portfolio_admin_erp_1796945679279.jpg',
      '/src/assets/images/intro_workspace_arch_1796781054206.jpg',
    ],
    deliverablesAr: [
      'إدارة صلاحيات متعددة المستويات',
      'تقارير تشغيلية ومالية لحظية',
      'قاعدة بيانات مركزية محمية',
    ],
    deliverablesEn: [
      'Granular Role-Based Access Control',
      'Live Operational & Financial Reports',
      'Protected Centralized Database',
    ],
    impactSummaryAr: 'تنظيم سير العمل اليومي ورفع سرعة استخراج التقارير الإدارية بدقة عالية.',
    impactSummaryEn: 'Standardized daily workflows and replaced manual compilation with instant accurate reporting.',
    isFeatured: false,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'proj-network-datacenter',
    slug: 'al-riada-network-infrastructure',
    titleAr: 'تأسيس شبكة مؤسسية وغرفة خوادم مركزية',
    titleEn: 'Enterprise Network & Server Room Modernization',
    summaryAr:
      'إعادة هيكلة البنية الشبكية لمقر متعدد الطوابق مع تنظيم خزائن الخوادم وتقسيم VLAN وتوزيع Wi-Fi مؤسسي عالي الثبات.',
    summaryEn:
      'Structured cabling, dressed server cabinets, VLAN segmentation, and high-availability Wi-Fi across a multi-floor headquarters.',
    challengeAr:
      'الانقطاعات المتكررة وتداخل الكابلات كانا يؤثران على استقرار الأنظمة المحاسبية واتصال الأقسام الداخلية.',
    challengeEn:
      'Unorganized cabling and flat network routing caused frequent interruptions across critical internal software systems.',
    solutionAr:
      'نفّذنا مخططاً شبكياً معيارياً بربط ألياف ضوئية، وعزل شبكات الأقسام، وتوثيق كامل لجميع المنافذ والخزائن.',
    solutionEn:
      'We deployed fiber uplinks, segmented department VLANs, dressed patch cabinets, and delivered full topology documentation.',
    categoryAr: 'الشبكات والبنية التحتية',
    categoryEn: 'Networks & Infrastructure',
    categorySlug: 'infrastructure',
    clientName: 'مجمع الريادة الإداري (نموذج عرض)',
    completionYear: '2025',
    imageUrl: '/src/assets/images/portfolio_network_room_1796945678906.jpg',
    galleryUrls: [
      '/src/assets/images/portfolio_network_room_1796945678906.jpg',
      '/src/assets/images/service_network_datacenter_1796781054805.jpg',
    ],
    deliverablesAr: [
      'تجهيز وترتيب راكات الخوادم',
      'تمديدات منظمة وتقسيم VLANs',
      'جدار حماية وسياسات وصول آمنة',
    ],
    deliverablesEn: [
      'Structured Server Rack Cabinets',
      'VLAN Segmentation & Fiber Links',
      'Firewall & Access Governance',
    ],
    impactSummaryAr: 'استقرار مستمر للشبكة الداخلية وسهولة الصيانة والتوسع المستقبلي للمنشأة.',
    impactSummaryEn: 'Delivered dependable office-wide uptime with clean documentation ready for future expansion.',
    isFeatured: false,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'proj-smart-surveillance',
    slug: 'aman-smart-ip-surveillance',
    titleAr: 'منظومة المراقبة المركزية IP والأمان الذكي',
    titleEn: 'Centralized IP Surveillance & Smart Security Suite',
    summaryAr:
      'تصميم وتنفيذ شبكة كاميرات مراقبة IP عالية الدقة برؤية ليلية وغرفة متابعة مركزية مع تخزين احتياطي ووصول مشفّر.',
    summaryEn:
      'High-definition night-vision IP camera grid integrated into a central security control room with redundant encrypted storage.',
    challengeAr:
      'وجود زوايا غير مغطاة وضعف دقة التسجيل الليلي في المداخل والمستودعات الحيوية.',
    challengeEn:
      'Critical entrances and storage zones suffered from blind spots and low-clarity night footage.',
    solutionAr:
      'أجرينا مسحاً هندسياً للزوايا وركّبنا كاميرات IP داخلية وخارجية مرتبطة بمسجلات NVR احتياطية وصلاحيات مشاهدة محمية.',
    solutionEn:
      'We mapped full optical coverage, deployed indoor/outdoor IP cameras with redundant NVR arrays, and locked down remote feeds.',
    categoryAr: 'كاميرات المراقبة وIoT',
    categoryEn: 'Surveillance & IoT',
    categorySlug: 'surveillance',
    clientName: 'مخازن الإمداد المركزية (نموذج عرض)',
    completionYear: '2025',
    imageUrl: '/src/assets/images/portfolio_smart_surveillance_1796945681167.jpg',
    galleryUrls: [
      '/src/assets/images/portfolio_smart_surveillance_1796945681167.jpg',
      '/src/assets/images/service_surveillance_smart_1796781055204.jpg',
    ],
    deliverablesAr: [
      'تغطية كاملة بكاميرات IP ليلية',
      'غرفة مراقبة مركزية وتسجيل NVR',
      'وصول مشفّر وتنبيهات حركة ذكية',
    ],
    deliverablesEn: [
      'Full Night-Vision IP Camera Grid',
      'Central Monitoring & NVR Retention',
      'Encrypted Access & Motion Alerts',
    ],
    impactSummaryAr: 'تأمين بصري شامل للمنشأة على مدار الساعة مع استرجاع سريع وواضح للأحداث.',
    impactSummaryEn: 'Achieved clear 24/7 site monitoring with rapid timeline search and encrypted control.',
    isFeatured: false,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'proj-ai-cloud-hub',
    slug: 'nabd-ai-cloud-automation',
    titleAr: 'منصة نبض للأتمتة الذكية والحوسبة السحابية',
    titleEn: 'Nabd AI Automation & Cloud Analytics Platform',
    summaryAr:
      'دمج حلول الذكاء الاصطناعي مع استضافة سحابية مؤمّنة لتسريع خدمة العملاء، وتلخيص التقارير، وأتمتة المهام اليومية.',
    summaryEn:
      'Applied AI workflow hub deployed on hardened cloud infrastructure to accelerate customer triage and executive summaries.',
    challengeAr:
      'تزايد حجم الاستفسارات والملفات اليومية تطلّب أداة ذكية تقلّل العمل اليدوي مع الحفاظ الكامل على خصوصية البيانات.',
    challengeEn:
      'Growing inquiry volumes and reports demanded practical automation without compromising internal data governance.',
    solutionAr:
      'بنينا منصة سحابية مؤمّنة تربط مساعداً ذكياً بقاعدة المعرفة المؤسسية مع نسخ احتياطي آلي وتشفير شامل للاتصالات.',
    solutionEn:
      'We deployed an encrypted cloud platform integrating an AI assistant with company workflows and automated daily backups.',
    categoryAr: 'الذكاء الاصطناعي والسحابة',
    categoryEn: 'AI & Cloud',
    categorySlug: 'intelligence',
    clientName: 'مؤسسة نبض للحلول المالية (نموذج عرض)',
    completionYear: '2026',
    imageUrl: '/src/assets/images/digital_platform_showcase_1796945678659.jpg',
    galleryUrls: [
      '/src/assets/images/digital_platform_showcase_1796945678659.jpg',
      '/src/assets/images/cta_tech_horizon_1796781055521.jpg',
    ],
    deliverablesAr: [
      'أتمتة ذكية للردود وتحليل التقارير',
      'بيئة سحابية عالية التوافر ونسخ احتياطي',
      'تشفير SSL وضبط صلاحيات الوصول',
    ],
    deliverablesEn: [
      'AI Inquiry Triage & Reporting Workflows',
      'High-Availability Cloud & Automated Backups',
      'End-to-End TLS & Role Permissions',
    ],
    impactSummaryAr: 'تقليص زمن معالجة الطلبات الروتينية ورفع جاهزية الفريق للتوسع الرقمي.',
    impactSummaryEn: 'Cut routine processing overhead while ensuring resilient, protected cloud uptime.',
    isFeatured: false,
    isPublished: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
];

export const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    questionAr: 'كيف أبدأ مشروعاً تقنياً مع شركة تقنية متقدمة؟',
    questionEn: 'How do we start a project with Advanced Technology?',
    answerAr:
      'يمكنك اختيار نوع مشروعك والبدء مباشرة عبر دردشة واتساب في الموقع، أو التحدث مع المستشار التقني الذكي العائم لرسم خطة مبدئية، أو مراسلتنا عبر نموذج التواصل والبريد الإلكتروني advancedtechnology7710@gmail.com.',
    answerEn:
      'Start right away via our WhatsApp project starter, chat with our floating AI Technical Advisor to map your blueprint, or reach out via the contact form and advancedtechnology7710@gmail.com.',
    sortOrder: 1,
    isPublished: true,
  },
  {
    id: 'faq-2',
    questionAr: 'ما الفرق بين الموقع الاحترافي والموقع التقليدي؟',
    questionEn: 'What is the difference between a professional website and a traditional one?',
    answerAr:
      'الموقع الاحترافي يمنحك تصميماً عصرياً يعكس هوية نشاطك، وسرعة وأداءً عاليين، وتجربة استخدام سهلة، وتوافقاً كاملاً مع الهواتف والحواسيب، إضافة إلى الحماية وإمكانيات متقدمة للتطوير المستقبلي — بخلاف المواقع التقليدية البطيئة والمحدودة.',
    answerEn:
      'A professional website delivers modern identity-aligned design, high speed, smooth UX, complete phone/tablet/desktop responsiveness, strong security, and room to grow—unlike slow, limited traditional templates.',
    sortOrder: 2,
    isPublished: true,
  },
  {
    id: 'faq-3',
    questionAr: 'هل تصمّمون متاجر إلكترونية تستقبل الطلبات على مدار الساعة؟',
    questionEn: 'Do you build online stores that receive orders 24/7?',
    answerAr:
      'نعم، نطوّر متاجر إلكترونية احترافية تعرض منتجاتك وأسعارك بشكل منظم، وتستقبل الطلبات إلكترونياً على مدار الساعة من أي مكان، مع تسهيل عملية الشراء والتواصل وإدارة الطلبات بسهولة.',
    answerEn:
      'Yes. We build professional e-commerce stores with structured product/price catalogs that accept orders 24/7 from anywhere, streamlining checkout, communication, and order management.',
    sortOrder: 3,
    isPublished: true,
  },
  {
    id: 'faq-4',
    questionAr: 'هل يمكن تعديل محتوى الموقع ومعرض المشاريع لاحقاً من لوحة التحكم؟',
    questionEn: 'Can we edit site content and portfolio projects later from the admin dashboard?',
    answerAr:
      'نعم، يأتي الموقع بلوحة تحكم مستقلة تتيح للإدارة إضافة وتعديل وحذف المشاريع والخدمات والصور والنصوص باللغتين العربية والإنجليزية، وضبط رقم واتساب ومتابعة الاستفسارات بسهولة تامة.',
    answerEn:
      'Yes. The platform includes an independent bilingual admin console allowing your team to add, edit, or delete projects, services, imagery, copy, and WhatsApp settings anytime.',
    sortOrder: 4,
    isPublished: true,
  },
];

export const DEFAULT_MEDIA_ASSETS: MediaAsset[] = [
  {
    id: 'med-fb-logo',
    name: 'الشعار الرسمي — Advanced Technology (Facebook)',
    url: '/assets/facebook/61597042212999.jpg',
    category: 'brand',
    mimeType: 'image/jpeg',
    licenseNote: 'Official Advanced Technology Facebook Page Asset',
    createdAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'med-fb-cover',
    name: 'الغلاف الرسمي — بناء المستقبل الرقمي',
    url: '/assets/facebook/122105604357568073.jpg',
    category: 'brand',
    mimeType: 'image/jpeg',
    licenseNote: 'Official Advanced Technology Facebook Page Asset',
    createdAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'med-hero-executive-pro',
    name: 'صورة الهيرو الاحترافية — المقر التقني (لابتوب 16:9)',
    url: '/src/assets/images/hero_executive_pro_1797135585290.jpg',
    category: 'hero',
    mimeType: 'image/jpeg',
    licenseNote: 'Advanced Technology Studio Hero Photography',
    createdAt: '2026-12-12T00:00:00.000Z',
  },
  {
    id: 'med-hero-executive-mobile',
    name: 'صورة الهيرو الاحترافية — المقر التقني (هاتف 9:16)',
    url: '/src/assets/images/hero_executive_mobile_1797138653651.jpg',
    category: 'hero',
    mimeType: 'image/jpeg',
    licenseNote: 'Advanced Technology Studio Mobile Hero Photography',
    createdAt: '2026-12-12T00:00:00.000Z',
  },
  {
    id: 'med-footer-horizon-pro',
    name: 'صورة هيرو التذييل الاحترافية — الأفق المعماري (لابتوب 16:9)',
    url: '/src/assets/images/footer_horizon_pro_1797135584882.jpg',
    category: 'footer',
    mimeType: 'image/jpeg',
    licenseNote: 'Advanced Technology Studio Footer Photography',
    createdAt: '2026-12-12T00:00:00.000Z',
  },
  {
    id: 'med-footer-horizon-mobile',
    name: 'صورة هيرو التذييل الاحترافية — الأفق المعماري (هاتف 9:16)',
    url: '/src/assets/images/footer_horizon_mobile_1797138651331.jpg',
    category: 'footer',
    mimeType: 'image/jpeg',
    licenseNote: 'Advanced Technology Studio Mobile Footer Photography',
    createdAt: '2026-12-12T00:00:00.000Z',
  },
  {
    id: 'med-digital-ecosystem',
    name: 'Digital Platform & Multi-Screen Ecosystem',
    url: '/src/assets/images/digital_platform_showcase_1796945678659.jpg',
    category: 'services',
    mimeType: 'image/jpeg',
    licenseNote: 'AI Studio Generated Commercial Asset',
    createdAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'med-port-portal',
    name: 'Portfolio — Corporate Web Portal',
    url: '/src/assets/images/portfolio_corporate_portal_1796945679558.jpg',
    category: 'projects',
    mimeType: 'image/jpeg',
    licenseNote: 'AI Studio Generated Commercial Asset',
    createdAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'med-port-ecom',
    name: 'Portfolio — 24/7 E-Commerce Storefront',
    url: '/src/assets/images/portfolio_ecommerce_app_1796945678660.jpg',
    category: 'projects',
    mimeType: 'image/jpeg',
    licenseNote: 'AI Studio Generated Commercial Asset',
    createdAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'med-port-erp',
    name: 'Portfolio — Enterprise Admin ERP Workstation',
    url: '/src/assets/images/portfolio_admin_erp_1796945679279.jpg',
    category: 'projects',
    mimeType: 'image/jpeg',
    licenseNote: 'AI Studio Generated Commercial Asset',
    createdAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'med-port-net',
    name: 'Portfolio — Enterprise Fiber Network Room',
    url: '/src/assets/images/portfolio_network_room_1796945678906.jpg',
    category: 'projects',
    mimeType: 'image/jpeg',
    licenseNote: 'AI Studio Generated Commercial Asset',
    createdAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'med-port-cctv',
    name: 'Portfolio — Smart IP Surveillance Suite',
    url: '/src/assets/images/portfolio_smart_surveillance_1796945681167.jpg',
    category: 'projects',
    mimeType: 'image/jpeg',
    licenseNote: 'AI Studio Generated Commercial Asset',
    createdAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'med-ecommerce-studio',
    name: 'E-Commerce Mobile & Prism Studio Visual',
    url: '/src/assets/images/service_ecommerce_store_1796944612700.jpg',
    category: 'services',
    mimeType: 'image/jpeg',
    licenseNote: 'AI Studio Generated Commercial Asset',
    createdAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'med-intro',
    name: 'Engineering Glass Workspace',
    url: '/src/assets/images/intro_workspace_arch_1796781054206.jpg',
    category: 'workspace',
    mimeType: 'image/jpeg',
    licenseNote: 'AI Studio Generated Commercial Asset',
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'med-web',
    name: 'Software Systems Workstation',
    url: '/src/assets/images/service_web_systems_1796781053832.jpg',
    category: 'services',
    mimeType: 'image/jpeg',
    licenseNote: 'AI Studio Generated Commercial Asset',
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'med-net',
    name: 'Enterprise Data Center Corridor',
    url: '/src/assets/images/service_network_datacenter_1796781054805.jpg',
    category: 'infrastructure',
    mimeType: 'image/jpeg',
    licenseNote: 'AI Studio Generated Commercial Asset',
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'med-cam',
    name: 'Architectural IP Surveillance Dome',
    url: '/src/assets/images/service_surveillance_smart_1796781055204.jpg',
    category: 'surveillance',
    mimeType: 'image/jpeg',
    licenseNote: 'AI Studio Generated Commercial Asset',
    createdAt: '2026-12-08T00:00:00.000Z',
  },
  {
    id: 'med-cta',
    name: 'Corporate Tech Atrium Twilight',
    url: '/src/assets/images/cta_tech_horizon_1796781055521.jpg',
    category: 'hero',
    mimeType: 'image/jpeg',
    licenseNote: 'AI Studio Generated Commercial Asset',
    createdAt: '2026-12-08T00:00:00.000Z',
  },
];

export const DEFAULT_SEO_META: SeoMetaItem[] = [
  {
    id: 'seo-home',
    routePath: '/',
    titleAr: 'Advanced Technology | تقنية متقدمة — تقنية اليوم… تصنع نجاح الغد',
    titleEn: 'Advanced Technology — Web Development, E-Commerce, Software & IT Solutions',
    descriptionAr:
      'شركة تقنية متقدمة — تصميم وتطوير المواقع والمتاجر الإلكترونية، الأنظمة الإدارية، الشبكات وكاميرات المراقبة، الذكاء الاصطناعي، الحوسبة السحابية، إنترنت الأشياء والأمن السيبراني.',
    descriptionEn:
      'Advanced Technology — bespoke websites, 24/7 e-commerce stores, management systems, networks & surveillance, cloud, IoT, cybersecurity, and AI solutions.',
    ogImageUrl: '/assets/facebook/122105604357568073.jpg',
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'seo-about',
    routePath: '/about',
    titleAr: 'من نحن | Advanced Technology — تقنية متقدمة',
    titleEn: 'About Us | Advanced Technology',
    descriptionAr:
      'تعرف على رؤية ورسالة وقيم شركة تقنية متقدمة: أمان وموثوقية، حلول ذكية، نمو الأعمال، ودعم مستمر.',
    descriptionEn:
      'Discover the vision, mission, and core values of Advanced Technology—building practical, innovative technology solutions.',
    ogImageUrl: '/src/assets/images/intro_workspace_arch_1796781054206.jpg',
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'seo-services',
    routePath: '/services',
    titleAr: 'خدماتنا التقنية الثمان | Advanced Technology — تقنية متقدمة',
    titleEn: 'Our 8 Technology Services | Advanced Technology',
    descriptionAr:
      'استعرض خدماتنا التقنية الثمان: المواقع الإلكترونية، المتاجر الإلكترونية، الأنظمة الإدارية، الشبكات وكاميرات المراقبة، السحابة، الذكاء الاصطناعي، IoT والأمن السيبراني.',
    descriptionEn:
      'Explore our 8 verified technology capabilities across websites, e-commerce stores, enterprise systems, networks & surveillance, cloud, AI, IoT, and cybersecurity.',
    ogImageUrl: '/src/assets/images/digital_platform_showcase_1796945678659.jpg',
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'seo-projects',
    routePath: '/projects',
    titleAr: 'معرض الأعمال | Advanced Technology — تقنية متقدمة',
    titleEn: 'Portfolio & Projects | Advanced Technology',
    descriptionAr:
      'استعرض نماذج أعمال ومشاريع شركة تقنية متقدمة في المواقع، المتاجر الإلكترونية، الأنظمة الإدارية، الشبكات والمراقبة والذكاء الاصطناعي.',
    descriptionEn:
      'Explore Advanced Technology showcase projects across web platforms, 24/7 e-commerce, ERP systems, networks, surveillance, and AI.',
    ogImageUrl: '/src/assets/images/portfolio_corporate_portal_1796945679558.jpg',
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'seo-contact',
    routePath: '/contact',
    titleAr: 'تواصل معنا | Advanced Technology — تقنية متقدمة',
    titleEn: 'Contact Us | Advanced Technology',
    descriptionAr:
      'تواصل مع فريق تقنية متقدمة في صنعاء عبر واتساب أو البريد الإلكتروني أو نموذج الاستفسار المباشر.',
    descriptionEn:
      "Get in touch with Advanced Technology in Sana'a via WhatsApp, email, or our direct project consultation form.",
    ogImageUrl: '/assets/facebook/61597042212999.jpg',
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
];

export const DEFAULT_ADMIN_PROFILES: AdminProfile[] = [];
export const DEFAULT_ACTIVITY_LOGS: ActivityLogItem[] = [];
