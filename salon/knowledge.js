/* Everything the assistant knows about the (fictional) salon.
   To reuse the bot for another salon, edit this file; the engine stays the same. */
(function (root) {
  const KB = {
    business: {
      name: { en: 'Ghosn Lilac', ar: 'غصن ليلك' },
      city: { en: 'Al Yasmin, Riyadh', ar: 'حي الياسمين، الرياض' },
      phone: '011 555 0168',
      // minutes from midnight, Riyadh time. Index 0 = Sunday.
      hours: [[600, 1320], [600, 1320], [600, 1320], [600, 1320], [600, 1320], [840, 1380], [600, 1320]],
    },
    sizes: {
      short: { en: 'Up to the shoulders', ar: 'إلى الكتف' },
      long: { en: 'Below the shoulders', ar: 'تحت الكتف' },
    },
    // price: SAR including VAT. The same price twice means hair length does not matter.
    // mins: how long the chair is taken, so the last start time still ends before closing.
    services: {
      cut: {
        name: { en: 'Haircut and finish', ar: 'قص شعر مع تصفيف' }, price: { short: 150, long: 200 }, mins: 60,
        time: { en: 'about 1 hour', ar: 'حوالي ساعة' },
        about: { en: 'A short consultation, wash, cut and a light blow-dry.', ar: 'استشارة قصيرة، غسيل، قص وتصفيف خفيف.' },
        prep: { en: 'Bring a photo of the cut you like, if you have one.', ar: 'لو عندك صورة للقصة اللي تعجبك جيبيها معك.' },
        words: ['haircut', 'hair cut', 'cut', 'trim', 'bangs', 'layers', 'قص', 'قصه', 'قص شعر', 'اقص', 'غره', 'مدرج'],
      },
      blowdry: {
        name: { en: 'Wash and blow-dry', ar: 'غسيل واستشوار' }, price: { short: 90, long: 130 }, mins: 60,
        time: { en: 'about 45 minutes', ar: 'حوالي ٤٥ دقيقة' },
        about: { en: 'Wash, conditioner and a blow-dry, straight or wavy.', ar: 'غسيل وبلسم واستشوار، ناعم أو ويفي.' },
        prep: { en: 'Nothing to prepare. We wash your hair here.', ar: 'ما يحتاج تجهيز، نغسل شعرك عندنا.' },
        words: ['blow dry', 'blow-dry', 'blowdry', 'blowout', 'hairstyle', 'wavy', 'curls', 'استشوار', 'سشوار', 'ويفي', 'تسريحه', 'غسيل'],
      },
      color: {
        name: { en: 'Full hair colour', ar: 'صبغة كاملة' }, price: { short: 350, long: 550 }, mins: 180,
        time: { en: 'about 3 hours', ar: 'حوالي ٣ ساعات' },
        about: { en: 'One colour from root to tip, with a wash and blow-dry. Going from dark to very light needs more than one visit.', ar: 'لون واحد من الجذور للأطراف مع غسيل واستشوار. التحويل من غامق إلى فاتح جداً يحتاج أكثر من جلسة.' },
        prep: { en: 'Come with dry hair, and tell us if you coloured it or used henna in the last 6 months.', ar: 'تعالي وشعرك جاف، وخبرينا لو صبغتيه أو حطيتي حنا خلال آخر ٦ شهور.' },
        words: ['colour', 'hair colour', 'hair dye', 'dye', 'full colour', 'صبغه', 'صبغ', 'اصبغ', 'صبغه كامله', 'لون شعري'],
      },
      highlights: {
        name: { en: 'Highlights or balayage', ar: 'هايلايت أو بالياج' }, price: { short: 600, long: 900 }, mins: 240,
        time: { en: 'about 4 hours', ar: 'حوالي ٤ ساعات' },
        about: { en: 'Lighter strands placed by hand or in foils, then toner and a blow-dry. It grows out softer than a full colour.', ar: 'خصل أفتح باليد أو بالقصدير، بعدها تونر واستشوار. نموه يبان أنعم من الصبغة الكاملة.' },
        prep: { en: 'Come with dry hair, and tell us if you coloured it or used henna in the last 6 months.', ar: 'تعالي وشعرك جاف، وخبرينا لو صبغتيه أو حطيتي حنا خلال آخر ٦ شهور.' },
        words: ['highlight', 'balayage', 'ombre', 'foils', 'هايلايت', 'هاي لايت', 'بالياج', 'باليياج', 'اومبري', 'خصل'],
      },
      keratin: {
        name: { en: 'Keratin smoothing', ar: 'كيراتين' }, price: { short: 700, long: 1100 }, mins: 180,
        time: { en: 'about 3 hours', ar: 'حوالي ٣ ساعات' },
        about: { en: 'A smoothing treatment that reduces frizz for around 3 months. It does not repair split ends.', ar: 'علاج ينعم الشعر ويقلل الهيشان حوالي ٣ شهور. ما يعالج الأطراف المتقصفة.' },
        prep: { en: 'Afterwards, keep your hair dry and untied for 3 days.', ar: 'بعد الجلسة لا تبللين شعرك ولا تربطينه ٣ أيام.' },
        words: ['keratin', 'smoothing', 'straightening', 'protein', 'كيراتين', 'كرياتين', 'بروتين', 'فرد', 'تنعيم'],
      },
      nails: {
        name: { en: 'Manicure and pedicure', ar: 'مناكير وبدكير' }, price: { short: 160, long: 160 }, mins: 90,
        time: { en: 'about 1.5 hours', ar: 'حوالي ساعة ونص' },
        about: { en: 'Shaping, cuticle care, scrub and regular polish for hands and feet.', ar: 'برد وعناية بالجلد وسكراب وطلاء عادي لليدين والقدمين.' },
        prep: { en: 'If you have gel polish on, tell us so we leave time to remove it.', ar: 'لو عليك جل خبرينا عشان نحسب وقت إزالته.' },
        words: ['nail', 'manicure', 'pedicure', 'mani pedi', 'polish', 'اظافر', 'اظافري', 'مناكير', 'منكير', 'بدكير', 'باديكير'],
      },
      makeup: {
        name: { en: 'Evening makeup', ar: 'مكياج سهرة' }, price: { short: 450, long: 450 }, mins: 60,
        time: { en: 'about 1 hour', ar: 'حوالي ساعة' },
        about: { en: 'Full makeup for a party or a wedding guest, lashes included.', ar: 'مكياج كامل لحفلة أو زواج، والرموش من ضمن السعر.' },
        prep: { en: 'Come with a clean face and no cream.', ar: 'تعالي ووجهك نظيف وبدون كريمات.' },
        words: ['makeup', 'make up', 'make-up', 'lashes', 'مكياج', 'ميكب', 'ميك اب', 'مكياج سهره', 'رموش'],
      },
      bridal: {
        name: { en: 'Bridal hair and makeup', ar: 'باكج عروس' }, price: { short: 2500, long: 2500 }, mins: 300,
        time: { en: 'about 5 hours', ar: 'حوالي ٥ ساعات' },
        about: { en: 'Hair, makeup and nails on the day, plus one trial visit before it.', ar: 'شعر ومكياج وأظافر يوم الزواج، مع جلسة تجربة قبله.' },
        prep: { en: 'We arrange the trial visit with you when we confirm.', ar: 'نرتب معك جلسة التجربة لما نأكد الموعد.' },
        words: ['bridal', 'bride', 'bridal makeup', 'my wedding', 'bridal hair and makeup', 'عروس', 'عروسه', 'زواجي', 'عرسي', 'باكج عروس', 'مكياج عروس'],
      },
    },
    // What the customer wants, mapped to services, best match first.
    goals: {
      frizz: { ids: ['keratin', 'blowdry'], words: ['frizz', 'frizzy', 'puffy', 'smooth', 'هيشان', 'هايش', 'منفوش', 'ينعم', 'ناعم', 'خشن'],
        why: { en: 'Keratin keeps frizz down for around 3 months. A blow-dry is enough if you only need it for a day or two.', ar: 'الكيراتين يقلل الهيشان حوالي ٣ شهور. والاستشوار يكفي لو تبينه ليوم أو يومين.' } },
      grey: { ids: ['color', 'highlights'], words: ['grey', 'gray', 'grey hair', 'white hair', 'roots', 'شيب', 'الشيب', 'جذور'],
        why: { en: 'A full colour covers grey hair. Highlights blend it in, so the regrowth shows less.', ar: 'الصبغة الكاملة تغطي الشيب، والهايلايت يدمجه فما يبان النمو بسرعة.' } },
      newlook: { ids: ['highlights', 'cut'], words: ['new look', 'change my look', 'a change', 'something different', 'لوك', 'لوك جديد', 'تغيير', 'اغير شكلي', 'اغير لوني'],
        why: { en: 'Highlights change the colour without covering all of it. A new cut is the quicker and cheaper change.', ar: 'الهايلايت يغير اللون بدون ما يغطي الشعر كله. والقصة الجديدة أسرع وأوفر.' } },
      damage: { ids: ['cut'], words: ['damaged', 'split ends', 'split', 'breakage', 'dry hair', 'تالف', 'متقصف', 'تقصف', 'مقصف', 'متقصفه', 'يتساقط'],
        why: { en: 'Split ends need a cut. No treatment joins them again.', ar: 'الأطراف المتقصفة تحتاج قص، وما فيه علاج يرجعها.' } },
      event: { ids: ['makeup', 'blowdry'], words: ['party', 'wedding', 'event', 'occasion', 'graduation', 'eid', 'زواج', 'عرس', 'حفله', 'مناسبه', 'تخرج', 'العيد', 'سهره'],
        why: { en: 'For a party or a wedding, most guests take evening makeup with a blow-dry. If you are the bride, ask me about the bridal package.', ar: 'للحفلات والزواجات المناسب مكياج سهرة مع استشوار. ولو أنتِ العروس اسأليني عن باكج العروس.' } },
    },
    faqs: {
      payment: { en: 'You can pay by mada, Visa, Mastercard, Apple Pay or cash after the service. The bridal package needs a 30% deposit at the trial visit. Nothing is paid in this chat.', ar: 'الدفع بعد الخدمة بمدى أو فيزا أو ماستركارد أو Apple Pay أو نقداً. باكج العروس يحتاج عربون ٣٠٪ في جلسة التجربة. وما فيه أي دفع داخل المحادثة.' },
      redo: { en: 'If something is not right with your colour or nails, tell us within 7 days and we fix it free of charge.', ar: 'لو فيه شيء ما ضبط في الصبغة أو الأظافر خبرينا خلال ٧ أيام ونعدله مجاناً.' },
      home: { en: 'We do not do home visits. All services are in the salon.', ar: 'ما عندنا خدمة منزلية، كل الخدمات داخل الصالون.' },
      cancelpolicy: { en: 'You can cancel or move a booking for free up to 12 hours before it starts.', ar: 'تقدرين تلغين الموعد أو تغيرينه مجاناً قبل ١٢ ساعة من وقته.' },
      discount: { en: 'There is no running offer that I know of, and I cannot promise one. Our team can answer that for you.', ar: 'ما عندي عرض معلن حالياً وما أقدر أوعدك فيه. الفريق يقدر يفيدك.' },
      walkin: { en: 'A blow-dry is possible without a booking when a chair is free. Everything else needs a booking.', ar: 'الاستشوار ممكن بدون موعد إذا فيه كرسي فاضي. باقي الخدمات تحتاج حجز.' },
      phone: { en: 'You can call the salon on 011 555 0168 during opening hours. It is a made-up number for this demo.', ar: 'تقدرين تتصلين على 011 555 0168 خلال أوقات العمل. الرقم وهمي لأن هذا عرض تجريبي.' },
      branch: { en: 'We have one salon, in Al Yasmin, Riyadh. There are no other branches.', ar: 'عندنا صالون واحد في حي الياسمين بالرياض، وما فيه فروع ثانية.' },
      ladies: { en: 'Yes, the salon is for women only and the whole team is female.', ar: 'نعم، الصالون للنساء فقط وكل الفريق نساء.' },
      kids: { en: 'Girls from age 5 are welcome for a haircut or a blow-dry. A haircut for a girl under 10 is 80 SAR.', ar: 'نستقبل البنات من عمر ٥ سنوات للقص والاستشوار. وقص البنات تحت ١٠ سنوات بـ ٨٠ ريال.' },
      late: { en: 'We hold your chair for 15 minutes. After that we may need to move you to another time.', ar: 'نحجز لك الكرسي ١٥ دقيقة، وبعدها ممكن نحتاج ننقل موعدك لوقت ثاني.' },
      stylist: { en: 'Yes, you can ask for a stylist by name. Tell our team when they confirm your booking, and they will check if she is free.', ar: 'نعم، تقدرين تطلبين خبيرة بالاسم. خبري الفريق لما يأكدون موعدك ويشوفون إذا هي متاحة.' },
      group: { en: 'We can take up to 6 guests together. Our team arranges group bookings, so leave them a message with the day and the number of people.', ar: 'نستقبل إلى ٦ ضيفات مع بعض. حجز المجموعات يرتبه الفريق، فاتركي لهم رسالة فيها اليوم والعدد.' },
      health: { en: 'I cannot give health advice. Please ask your doctor first, and tell our team before the appointment so they can plan for it.', ar: 'ما أقدر أعطي نصيحة صحية. اسألي طبيبتك أولاً، وخبري الفريق قبل الموعد عشان يحسبون حسابه.' },
      bot: { en: 'I am an automated assistant for a demo salon, not a person. I can answer common questions, suggest a service and take a booking request.', ar: 'أنا مساعد آلي لصالون تجريبي ولست شخصاً. أقدر أجاوب الأسئلة الشائعة وأقترح خدمة وآخذ طلب حجز.' },
    },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = KB; else root.KB = KB;
})(typeof self !== 'undefined' ? self : this);
