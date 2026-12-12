# ASSET-LICENSE-REGISTER — سجل الأصول البصرية والتراخيص

**المشروع:** Advanced Technology | تقنية متقدمة (`صنعاء، اليمن`)  
**نطاق الاستخدام:** موقع الشركة الرسمي ولوحة التحكم الإدارية المستقلة (`/admin`)  
**تاريخ التوثيق:** 2026-12-09  

---

## 1. الأصول الرسمية المقدمة من العميل (`Client Brand Assets`)

| المعرف | اسم الملف والمسار | المصدر / الأصل | حالة الترخيص التجاري | القسم والموضع الفعلي | الأبعاد / النسبة التقريبية | القص والمعالجة اللونية (`Grading`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `CLI-01` | `/public/assets/aistudio/IMG_6326_164a8d55.jpeg` | شعار الشركة الرسمي المرفق من العميل | مملوك للعميل — مرخص للاستخدام التجاري الكامل للموقع | شريط التنقل (`Navbar`)، الذيل (`Footer`)، دخول الإدارة، وبديل الهيرو `2D` | `1:1` (دائري `rounded-full` في الواجهة) | قص دائري نظيف، تباين أصلي أزرق كوبالت وفضي دون تزييف لوني |
| `CLI-02` | `/public/assets/aistudio/IMG_6327_a93c8cd8.jpeg` | الغلاف البصري الرسمي المرفق من العميل | مملوك للعميل — مرخص للاستخدام التجاري الكامل للموقع | خلفية قسم الـ Hero الرئيسية + صورة `og:image` الافتراضية | `16:9` غطاء عريض | معالجة `mix-blend-luminosity` + تعتيم اتجاهي `#040E1A` لضمان وضوح النص |
| `CLI-03` | `/public/assets/aistudio/D29BF932-420A-418F-8AC7-2DB0546EB7E5_9e3ea181.png` | مرجع هوية بصرية مرفق من العميل | مرجع بصري وتصميمي للعميل | مرجع تكوين الشعار والبطاقات الهندسية الداكنة | نسبة أفقية عالية الدقة | مطابقة درجة الكوبالت `#040E1A` – `#1D72E8` وتوهج الحواف `#56B4FF` |
| `CLI-04` | `/public/assets/aistudio/5A114A02-1526-4C8B-B8E9-57C8AD73883F_1cde9539.png` | مرجع هوية بصرية مرفق من العميل | مرجع بصري وتصميمي للعميل | مرجع الخلفية المعمارية الهادئة وتباين الخطوط الداكنة | نسبة أفقية عالية الدقة | مطابقة التدرج الشعاعي الداكن والإضاءة الزرقاء المحيطة |

---

## 2. الأصول المصوّرة المولّدة محلياً للإنتاج (`Local Production Visual Assets`)

> **ملاحظة الاعتمادية:** تم توليد هذه الصور محلياً عبر أداة توليد الصور المدمجة وتخزينها داخل الحزمة لضمان عملها على الإنترنت الضعيف دون روابط خارجية معرضة للكسر.

| المعرف | اسم الملف والمسار | المصدر / الأصل | حالة الترخيص التجاري | القسم والموضع الفعلي | الأبعاد / النسبة المعتمدة | المعالجة اللونية والقص (`Crop & Grading`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `PRO-01` | `/src/assets/images/intro_workspace_arch_1796781054206.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | قسم نبذة عن الشركة (`HomeSections` و`AboutPage`) + `og:image` لصفحة `/about` | `16:10` / `object-cover` | تدرج سفلي خافت `#040E1A/45` لدمجها مع الإطار البلاتيني |
| `PRO-02` | `/src/assets/images/service_web_systems_1796781053832.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | خدمات: تصميم المواقع + الأنظمة الإدارية | `16:10` / `object-cover` | تدرج غامق `#040E1A` في أسفل البطاقة لضمان تباين العناوين `>= 7:1` |
| `PRO-03` | `/src/assets/images/service_network_datacenter_1796781054805.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | خدمة الشبكات والبنية التحتية + خلفية منهجية التنفيذ (`HomeSections`) | `16:10` / `object-cover` | تقليل السطوع في الخلفيات إلى `12%` مع `mix-blend-luminosity` |
| `PRO-04` | `/src/assets/images/service_surveillance_smart_1796781055204.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | خدمة أنظمة المراقبة والأمن الذكي | `16:10` / `object-cover` | إبراز النبرات الزرقاء والرمادية مع تدرج حافة داكن |
| `PRO-05` | `/src/assets/images/service_ai_infrastructure_1796781055834.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | قسم الركائز التقنية + خدمات السحابة وIoT والأمن والذكاء الاصطناعي | `16:10` / `object-cover` | إطار `#040E1A` محاط بحد رفيع `rgba(148,184,232,0.15)` |
| `PRO-06` | `/src/assets/images/cta_tech_horizon_1796781055521.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | قسم الدعوة للتواصل (`Home CTA`) + الذيل (`Footer`) + `og:image` صفحة `/projects` | عريض `object-cover` | شفافية `12%–35%` تحت قناع تدرج `#040E1A` لضمان راحة القراءة |
| `PRO-07` | `/src/assets/images/hero_studio_centerpiece_1796852141384.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | صورة `og:image` الافتراضية وخلفية احتياطية قابلة للاختيار من لوحة التحكم | `16:9` / `object-cover` | معالجة لونية داكنة `#040E1A` متناسقة مع هوية الكوبالت |
| `PRO-08` | `/src/assets/images/hero_reel_ai_security_1796942331018.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | الخلفية السينمائية الكاملة لقسم الهيرو (`HeroSection`) والبديل الفوري عند ضعف الاتصال | `16:9` / `object-cover` | موشور ياقوتي وتيتانيوم عائم فوق مسارات ضوئية زرقاء خالية من النصوص |
| `PRO-09` | `/src/assets/images/service_ecommerce_store_1796944612700.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | خدمة المتاجر الإلكترونية وحلول التجارة الرقمية (`srv-ecommerce`) | `16:9` / `object-cover` | تصوير استوديو داكن باللون البازلتي والياقوتي خالٍ تماماً من النصوص |
| `PRO-10` | `/src/assets/images/digital_platform_showcase_1796945678659.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | قسم «منظومة رقمية متكاملة» بالرئيسية + خدمة الذكاء الاصطناعي (`srv-ai`) + مشروع السحابة الذكية | `16:9` / `object-cover` | شاشة منحنية وحاسوب محمول وجهاز لوحي تعرض واجهات رقمية واضحة بدلاً من الشرائح المجردة |
| `PRO-11` | `/src/assets/images/portfolio_corporate_portal_1796945679558.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | معرض الأعمال — نموذج بوابة إلكترونية للشركات (`proj-corporate-portal`) | `4:3` / `object-cover` | لابتوب أسود مطفي على مكتب معماري داكن بإضاءة كوبالت هادئة |
| `PRO-12` | `/src/assets/images/portfolio_ecommerce_app_1796945678660.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | معرض الأعمال — نموذج متجر إلكتروني 24/7 (`proj-ecommerce-247`) | `4:3` / `object-cover` | هاتف ولوحي يعرضان تجربة تسوق رقمية حديثة خالية من النصوص |
| `PRO-13` | `/src/assets/images/portfolio_admin_erp_1796945679279.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | معرض الأعمال — نموذج نظام إدارة موارد ومبيعات (`proj-enterprise-erp`) | `4:3` / `object-cover` | محطة عمل تنفيذية بشاشتين تعرضان لوحات تحكم إدارية وتحليلات |
| `PRO-14` | `/src/assets/images/portfolio_network_room_1796945678906.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | معرض الأعمال — نموذج ربط شبكات ومركز بيانات (`proj-network-datacenter`) | `4:3` / `object-cover` | غرفة خوادم وكابلات ألياف بصرية منظمة بإضاءة زرقاء متوازنة |
| `PRO-15` | `/src/assets/images/portfolio_smart_surveillance_1796945681167.jpg` | AI Studio Image Generation (`local bundle`) | أصل تجاري مولّد للمشروع | معرض الأعمال — نموذج كاميرات مراقبة ذكية (`proj-smart-surveillance`) | `4:3` / `object-cover` | غرفة تحكم ومراقبة حديثة بشاشات أمنية وكاميرات IP معمارية |

---

## 2.5 الأصول الرسمية من صفحة فيسبوك (`Official Facebook Page Assets`)

| المعرف | اسم الملف والمسار | المصدر | الاستخدام الفعلي | الأبعاد والعرض |
| :--- | :--- | :--- | :--- | :--- |
| `FB-01` | `/public/assets/facebook/61597042212999.jpg` | الصفحة الرسمية لشركة `Advanced Technology` على Facebook | الشعار الرسمي في `Navbar` و`Footer` و`og:image` التواصل ومكتبة الوسائط | `960×960` (`1:1`) |
| `FB-02` | `/public/assets/facebook/122105604357568073.jpg` | الصفحة الرسمية لشركة `Advanced Technology` على Facebook | محفوظ في مكتبة الوسائط و`og:image` (تمت إزالة معرض الحملات من الواجهة العامة بناءً على طلب العميل) | `1680×640` (`object-contain`) |

---

## 3. الرسوم الهندسية البرمجية والأيقونات (`Vector Patterns & Icons`)

| المعرف | المكوّن / المصدر | نوع الأصل | الترخيص | الاستخدام | المعالجة البصرية |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `VEC-01` | `TechPattern` (`emblem-blueprint`, `rack-topology`, `neural-waves`, `security-mesh`, `circuit-conduit`, `telemetry-horizon`) | رسوم SVG برمجية مبنية خصيصاً لهوية الشركة | ملكية حصرية للمشروع | الخلفيات التقنية الهادئة خلف الأقسام الداكنة والفاتحة | قناع `radial-gradient` وشفافية مضبوطة `3.6%–8.5%` دون إجهاد بصري |
| `VEC-02` | `HeroEmblem3D` (`Three.js WebGL PBR`) | مشهد ثلاثي الأبعاد تفاعلي بملء الشاشة: موشور ياقوتي + حلقات جيروسكوبية من التيتانيوم + شفق ضوئي وكوكبة نقاط | MIT (`three`) + برمجة مخصصة للمشروع | الخلفية التفاعلية الكاملة للقسم الافتتاحي (`Hero`) خلف النص المركزي | إضاءة استوديو ثلاثية + انعكاسات `RoomEnvironment` + شفق `AdditiveBlending` بلون كوبالت وسماوي |
| `VEC-03` | مكتبة أيقونات `lucide-react` | أيقونات واجهة قياسية | ISC Open Source License | أزرار التنقل، الأسهم الاتجاهية، ولوحة الإدارة | وزن رفيع موحّد `stroke-width` متناسق مع مقاس النص |

---

## 4. سياسة صور المشاريع المضافة من الإدارة (`Admin Gallery & Uploads`)
* تخلو الحزمة الافتراضية من أي صور عملاء مزيفين.
* كل صورة يتم رفعها لاحقاً عبر `ImageSlotField` في لوحة التحكم (`/admin`) إلى `Supabase Storage` أو ربطها عبر `URL` مباشر يُسجَّل لها تلقائياً حقل `licenseNote` داخل جدول `media_assets` لضمان بقاء التوثيق محدثاً.
