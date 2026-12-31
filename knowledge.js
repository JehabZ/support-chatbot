/* Everything the assistant knows about the (fictional) business.
   To reuse the bot for another company, edit this file; the engine stays the same. */
(function (root) {
  const KB = {
    business: {
      name: { en: 'Rimal Shine', ar: 'رمال شاين' },
      city: { en: 'Al Malqa, Riyadh', ar: 'حي الملقا، الرياض' },
      phone: '011 555 0142',
      // minutes from midnight, Riyadh time. Index 0 = Sunday.
      hours: [[540, 1260], [540, 1260], [540, 1260], [540, 1260], [540, 1260], [960, 1320], [540, 1260]],
    },
    sizes: {
      sedan: { en: 'Sedan', ar: 'سيدان' },
      suv: { en: 'SUV or pickup', ar: 'جيب أو بيك أب' },
    },
    // price: SAR including VAT. zones: parts of the car the service covers (used by the drawing).
    services: {
      wash: {
        name: { en: 'Hand wash and vacuum', ar: 'غسيل يدوي وتنظيف بالمكنسة' }, price: { sedan: 90, suv: 120 },
        time: { en: 'about 1 hour', ar: 'حوالي ساعة' }, zones: ['body', 'glass', 'wheels'],
        about: { en: 'A foam pre-wash, hand wash, wheel clean, towel dry and interior vacuum.', ar: 'رغوة أولية، غسيل يدوي، تنظيف الجنوط، تجفيف بالمناشف وكنس المقصورة.' },
        prep: { en: 'Nothing to prepare. Just drive in.', ar: 'ما يحتاج تجهيز، تفضل مباشرة.' },
        words: ['wash', 'hand wash', 'car wash', 'vacuum', 'غسيل', 'غسله', 'اغسل', 'مغسله'],
      },
      interior: {
        name: { en: 'Deep interior clean', ar: 'تنظيف داخلي عميق' }, price: { sedan: 350, suv: 450 },
        time: { en: 'about 4 hours', ar: 'حوالي ٤ ساعات' }, zones: ['cabin'],
        about: { en: 'Seats, carpets, roof lining and air vents are shampooed, steamed and dried.', ar: 'غسيل المراتب والسجاد والسقف وفتحات المكيف بالشامبو والبخار ثم تجفيفها.' },
        prep: { en: 'Please empty the glovebox and boot first.', ar: 'نرجو تفريغ الدرج وشنطة السيارة قبل الموعد.' },
        words: ['interior', 'clean inside', 'clean the inside', 'inside cleaning', 'seat', 'carpet', 'upholstery', 'داخلي', 'داخليه', 'مراتب', 'المقصوره', 'فرش'],
      },
      polish: {
        name: { en: 'Paint correction', ar: 'تلميع وتصحيح الطلاء' }, price: { sedan: 700, suv: 900 },
        time: { en: '1 day', ar: 'يوم واحد' }, zones: ['body'],
        about: { en: 'Machine polishing that removes swirl marks and light scratches and brings back the gloss. Scratches you can feel with a fingernail usually need repainting.', ar: 'تلميع بالمكينة يزيل الدوائر والخدوش السطحية ويرجع اللمعة. الخدش اللي تحس فيه بظفرك غالباً يحتاج رش.' },
        prep: { en: 'Nothing to prepare. We wash the car first.', ar: 'ما يحتاج تجهيز، نغسل السيارة أولاً.' },
        words: ['polish', 'polishing', 'paint correction', 'buff', 'تلميع', 'تصحيح', 'بوليش'],
      },
      ceramic: {
        name: { en: 'Ceramic coating', ar: 'نانو سيراميك' }, price: { sedan: 1400, suv: 1800 },
        time: { en: '2 days', ar: 'يومين' }, zones: ['body'],
        about: { en: 'A clear coating that adds gloss, sheds water and makes washing easier. It does not stop stone chips.', ar: 'طبقة شفافة تزيد اللمعة وتطرد الماء وتسهل الغسيل. لكنها لا تمنع ضربات الحصى.' },
        prep: { en: 'Leave the car with us for 2 days, then do not wash it for 7 days.', ar: 'تبقى السيارة عندنا يومين، وبعدها لا تغسلها لمدة ٧ أيام.' },
        words: ['ceramic', 'coating', 'nano', 'سيراميك', 'نانو', 'نانو سيراميك'],
      },
      ppffront: {
        name: { en: 'Front protection film', ar: 'حماية الواجهة PPF' }, price: { sedan: 2900, suv: 3400 },
        time: { en: '2 days', ar: 'يومين' }, zones: ['front'],
        about: { en: 'Clear film on the bumper, bonnet, front wings and mirrors, where most stone chips land.', ar: 'فيلم شفاف على الصدام والكبوت والرفارف الأمامية والمرايا، أكثر أماكن تتعرض للحصى.' },
        prep: { en: 'Leave the car with us for 2 days, then avoid high-pressure washing for a week.', ar: 'تبقى السيارة عندنا يومين، وبعدها تجنب الغسيل بالضغط العالي أسبوع.' },
        words: ['ppf', 'front ppf', 'protection film', 'paint protection', 'front protection', 'clear film', 'حمايه', 'فيلم حمايه', 'بي بي اف', 'حمايه الواجهه'],
      },
      ppffull: {
        name: { en: 'Full body protection film', ar: 'حماية كاملة PPF' }, price: { sedan: 8500, suv: 10500 },
        time: { en: '5 days', ar: '٥ أيام' }, zones: ['body', 'front'],
        about: { en: 'Clear film on every painted panel, against stone chips, light scratches and sun.', ar: 'فيلم شفاف على كل أجزاء الطلاء ضد الحصى والخدوش الخفيفة والشمس.' },
        prep: { en: 'Leave the car with us for 5 days, then avoid high-pressure washing for a week.', ar: 'تبقى السيارة عندنا ٥ أيام، وبعدها تجنب الغسيل بالضغط العالي أسبوع.' },
        words: ['full ppf', 'full body ppf', 'full body', 'full body protection', 'whole car ppf', 'حمايه كامله', 'حمايه كامل', 'كامل السياره'],
      },
      tint: {
        name: { en: 'Heat-rejecting window tint', ar: 'تظليل عازل للحرارة' }, price: { sedan: 800, suv: 1000 },
        time: { en: 'about 5 hours', ar: 'حوالي ٥ ساعات' }, zones: ['glass'],
        about: { en: 'Film on the windows that cuts heat and glare. We fit only shades that traffic rules allow.', ar: 'فيلم على الزجاج يقلل الحرارة والوهج. نركب فقط الدرجات المسموحة نظاماً.' },
        prep: { en: 'Keep the windows closed for 3 days afterwards.', ar: 'لا تفتح النوافذ لمدة ٣ أيام بعد التركيب.' },
        words: ['tint', 'tinting', 'window film', 'تظليل', 'عازل', 'تضليل'],
      },
    },
    // Customer goals mapped to services, best match first.
    goals: {
      scratches: { ids: ['polish', 'ceramic'], words: ['scratch', 'scratches', 'scratched', 'swirl', 'dull', 'faded', 'خدش', 'خدوش', 'مخدوش', 'باهت', 'دوائر'],
        why: { en: 'Paint correction removes light scratches. Adding ceramic coating afterwards helps keep the finish.', ar: 'التلميع يزيل الخدوش الخفيفة، وإضافة النانو سيراميك بعده تحافظ على النتيجة.' } },
      chips: { ids: ['ppffront', 'ppffull'], words: ['stone', 'stone chip', 'chip', 'gravel', 'highway', 'road trip', 'حصى', 'حصا', 'خط سريع', 'سفر'],
        why: { en: 'Only film stops stone chips. Front cover is enough for most drivers, and full body suits long highway use.', ar: 'الفيلم هو الوحيد اللي يحمي من الحصى. حماية الواجهة تكفي أغلب الناس، والكاملة أنسب للخطوط السريعة.' } },
      newcar: { ids: ['ppffront', 'ceramic'], words: ['new car', 'new sedan', 'new suv', 'new vehicle', 'brand new', 'just bought', 'protect my car', 'protect', 'سياره جديده', 'سيارتي جديده', 'جديده', 'احمي', 'احافظ'],
        why: { en: 'For a new car, film on the front stops stone chips and ceramic coating keeps the rest glossy and easy to wash.', ar: 'للسيارة الجديدة، فيلم الواجهة يحميها من الحصى والنانو سيراميك يحافظ على لمعة الباقي ويسهل الغسيل.' } },
      shine: { ids: ['ceramic', 'polish'], words: ['shine', 'shiny', 'gloss', 'glossy', 'easy to clean', 'لمعه', 'يلمع', 'تلمع', 'لمعان'],
        why: { en: 'Ceramic coating gives lasting gloss. If the paint already has marks, start with paint correction.', ar: 'النانو سيراميك يعطي لمعة تدوم. وإذا فيه خدوش نبدأ بالتلميع.' } },
      heat: { ids: ['tint'], words: ['hot', 'heat', 'sun', 'glare', 'حر', 'حراره', 'شمس', 'وهج'],
        why: { en: 'Window tint is the one that lowers cabin heat and glare.', ar: 'التظليل العازل هو اللي يقلل حرارة المقصورة والوهج.' } },
      smell: { ids: ['interior'], words: ['smell', 'odor', 'odour', 'stain', 'spill', 'spilled', 'coffee', 'kids', 'dirty seat', 'ريحه', 'رائحه', 'بقعه', 'بقع', 'قهوه', 'انكب', 'اطفال'],
        why: { en: 'A deep interior clean treats stains and smells in the fabric instead of covering them.', ar: 'التنظيف الداخلي العميق يعالج البقع والروائح من القماش نفسه بدل ما يغطيها.' } },
      dirty: { ids: ['wash', 'interior'], words: ['dirty', 'dust', 'dusty', 'mud', 'sand', 'وسخه', 'وسخ', 'غبار', 'طين', 'رمل'],
        why: { en: 'A hand wash handles dust and mud. Choose the deep clean if the seats need work too.', ar: 'الغسيل اليدوي يكفي للغبار والطين، والتنظيف العميق إذا المراتب تحتاج شغل.' } },
    },
    faqs: {
      payment: { en: 'You can pay by mada, Visa, Mastercard, Apple Pay or cash when you collect the car. Protection film needs a 20% deposit on arrival. We do not offer instalments. Nothing is paid in this chat.', ar: 'تقدر تدفع بمدى أو فيزا أو ماستركارد أو Apple Pay أو نقداً عند الاستلام. أفلام الحماية تحتاج عربون ٢٠٪ عند الوصول. ولا يوجد تقسيط، ولا أي دفع داخل المحادثة.' },
      warranty: { en: 'Ceramic coating has a 3-year warranty with one check-up a year. Protection film has a 5-year warranty against yellowing and peeling. Accident damage is not covered.', ar: 'النانو سيراميك عليه ضمان ٣ سنوات مع فحص سنوي. وأفلام الحماية ضمان ٥ سنوات ضد الاصفرار والتقشر. الضمان لا يشمل الحوادث.' },
      pickup: { en: 'Yes. We collect and return your car anywhere within 20 km of the studio for 60 SAR. Ask for it when our team confirms your booking.', ar: 'نعم، نستلم السيارة ونرجعها ضمن ٢٠ كم من المركز مقابل ٦٠ ريال. اطلبها لما يأكد معك الفريق الموعد.' },
      cancelpolicy: { en: 'You can cancel or move a booking for free up to 12 hours before it starts.', ar: 'تقدر تلغي الموعد أو تغيره مجاناً قبل ١٢ ساعة من وقته.' },
      discount: { en: 'There is no running discount that I know of, and I cannot promise one. Our team can answer that for you.', ar: 'ما عندي خصم معلن حالياً وما أقدر أوعدك فيه. الفريق يقدر يفيدك.' },
      waiting: { en: 'Yes. There is a waiting lounge with Wi-Fi and coffee, best for services under 5 hours.', ar: 'نعم، عندنا صالة انتظار فيها واي فاي وقهوة، ومناسبة للخدمات اللي أقل من ٥ ساعات.' },
      walkin: { en: 'Hand washes can be done without a booking when a bay is free. Everything else needs a booking.', ar: 'الغسيل اليدوي ممكن بدون موعد إذا فيه مكان. باقي الخدمات تحتاج حجز.' },
      phone: { en: 'You can call the studio on 011 555 0142 during opening hours. It is a made-up number for this demo.', ar: 'تقدر تتصل على 011 555 0142 خلال أوقات العمل. الرقم وهمي لأن هذا عرض تجريبي.' },
      branch: { en: 'We have one studio, in Al Malqa, Riyadh. There are no other branches.', ar: 'عندنا مركز واحد في حي الملقا بالرياض، وما فيه فروع ثانية.' },
      bot: { en: 'I am an automated assistant for a demo business, not a person. I can answer common questions, suggest a service and take a booking request.', ar: 'أنا مساعد آلي لنشاط تجريبي ولست شخصاً. أقدر أجاوب الأسئلة الشائعة وأقترح خدمة وآخذ طلب حجز.' },
    },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = KB; else root.KB = KB;
})(typeof self !== 'undefined' ? self : this);
