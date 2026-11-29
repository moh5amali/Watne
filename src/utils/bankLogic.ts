import { AXES, AXIS_MAP } from '../data/axes';
import type {
  AxisBankPartition,
  AxisId,
  DuplicateGroup,
  ExamAxisBreakdown,
  ExamGradeReport,
  OptionLetter,
  Question,
} from '../types/question';

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u0640]/g;
const INSTRUCTION_PHRASES_RE =
  /\((?:إجابة واحدة صحيحة|إجابة واحدة خاطئة|إجابة صحيحة|إجابة واحدة|اختر الإجابة الصحيحة|إجابتان)[^)]*\)|\(?\s*(?:إجابة واحدة صحيحة|إجابة واحدة خاطئة|إجابة صحيحة)\s*\)?/g;
const NEGATIVE_INSTRUCTION_RE = /إجابة واحدة خاطئة/;

export function normalizeArabicText(input: string): string {
  return input
    .replace(INSTRUCTION_PHRASES_RE, ' ')
    .replace(ARABIC_DIACRITICS_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/كومبوزيت|كمبوزيت|كمبوزت/g, 'كومبوزت')
    .replace(/اسمنت/g, 'اسمنت')
    .replace(/الالمان|الاملغم|املغم/g, 'املغم')
    .replace(/نيكوتيني/g, 'نيكوتين')
    .replace(/سبايكس/g, 'سبيكس')
    .replace(/لوتد/g, 'وتد')
    .replace(/ماعدا/g, 'ما عدا')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function baseNormalizeRaw(input: string): string {
  return input
    .replace(ARABIC_DIACRITICS_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/كومبوزيت|كمبوزيت|كمبوزت/g, 'كومبوزت')
    .replace(/اسمنت/g, 'اسمنت')
    .replace(/الالمان|الاملغم|املغم/g, 'املغم')
    .replace(/نيكوتيني/g, 'نيكوتين')
    .replace(/سبايكس/g, 'سبيكس')
    .replace(/لوتد/g, 'وتد')
    .replace(/ماعدا/g, 'ما عدا')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForCluster(input: string): string {
  return baseNormalizeRaw(input.replace(INSTRUCTION_PHRASES_RE, ' ')).replace(
    /العصب السنخي العلوي الخلفي/g,
    'الحدبه الفكيه'
  );
}

const STOP_WORDS = new Set([
  'في', 'من', 'علي', 'الي', 'عن', 'مع', 'عند', 'بعد', 'قبل', 'بين', 'حتي', 'التي', 'الذي',
  'الذين', 'اللواتي', 'كل', 'ما', 'يلي', 'هي', 'هو', 'هم', 'ان', 'انها', 'انه', 'او', 'و',
  'ثم', 'ب', 'ل', 'ف', 'كان', 'يكون', 'تكون', 'يمكن', 'يجب', 'يتم', 'تتم', 'قد', 'هذا',
  'هذه', 'ذلك', 'تلك', 'حاله', 'حالات', 'سياق', 'التاليه', 'التالي', 'الاتي', 'الاتيه',
  'مما', 'بما', 'فيما', 'لها', 'له', 'بها', 'به', 'منها', 'منه', 'عنها', 'عنه', 'احد',
  'احدي', 'اي', 'ايه', 'اجابه', 'واحده', 'صحيحه', 'خاطئه', 'تعتبر', 'يعتبر', 'يعد', 'تعد',
  'بشكل', 'حول', 'ال', 'ماعدا', 'عدا', 'باستثناء', 'يتعلق', 'يخص', 'بالنسبه', 'تتعلق',
  'يتميز', 'تتميز', 'يمتاز', 'تمتاز', 'تستخدم', 'يستخدم', 'تستعمل', 'يستعمل', 'يعرف', 'تعرف',
  'تشمل', 'يشمل', 'اكثر', 'الاكثر', 'اقل', 'اهم', 'انسب', 'الانسب', 'افضل', 'الافضل',
  'اسوا', 'الاسوا', 'امثل', 'الامثل', 'شيوعا', 'اشيع', 'بشيع', 'صحيح', 'خاطئ', 'خاطيه',
  'سؤال', 'عباره', 'عبارات', 'تالي', 'تاليه', 'يودي', 'تودي', 'ينتج', 'تنتج', 'نختار',
  'نستخدم', 'نلجا', 'يفضل', 'ينصح', 'واجب', 'اخذها', 'بعين', 'اعتبار', 'يراعي', 'حسب',
  'وفق', 'وفقا', 'اثناء', 'خلال', 'ضمن', 'لدي', 'عندما', 'حين', 'حال', 'اصبح', 'تصبح',
  'يصبح', 'ممكن', 'المرضي', 'مريض', 'لديه', 'لديها', 'عندها', 'طريقه', 'طرق', 'وسيله',
  'وسائل', 'اجراء', 'اجراءات', 'ماده', 'مواد', 'شيء', 'احدها', 'عاده', 'غالبا', 'دوما',
  'فقط', 'مقارنه', 'خاصه', 'اساسيا', 'اساسي', 'بصوره', 'نوع', 'انواع', 'مشاكل', 'مشكله',
  'مكان', 'اماكن', 'منطقه', 'مناطق', 'حيث', 'لانه', 'لان', 'بغيه', 'كي', 'لكي', 'لاجل',
  'بهدف', 'غايه', 'هدف', 'المقصود', 'يقصد', 'تعني', 'يعني', 'تشير', 'يشير', 'تدل', 'يدل',
  'تظهر', 'يظهر', 'المقترحه', 'مناسبه', 'مناسب', 'ملائمه', 'ملائم', 'مطلوب', 'مطلوبه',
  'ضروري', 'مفيد', 'تفيد', 'يفيد', 'تحتاج', 'يحتاج', 'نحتاج', 'موجود', 'توجد', 'يوجد',
  'غير', 'ليس', 'ليست', 'لا', 'لم', 'لن', 'بدون', 'دون', 'تعتمد', 'يعتمد', 'نتيجه',
  'لـ', 'بـ', 'فـ', 'وضعيه', 'وضعيات', 'السن', 'اسنان', 'سن', 'السني', 'السنيه', 'عامه',
  'المؤديه', 'تشكل', 'ظهور', 'حدوث', 'وجود', 'المعده', 'لاستقبال', 'احداث', 'تسبب', 'يسبب',
  'المرضيه', 'كماده', 'بسبب', 'امور', 'الامور', 'يتوافق', 'يشكو', 'تشكو', 'مرحله', 'بمرحله',
]);

const CANON_MAP: Record<string, string> = {
  كوتا: 'كوتابيركا', غوتا: 'كوتابيركا', كوتابيركا: 'كوتابيركا', غوتابيركا: 'كوتابيركا',
  كمبوزت: 'كومبوزت', كمبوزيت: 'كومبوزت', كومبوزيت: 'كومبوزت', كومبوزت: 'كومبوزت',
  شطبه: 'شطب', مشطوب: 'شطب', شطب: 'شطب',
  املغم: 'املغم', فوسفات: 'فوسفات', زنك: 'زنك',
  باسمنت: 'اسمنت', اسمنت: 'اسمنت',
  ايتر: 'ايثر', الايتير: 'ايثر', ايثر: 'ايثر', بولي: 'متعدد',
  الفايبر: 'الياف', الياف: 'الياف', فايبر: 'الياف', frc: 'الياف', مقوي: 'الياف', مقوى: 'الياف',
  وتد: 'وتد', اوتاد: 'وتد',
  موكسيد: 'اوكسيد', اوكسيد: 'اوكسيد', اكسيد: 'اوكسيد', اكاسيد: 'اوكسيد',
  اوجينول: 'اوجينول', يوجينول: 'اوجينول',
  فورموكريزول: 'فورموكريزول', فورمكريزول: 'فورموكريزول',
  تخريش: 'تخريش', مخرش: 'تخريش',
  هيبوكلوريت: 'هيبوكلوريت', صوديوم: 'صوديوم',
  تبطين: 'تبطين', مبطنه: 'تبطين', مبطن: 'تبطين',
  كشف: 'فحص', فحص: 'فحص', تحري: 'فحص', تقصي: 'فحص',
  تشخيص: 'تشخيص', تشخيصي: 'تشخيص', تشخيصيه: 'تشخيص', مشخصه: 'تشخيص',
  علاج: 'علاج', معالجه: 'علاج', تدبير: 'علاج', علاجي: 'علاج', علاجيه: 'علاج',
  اعراض: 'اعراض', مظاهر: 'اعراض', علامات: 'اعراض', تظاهرات: 'اعراض', تظاهر: 'اعراض', يتظاهر: 'اعراض', تتظاهر: 'اعراض', عرض: 'اعراض',
  اوساط: 'وسط', وسط: 'وسط', حفظ: 'حفظ', تخزين: 'حفظ',
  اجهزه: 'جهاز', جهاز: 'جهاز', تعويضات: 'تعويض', تعويض: 'تعويض', تعويضيه: 'تعويض',
  طوق: 'طوق', عروه: 'عروه',
  طفل: 'طفل', اطفال: 'طفل',
  ثنيه: 'ثنيه', ثنايا: 'ثنيه',
  رحي: 'رحي', ارحاء: 'رحي',
  ضاحك: 'ضاحك', ضواحك: 'ضاحك',
  ناب: 'ناب', انياب: 'ناب',
  لثه: 'لثه', لثوي: 'لثه', لثويه: 'لثه',
  لبي: 'لب', لبيه: 'لب', لب: 'لب',
  انكشاف: 'كشف_لب', مكشوف: 'كشف_لب', مكشوفا: 'كشف_لب', انكشفت: 'كشف_لب',
  تغطيه: 'تغطيه', بتر: 'بتر', استئصال: 'استئصال',
  قلع: 'قلع', خلع: 'قلع', مقلوع: 'قلع',
  انخلاع: 'انخلاع', خلعيه: 'انخلاع',
  انغراس: 'انغراس', انغرست: 'انغراس', منغرس: 'انغراس', منغرست: 'انغراس',
  حركه: 'حركه', حركات: 'حركه',
  ازاله: 'ازاله', نحل: 'ازاله', حل: 'ازاله', تزال: 'ازاله', نزيل: 'ازاله',
  تسجيل: 'تسجيل', ونسجل: 'تسجيل', نسجل: 'تسجيل', اعاده: 'اعاده', وتعاد: 'اعاده',
  اختيار: 'اختيار', انتقاء: 'اختيار', اخذ: 'اختيار',
  ملتصقه: 'التصاق', متصله: 'التصاق', التصاق: 'التصاق', بالتصاق: 'التصاق',
  عمر: 'عمر', عمره: 'عمر', سنوات: 'عمر', سنه: 'عمر',
  حافظه: 'حافظه', حافظات: 'حافظه', مسافه: 'مسافه', جبيره: 'جبيره',
  جيب: 'جيب', جيوب: 'جيب',
  موقت: 'موقت', موقته: 'موقت', مؤقت: 'موقت', مؤقته: 'موقت', مؤقتين: 'موقت',
  دايم: 'دايم', دايمه: 'دايم', دائم: 'دايم', دائمه: 'دايم', دائمة: 'دايم', دائمين: 'دايم',
  فتي: 'فتي', فتيه: 'فتي',
  فك: 'فك', فكي: 'فك', فكيه: 'فك',
  سفلي: 'سفلي', سفليه: 'سفلي', علوي: 'علوي', علويه: 'علوي',
  مضغ: 'مضغ', ماضغه: 'مضغ',
  اطباق: 'اطباق', اطباقي: 'اطباق', اطباقيه: 'اطباق',
  مجنحه: 'مجنحه', bitewing: 'مجنحه',
  radiographs: 'صور', صوره: 'صور', صور: 'صور', تصوير: 'صور',
  شعاعيه: 'شعاع', شعاعي: 'شعاع', شعاعيا: 'شعاع', شعاع: 'شعاع',
  داخلي: 'داخلي', internal: 'داخلي',
  امتصاص: 'امتصاص', resorption: 'امتصاص',
  root: 'جذر', جذر: 'جذر', جذور: 'جذر', جذري: 'جذر', جذريه: 'جذر',
  قناه: 'قناه', اقنيه: 'قناه', قنوي: 'قناه',
  تحضير: 'تحضير', تحضيرات: 'تحضير', تحضيري: 'تحضير',
  حفر: 'حفره', حفره: 'حفره', ملاصق: 'ملاصق', ملاصقه: 'ملاصق',
  ترميم: 'ترميم', ترميمات: 'ترميم', ترميميه: 'ترميم', مرممه: 'ترميم',
  حشو: 'حشو', حشوه: 'حشو', حشوات: 'حشو',
  اليه: 'اليه', الي: 'اليه',
  مخدر: 'تخدير', مخدره: 'تخدير', تخدير: 'تخدير',
  حقن: 'حقن', حقنه: 'حقن', محقنه: 'حقن',
  شوك: 'فك', سبيكس: 'سفلي',
  عقد: 'عقده', عقده: 'عقده', لمفاويه: 'لمفاويه', لمفيه: 'لمفاويه',
  سرطان: 'سرطان', سرطاني: 'سرطان', سرطانيه: 'سرطان',
  مخاطيه: 'مخاطيه', نخور: 'نخر', نخر: 'نخر', نخري: 'نخر', نخريه: 'نخر',
  صغيره: 'صغير', صغير: 'صغير', كبيره: 'كبير', كبير: 'كبير',
  رطبه: 'رطبه', رطب: 'رطبه', جافه: 'جاف', جاف: 'جاف',
  فقدان: 'فقد', فقد: 'فقد', غياب: 'فقد', مفقود: 'فقد', مفقوده: 'فقد',
  التهابي: 'التهاب', التهاب: 'التهاب', التهابات: 'التهاب',
  نسيج: 'نسج', نسج: 'نسج',
  عضليه: 'عضل', عضله: 'عضل', عضلات: 'عضل',
  جناحيه: 'جناحيه', انسيه: 'انسيه', انسي: 'انسيه', وحشيه: 'وحشيه', وحشي: 'وحشيه',
  دهليزيه: 'دهليزيه', دهليزي: 'دهليزيه', حنكيه: 'حنكيه', حنكي: 'حنكيه', لسانيه: 'لسانيه', لساني: 'لسانيه',
  كسر: 'كسر', كسور: 'كسر', مكسوره: 'كسر',
  عقب: 'بعد', خيط: 'خيوط', خيوط: 'خيوط',
  افات: 'افه', افه: 'افه',
  تنظير: 'تنظير', سيلانت: 'ساده', ساده: 'ساده', ساد: 'ساده', لاصقه: 'لاصقه',
  منهيه: 'انهاء', انهاء: 'انهاء', تلميع: 'تلميع', صقل: 'تلميع', صقيل: 'تلميع',
  لصاق: 'الصاق', الصاق: 'الصاق', تثبيت: 'تثبيت', مثبت: 'تثبيت',
  قبضات: 'قبضه', قبضه: 'قبضه', ادوات: 'اداه', اداه: 'اداه',
  السنبله: 'سنبله', سنبله: 'سنبله', سنابل: 'سنبله',
  شمع: 'شمع', طبع: 'طبعه', طبعه: 'طبعه', طبعات: 'طبعه',
  صفيحه: 'صفيحه', كامل: 'كامل', كامله: 'كامل',
  جزئي: 'جزئي', جزيي: 'جزئي', جزييه: 'جزئي',
  فوقي: 'فوقي', فوقيه: 'فوقي', فوري: 'فوري', فوريه: 'فوري',
  متحرك: 'متحرك', متحركه: 'متحرك', ثابت: 'ثابت', ثابته: 'ثابت',
  fixed: 'ثابت', movable: 'متحرك', bridge: 'جسر',
  دعامه: 'دعامه', دعامات: 'دعامه', غرسه: 'غرسه', غرسات: 'غرسه', زرعه: 'غرسه', زرعات: 'غرسه', زرع: 'غرسه',
  تاج: 'تاج', تيجان: 'تاج', جسر: 'جسر', جسور: 'جسر', دميه: 'دميه', وصله: 'وصله', وصلات: 'وصله',
  وجوه: 'وجه', وجه: 'وجه', خزف: 'خزف', خزفي: 'خزف', خزفيه: 'خزف', معدن: 'معدن', معدني: 'معدن', معدنيه: 'معدن',
  عمودي: 'عمودي', عض: 'عض', عضه: 'عضه',
  تضاد: 'مضاد', مضاد: 'مضاد', مضادات: 'مضاد',
  استطباب: 'استطباب', استطبابات: 'استطباب', تستطب: 'استطباب', يستطب: 'استطباب', مستطبه: 'استطباب', مستطب: 'استطباب',
  مساوئ: 'مساوئ', مساوي: 'مساوئ', عيوب: 'مساوئ', سيئات: 'مساوئ',
  ميزات: 'فوائد', مميزات: 'فوائد', مزايا: 'فوائد', فوائد: 'فوائد', فائده: 'فوائد', فايده: 'فوائد',
  اضافه: 'اضافه', موضعيه: 'موضعي', موضعي: 'موضعي',
  سبب: 'سبب', اسباب: 'سبب', مسبب: 'سبب', مسببات: 'سبب',
  اختلاط: 'اختلاط', اختلاطات: 'اختلاط', مضاعفات: 'اختلاط',
  مواشير: 'مواشير', مينائيه: 'مينا', مينا: 'مينا', عاج: 'عاج', عاجي: 'عاج', عاجيه: 'عاج',
  ملاطي: 'ملاط', مالطي: 'ملاط', ملاط: 'ملاط', ملاطيه: 'ملاط', ملتقي: 'ملتقي',
  حدبه: 'حدبه', شريحه: 'شريحه', علقه: 'علقه', تخثر: 'علقه',
  جفاف: 'جفاف', سيلان: 'سيلان', ضزز: 'ضزز', الم: 'الم', الالم: 'الم', الام: 'الم', المي: 'الم', بالم: 'الم',
  حساسيه: 'حساسيه', تحسسيه: 'تحسس', تحسسي: 'تحسس', صدمه: 'صدمه', نزف: 'نزف',
  كبدي: 'كبد', كبديه: 'كبد', كبد: 'كبد', كيس: 'كيس', اكياس: 'كيس', ورم: 'ورم', اورام: 'ورم', ورميه: 'ورم',
  hematoma: 'دموي', دموي: 'دموي',
  فلور: 'فلور', فلوريد: 'فلور', لواصق: 'لواصق', لاصق: 'لواصق',
  تخفيف: 'تخفيف', تخفف: 'تخفيف', يخفف: 'تخفيف', تزيد: 'زيادة', يزيد: 'زيادة', زياده: 'زيادة',
  نقص: 'نقص', نقصان: 'نقص', انقاص: 'نقص',
  ارواء: 'ارواء', غسول: 'ارواء', تطهير: 'تطهير', تعقيم: 'تعقيم',
  مبرد: 'مبارد', مبارد: 'مبارد', دوار: 'دوار',
  الحل: 'حلا', حلا: 'حلا', حلول: 'حلا',
  مقبض: 'مقبض', مقبضه: 'مقبض', اوعيه: 'اوعيه', وعائي: 'اوعيه', وعائيه: 'اوعيه',
  طول: 'طول', عامل: 'عامل', ذروي: 'ذروه', ذرويه: 'ذروه', ذروه: 'ذروه',
  محيط: 'محيط', محيطيه: 'محيط', محيطي: 'محيط', مركزي: 'مركزي', مركزيه: 'مركزي',
  مرقيه: 'مرقي', مرقي: 'مرقي', مرقئ: 'مرقي',
  الجلفوم: 'جلفوم', جلفوم: 'جلفوم', gelfoam: 'جلفوم',
  شريط: 'خط', خط: 'خط', هاله: 'خط', white: 'ابيض', line: 'خط', ابيض: 'ابيض', بيضاء: 'ابيض',
  النمذجه: 'نمذجه', نمذجه: 'نمذجه',
  ستانلس: 'ستانلس', ستيل: 'ستانلس', ss: 'ستانلس', فولاذيه: 'ستانلس',
  عفوي: 'عفوي', عفويه: 'عفوي',
  chamfer: 'شبه_كتف',
  ذقن: 'ذقنيه', ذقني: 'ذقنيه', ذقنيه: 'ذقنيه',
  ضرسيه: 'ضرسيه', لاميه: 'لاميه', بطنين: 'بطنين', بطن: 'بطنين',
  وجنه: 'وجنه', خد: 'خد', ابيضاض: 'ابيضاض', ضفيره: 'ضفيره', وريديه: 'وريديه',
  علاقه: 'علاقه', علاقات: 'علاقه', تجربه: 'تجربه', تنضيد: 'تنضيد',
  معجون: 'معاجين', معاجين: 'معاجين',
  ساركوما: 'سرطان', اللمفوما: 'لمفوما', كابوزي: 'كابوزي', ايدز: 'ايدز',
  حارق: 'حارق', نيكوتين: 'نيكوتين',
  مظهر: 'اعراض',
  '85': 'رحي_تانيه_سفليه', '75': 'رحي_تانيه_سفليه',
  '64': 'رحي_اولي_علويه', '54': 'رحي_اولي_علويه',
  '65': 'رحي_تانيه_علويه', '55': 'رحي_تانيه_علويه',
  '74': 'رحي_اولي_سفليه', '84': 'رحي_اولي_سفليه',
  صفات: 'صفه', صفه: 'صفه',
  وقايه: 'وقايه', للوقايه: 'وقايه',
  خطوه: 'خطوه', خطوات: 'خطوه',
  اول: 'اول', اولا: 'اول', الاولي: 'اول',
  حواف: 'حواف', هامش: 'حواف', حافه: 'حواف',
  شبه: 'شبه', كتف: 'كتف',
  معقد: 'معقد', معقده: 'معقد',
  تاجي: 'تاج', تاجيه: 'تاج',
};

const KEEP_PREFIX_LIST = new Set([
  'التهاب', 'التصاق', 'التماس', 'التخدير', 'الترميم', 'التحضير',
  'الكيس', 'الالم', 'الاليه', 'الاول', 'الاولي', 'الاورام',
  'الاسنان', 'الاشعه', 'الاوعيه', 'الاطباق', 'الانف', 'الفك',
  'لثه', 'لثوي', 'لثويه', 'لب', 'لبي', 'لبيه', 'لسان', 'لساني', 'لسانيه',
  'لون', 'لواصق', 'لطاخه', 'لمفاويه', 'لمفيه', 'للوقايه',
  'فك', 'فكي', 'فكيه', 'فلور', 'فوسفات', 'فحص', 'فقد', 'فم', 'فموي', 'فوقي', 'فوري',
  'فايده', 'فائده', 'فايبر', 'فقاع', 'فقاعيه', 'فتي', 'فتيه',
  'كيس', 'كسر', 'كسور', 'كبد', 'كبديه', 'كبير', 'كامل', 'كامله', 'كشف',
  'كوتا', 'كوتابيركا', 'كومبوزت', 'كومبوزيت', 'كمبوزت', 'كمبوزيت',
  'وتد', 'وجه', 'وجوه', 'وسط', 'وصله', 'وصلات', 'ورم', 'وحشي', 'وحشيه', 'وعائي', 'وضعيه',
  'بطانه', 'بتر', 'بعد', 'بزوغ', 'بانوراما', 'بولي', 'بين', 'بطن', 'بطنين',
]);

const NEGATIVE_MARKERS = [
  'ما عدا',
  'باستثناء',
  'خاطئه',
  'غير صحيح',
  'لا يستطب',
  'لا تستخدم',
  'لا تستعمل',
  'لا يمكن استخدام',
  'لا يتوافق',
  'لا ينصح',
  'لا يفضل',
  'لا تصلح',
  'لا تسبب',
  'لا يسبب',
  'لا يتدخل',
  'لا يحتوي',
  'لا تحوي',
  'لا تشمل',
  'لا تفيد',
  'لا يوثر',
  'لا تحتاج',
  'لا نحتاج',
  'ليست من',
  'ليس من',
  'الاسوا',
  'اسوا',
];

function hasNegativePolarity(rawText: string, normalizedStem: string): boolean {
  if (NEGATIVE_INSTRUCTION_RE.test(rawText)) return true;
  if (/(?:^|\s)عدا(?:\s|$)/.test(normalizedStem)) return true;
  return NEGATIVE_MARKERS.some((marker) => normalizedStem.includes(marker));
}

function stemToken(raw: string): string {
  if (CANON_MAP[raw]) return CANON_MAP[raw];
  let s = raw;
  if (/^[وبفكل]ال/.test(s) && s.length > 5 && !s.startsWith('لال')) {
    const cand = s.slice(2);
    if (CANON_MAP[cand]) return CANON_MAP[cand];
    const withoutAl = s.slice(3);
    if (CANON_MAP[withoutAl]) return CANON_MAP[withoutAl];
    if (!cand.startsWith('التهاب') && !cand.startsWith('التصاق')) {
      s = withoutAl;
    } else {
      s = cand;
    }
  } else if (s.startsWith('ال') && s.length > 4) {
    const withoutAl = s.slice(2);
    if (CANON_MAP[withoutAl]) return CANON_MAP[withoutAl];
    if (!s.startsWith('التهاب') && !s.startsWith('التصاق')) {
      s = withoutAl;
    }
  } else if (
    /^[بفل]/.test(s) &&
    s.length >= 4 &&
    /[\u0600-\u06FF]/.test(s) &&
    !KEEP_PREFIX_LIST.has(s)
  ) {
    const sliced = s.slice(1);
    if (CANON_MAP[sliced]) return CANON_MAP[sliced];
    if (
      s.startsWith('ل') &&
      [
        'كشف', 'فحص', 'سن', 'رحي', 'ثنيه', 'مريض', 'طفل', 'جيب', 'جذر', 'لب', 'حشو', 'قلع', 'بتر',
        'ترميم', 'تثبيت', 'علاج', 'تشخيص', 'تحضير', 'تخدير', 'مرض', 'تشكيل', 'ظهور',
      ].includes(sliced)
    ) {
      s = sliced;
    } else if (/^[بف]/.test(s) && CANON_MAP[sliced]) {
      s = sliced;
    }
  }
  if (CANON_MAP[s]) return CANON_MAP[s];
  if (s.length > 4 && s.endsWith('يه')) {
    const base = s.slice(0, -1);
    if (CANON_MAP[base]) return CANON_MAP[base];
    const baseNoI = s.slice(0, -2);
    if (CANON_MAP[baseNoI]) return CANON_MAP[baseNoI];
  }
  return s;
}

function extractMeaningfulTokens(normalizedText: string, arabicOnly = false): Set<string> {
  const tokens = normalizedText.split(' ').filter(Boolean);
  const out = new Set<string>();
  for (const token of tokens) {
    if (token.length <= 1) continue;
    if (arabicOnly && /^[a-z0-9]+$/i.test(token) && !CANON_MAP[token]) continue;
    if (STOP_WORDS.has(token)) continue;
    const stripped = stemToken(token);
    if (STOP_WORDS.has(stripped) || stripped.length <= 1) continue;
    out.add(stripped);
  }
  return out;
}

interface QualifierProfile {
  directness: -1 | 0 | 1;
  reversibility: -1 | 0 | 1;
  indication: -1 | 0 | 1;
  dentureKind: -1 | 0 | 1;
  chamber: -1 | 0 | 1;
  coop: -1 | 0 | 1;
  vertDim: -1 | 0 | 1;
  effectDir: -1 | 0 | 1;
  depth: -1 | 0 | 1;
  painType: -1 | 0 | 1;
  dentition: -1 | 0 | 1;
  cystIdx: number;
  radIdx: number;
  pulpCap: boolean;
  indirectCosm: boolean;
  sympTx: -1 | 0 | 1;
  arch: 0 | 1 | 2 | 3;
  laterality: -1 | 0 | 1;
  molarSet: '' | '1' | '2' | '12';
  spaceMaintainerAge: number | null;
  softTissue: boolean;
  maxSinus: boolean;
  dryMouth: boolean;
  pain: boolean;
  leukoplakia: boolean;
  hematoma: boolean;
  down: boolean;
  marginType: -1 | 0 | 1;
  prevention: boolean;
  eccTraits: boolean;
}

const CYST_PATTERNS = [
  /(?:ال)?انفي (?:ال)?حنكي/,
  /(?:ال)?كريوي (?:ال)?فكي/,
  /متبقي/,
  /تاجي/,
  /بزوغ/,
  /ذروي/,
  /سني (?:ال)?منشا/,
  /مخاطي/,
  /ضفدعي/,
  /رقبي/,
];

const RAD_PATTERNS = [
  /مجنحه|bitewing/,
  /اطباقيه?/,
  /بانورام/,
  /cbct/,
  /ظليل/,
  /واترز|water/,
  /تاون|towne/,
];

function extractQualifierProfile(rawText: string): QualifierProfile {
  const s = baseNormalizeRaw(rawText);

  const nonDirect = /(?:^|\s)غير (?:ال)?مباشره?(?:\s|$)/.test(s);
  const direct = !nonDirect && /(?:^|\s)(?:بالطريقه )?(?:ال)?مباشره?(?:\s|$)/.test(s);

  const irrev = /غير (?:ال)?ردود/.test(s);
  const rev = !irrev && /(?:^|\s)(?:ال)?ردود(?:\s|$)/.test(s);

  const contra = /مضاد(?:ات)? استطباب/.test(s);
  const ind = !contra && /(?:^|\s)(?:تستطب|يستطب|مستطبه?|استطباب)(?:\s|$)/.test(s);

  const overdenture = /(?:^|\s)(?:ال)?فوقيه?(?:\s|$)/.test(s);
  const immDenture = /(?:^|\s)(?:ال)?فوريه?(?:\s|$)/.test(s);

  const exclusivePair = (r1: RegExp, r2: RegExp): -1 | 0 | 1 => {
    const t1 = r1.test(s);
    const t2 = r2.test(s);
    if (t1 && !t2) return -1;
    if (t2 && !t1) return 1;
    return 0;
  };

  const perm = /(?:^|\s)(?:ال)?دايمه?(?:\s|$)/.test(s);
  const temp = /(?:^|\s)(?:ال)?موقته?(?:\s|$)/.test(s);

  const symp = /(?:^|\s)(?:اعراض|مظاهر|علامات)(?:\s|$)/.test(s);
  const tx = /(?:^|\s)(?:علاج|معالجه|تدبير)(?:\s|$)/.test(s);

  const upper = /(?:^|\s)(?:ال)?علويه?(?:\s|$)|(?:^|\s)(?:54|55|64|65|11|21|16|26)(?:\s|$)/.test(s);
  const lower = /(?:^|\s)(?:ال)?سفليه?(?:\s|$)|(?:^|\s)(?:74|75|84|85|36|46)(?:\s|$)/.test(s);
  const arch: 0 | 1 | 2 | 3 = upper && lower ? 3 : upper ? 1 : lower ? 2 : 0;

  const uni = /احادي الجانب|جهه واحده|في طرف واحد|فقط|يمني|يسري/.test(s);
  const bi = /ثناييه? الجانب|علي الطرفين|في الطرفين|من الجانبين|في الجانبين/.test(s);

  const hasM1 =
    /(?:الرحي|الارحاء|رحي) (?:ال)?اولي/.test(s) || /(?:^|\s)(?:54|64|74|84)(?:\s|$)/.test(s);
  const hasM2 =
    /(?:الرحي|الارحاء|رحي) (?:ال)?ثانيه/.test(s) || /(?:^|\s)(?:55|65|75|85)(?:\s|$)/.test(s);
  const hasBothM = /الاولي والثانيه|اولي وثانيه/.test(s) || (hasM1 && hasM2);
  const molarSet: '' | '1' | '2' | '12' = hasBothM ? '12' : hasM1 ? '1' : hasM2 ? '2' : '';

  let spaceMaintainerAge: number | null = null;
  if (/حافظه/.test(s)) {
    const m = s.match(/(?:عمر|بعمر|عمره)\s*(\d+(?:\.\d+)?)/);
    if (m) spaceMaintainerAge = parseFloat(m[1]);
  }

  const hasChamfer = /شبه كتف|chamfer/.test(s);
  const hasShoulder = !hasChamfer && /(?:^|\s)كتف(?:\s|$)/.test(s);

  return {
    directness: nonDirect ? -1 : direct ? 1 : 0,
    reversibility: irrev ? -1 : rev ? 1 : 0,
    indication: contra ? -1 : ind ? 1 : 0,
    dentureKind: overdenture && !immDenture ? 1 : immDenture && !overdenture ? -1 : 0,
    chamber: exclusivePair(/(?:^|\s)وحيد الحجر/, /(?:^|\s)متعدد الحجر/),
    coop: exclusivePair(/(?:^|\s)غير متعاون/, /(?:^|\s)متعاون/),
    vertDim: exclusivePair(/(?:^|\s)نقص البعد/, /(?:^|\s)زياده البعد/),
    effectDir: exclusivePair(
      /(?:^|\s)تخفف(?:\s|$)|(?:^|\s)تخفيف(?:\s|$)/,
      /(?:^|\s)تزيد(?:\s|$)|(?:^|\s)زياده(?:\s|$)/
    ),
    depth: exclusivePair(/(?:^|\s)ضحله?(?:\s|$)/, /(?:^|\s)عميقه?(?:\s|$)/),
    painType: exclusivePair(/(?:^|\s)(?:ماء )?بارد(?:\s|$)/, /(?:^|\s)(?:عفوي|ليلي)(?:\s|$)/),
    dentition: perm && !temp ? 1 : temp && !perm ? -1 : 0,
    cystIdx: CYST_PATTERNS.findIndex((r) => r.test(s)),
    radIdx: RAD_PATTERNS.findIndex((r) => r.test(s)),
    pulpCap: /تغطيه لبيه|التغطيه اللبيه/.test(s),
    indirectCosm: /الترميمات التجميليه/.test(s),
    sympTx: symp && !tx ? 1 : tx && !symp ? -1 : 0,
    arch,
    laterality: uni && !bi ? 1 : bi && !uni ? -1 : 0,
    molarSet,
    spaceMaintainerAge,
    softTissue: /النسج الرخوه/.test(s),
    maxSinus: /الجيب الفكي/.test(s),
    dryMouth: /جفاف الفم/.test(s),
    pain: /(?:^|\s)الالم(?:\s|$)/.test(s),
    leukoplakia: /ابيضاض/.test(s),
    hematoma: /الورم الدموي/.test(s),
    down: /منغولي/.test(s),
    marginType: hasChamfer ? 1 : hasShoulder ? -1 : 0,
    prevention: /الوقايه|للوقايه/.test(s),
    eccTraits: /(?:تصيب|تبتدي|صفات)/.test(s),
  };
}

function areQualifiersIncompatible(a: QualifierProfile, b: QualifierProfile): boolean {
  if (a.directness * b.directness === -1) return true;
  if (a.reversibility * b.reversibility === -1) return true;
  if (a.indication * b.indication === -1) return true;
  if (a.dentureKind * b.dentureKind === -1) return true;
  if (a.chamber * b.chamber === -1) return true;
  if (a.coop * b.coop === -1) return true;
  if (a.vertDim * b.vertDim === -1) return true;
  if (a.effectDir * b.effectDir === -1) return true;
  if (a.depth * b.depth === -1) return true;
  if (a.painType * b.painType === -1) return true;
  if (a.dentition * b.dentition === -1) return true;

  if (a.cystIdx !== -1 && b.cystIdx !== -1 && a.cystIdx !== b.cystIdx) return true;
  if (a.radIdx !== -1 && b.radIdx !== -1 && a.radIdx !== b.radIdx) return true;

  if ((a.pulpCap && b.indirectCosm) || (b.pulpCap && a.indirectCosm)) return true;
  if (a.sympTx * b.sympTx === -1) return true;

  if ((a.arch === 1 && b.arch === 2) || (a.arch === 2 && b.arch === 1)) return true;
  if ((a.arch === 3 || b.arch === 3) && a.arch !== b.arch) return true;

  if (a.laterality * b.laterality === -1) return true;
  if (a.molarSet && b.molarSet && a.molarSet !== b.molarSet) return true;

  if (a.spaceMaintainerAge !== null && b.spaceMaintainerAge !== null) {
    if (
      (a.spaceMaintainerAge < 6 && b.spaceMaintainerAge >= 6) ||
      (b.spaceMaintainerAge < 6 && a.spaceMaintainerAge >= 6)
    ) {
      return true;
    }
  }

  if ((a.softTissue && b.maxSinus) || (b.softTissue && a.maxSinus)) return true;
  if ((a.dryMouth && b.pain) || (b.dryMouth && a.pain)) return true;
  if ((a.leukoplakia && b.hematoma) || (b.leukoplakia && a.hematoma)) return true;
  if (a.down !== b.down) return true;
  if (a.marginType * b.marginType === -1) return true;
  if ((a.prevention && b.eccTraits) || (b.prevention && a.eccTraits)) return true;

  return false;
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function overlapStats(a: Set<string>, b: Set<string>): { intersection: number; ratio: number } {
  if (a.size === 0 || b.size === 0) return { intersection: 0, ratio: 0 };
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const minSize = Math.min(a.size, b.size);
  return { intersection, ratio: minSize === 0 ? 0 : intersection / minSize };
}

function buildCharTrigrams(text: string): Map<string, number> {
  const padded = ` ${text.replace(/\s+/g, ' ')} `;
  const map = new Map<string, number>();
  for (let i = 0; i <= padded.length - 3; i++) {
    const tri = padded.slice(i, i + 3);
    map.set(tri, (map.get(tri) ?? 0) + 1);
  }
  return map;
}

function diceTrigramSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let totalA = 0;
  let totalB = 0;
  let overlap = 0;
  for (const v of a.values()) totalA += v;
  for (const v of b.values()) totalB += v;
  if (totalA === 0 || totalB === 0) return 0;
  for (const [k, vA] of a.entries()) {
    const vB = b.get(k);
    if (vB) overlap += Math.min(vA, vB);
  }
  return (2 * overlap) / (totalA + totalB);
}

interface IndexedQuestion {
  question: Question;
  normStem: string;
  isNegative: boolean;
  qual: QualifierProfile;
  stemTokens: Set<string>;
  arTokens: Set<string>;
  stemTrigrams: Map<string, number>;
  normCorrectText: string;
  correctTokens: Set<string>;
  optionTokens: Set<string>;
  conceptTokens: Set<string>;
}

function indexQuestion(question: Question): IndexedQuestion {
  const normStem = normalizeForCluster(question.text);
  const correctOpt = question.correctOption
    ? question.options.find((o) => o.letter === question.correctOption)?.text ?? ''
    : '';
  const allOptsText = question.options.map((o) => normalizeForCluster(o.text)).join(' ');
  const stemTokens = extractMeaningfulTokens(normStem, false);
  const arTokens = extractMeaningfulTokens(normStem, true);
  const normCorrectText = normalizeForCluster(correctOpt);
  const correctTokens = extractMeaningfulTokens(normCorrectText, false);
  const conceptTokens = new Set<string>([...stemTokens, ...correctTokens]);

  return {
    question,
    normStem,
    isNegative: hasNegativePolarity(question.text, normStem),
    qual: extractQualifierProfile(question.text),
    stemTokens,
    arTokens,
    stemTrigrams: buildCharTrigrams(normStem),
    normCorrectText,
    correctTokens,
    optionTokens: extractMeaningfulTokens(allOptsText, false),
    conceptTokens,
  };
}

function matchRelation(a: IndexedQuestion, b: IndexedQuestion): 'exact' | 'similar' | null {
  if (areQualifiersIncompatible(a.qual, b.qual)) {
    return null;
  }

  if (a.normStem.length >= 8 && a.normStem === b.normStem) {
    return a.isNegative === b.isNegative ? 'exact' : null;
  }

  const triSim = diceTrigramSimilarity(a.stemTrigrams, b.stemTrigrams);
  const bestTok = Math.max(
    jaccardSimilarity(a.stemTokens, b.stemTokens),
    jaccardSimilarity(a.arTokens, b.arTokens)
  );
  const stemOverlap = overlapStats(a.stemTokens, b.stemTokens);
  const optSim = jaccardSimilarity(a.optionTokens, b.optionTokens);

  // Questions within the same exam cycle are distinct unless nearly verbatim
  if (a.question.cycleId === b.question.cycleId) {
    if (bestTok >= 0.85 && triSim >= 0.78 && a.isNegative === b.isNegative) {
      return 'similar';
    }
    return null;
  }

  const ansOverlap = overlapStats(a.correctTokens, b.correctTokens);
  const sameAnswer =
    a.normCorrectText.length >= 3 &&
    b.normCorrectText.length >= 3 &&
    (a.normCorrectText === b.normCorrectText ||
      jaccardSimilarity(a.correctTokens, b.correctTokens) >= 0.6 ||
      (ansOverlap.intersection >= 2 && ansOverlap.ratio >= 0.75) ||
      (ansOverlap.intersection >= 3 && ansOverlap.ratio >= 0.6));

  if (a.isNegative !== b.isNegative) {
    if (
      (triSim >= 0.86 && bestTok >= 0.8) ||
      (bestTok >= 0.58 && stemOverlap.intersection >= 2 && optSim >= 0.22) ||
      (bestTok >= 0.65 &&
        stemOverlap.intersection >= 2 &&
        triSim >= 0.42 &&
        (a.normStem.includes(b.normStem) || b.normStem.includes(a.normStem)))
    ) {
      return 'similar';
    }
    return null;
  }

  if (a.stemTokens.size < 2 || b.stemTokens.size < 2) {
    return triSim >= 0.78 || (bestTok >= 0.8 && (optSim >= 0.32 || sameAnswer))
      ? 'similar'
      : null;
  }

  const minTokSize = Math.min(a.stemTokens.size, b.stemTokens.size);
  const maxTokSize = Math.max(a.stemTokens.size, b.stemTokens.size);

  if (minTokSize === 2 && maxTokSize >= 3) {
    if (bestTok >= 0.75 || triSim >= 0.72) return 'similar';
    if (stemOverlap.intersection >= 2 && (sameAnswer || optSim >= 0.38)) return 'similar';
    return null;
  }

  if (bestTok >= 0.6 || triSim >= 0.67) {
    return 'similar';
  }

  if (bestTok >= 0.36 && triSim >= 0.42 && (sameAnswer || optSim >= 0.38)) {
    return 'similar';
  }

  if (sameAnswer && stemOverlap.intersection >= 2 && (triSim >= 0.44 || optSim >= 0.38)) {
    return 'similar';
  }

  if (
    sameAnswer &&
    stemOverlap.intersection >= 3 &&
    stemOverlap.ratio >= 0.45 &&
    (optSim >= 0.22 || bestTok >= 0.32)
  ) {
    return 'similar';
  }

  if (stemOverlap.intersection >= 6 && triSim >= 0.58) {
    return 'similar';
  }

  if (
    stemOverlap.intersection >= 3 &&
    stemOverlap.ratio >= 0.48 &&
    triSim >= 0.5 &&
    optSim >= 0.35
  ) {
    return 'similar';
  }

  if (
    sameAnswer &&
    a.conceptTokens.size >= 4 &&
    b.conceptTokens.size >= 4 &&
    jaccardSimilarity(a.conceptTokens, b.conceptTokens) >= 0.56 &&
    stemOverlap.intersection >= 2
  ) {
    return 'similar';
  }

  return null;
}

export function partitionAxisQuestions(axisId: AxisId, allQuestions: Question[]): AxisBankPartition {
  const axis = AXIS_MAP[axisId];
  const axisQuestions = allQuestions.filter((q) => q.axis === axisId);
  const indexed = axisQuestions.map(indexQuestion);

  interface Cluster {
    rep: IndexedQuestion;
    members: IndexedQuestion[];
    kind: 'exact' | 'similar';
  }

  const clusters: Cluster[] = [];

  for (const item of indexed) {
    let bestCluster: Cluster | null = null;
    let bestKind: 'exact' | 'similar' = 'similar';
    let bestScore = -1;

    for (const cluster of clusters) {
      if (cluster.members.some((m) => areQualifiersIncompatible(m.qual, item.qual))) {
        continue;
      }

      let matchedHere = false;
      let localKind: 'exact' | 'similar' = 'similar';
      let maxTri = 0;

      for (const member of cluster.members) {
        const rel = matchRelation(member, item);
        if (rel) {
          matchedHere = true;
          if (rel === 'exact') localKind = 'exact';
          const tri = diceTrigramSimilarity(member.stemTrigrams, item.stemTrigrams);
          if (tri > maxTri) maxTri = tri;
        }
      }

      if (matchedHere && maxTri > bestScore) {
        bestScore = maxTri;
        bestCluster = cluster;
        bestKind = localKind;
      }
    }

    if (bestCluster) {
      bestCluster.members.push(item);
      if (bestKind === 'similar') {
        bestCluster.kind = 'similar';
      }
    } else {
      clusters.push({
        rep: item,
        members: [item],
        kind: 'exact',
      });
    }
  }

  const repeatedGroups: DuplicateGroup[] = [];
  const uniqueQuestions: Question[] = [];

  let groupIndex = 1;
  for (const cluster of clusters) {
    if (cluster.members.length >= 2) {
      const occurrences = cluster.members.map((m) => m.question);
      const canonicalQuestion =
        occurrences.find((q) => q.correctOption !== null) ?? occurrences[0];
      repeatedGroups.push({
        groupId: `${axisId}_grp_${groupIndex++}`,
        axis: axisId,
        canonicalQuestion,
        occurrences,
        repeatCount: occurrences.length,
        similarityKind: cluster.kind,
      });
    } else {
      uniqueQuestions.push(cluster.members[0].question);
    }
  }

  repeatedGroups.sort((a, b) => b.repeatCount - a.repeatCount);

  const repeatedTotalQuestions = repeatedGroups.reduce(
    (sum, grp) => sum + grp.occurrences.length,
    0
  );

  return {
    axis,
    totalQuestions: axisQuestions.length,
    repeatedGroups,
    repeatedTotalQuestions,
    uniqueQuestions,
  };
}

export function buildFullBankPartitions(allQuestions: Question[]): Record<AxisId, AxisBankPartition> {
  const result = {} as Record<AxisId, AxisBankPartition>;
  for (const axis of AXES) {
    result[axis.id] = partitionAxisQuestions(axis.id, allQuestions);
  }
  return result;
}

function shuffleInPlace<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export type ExamDistributionMode = 'weighted' | 'uniform';

export function generateRandomExam(
  allQuestions: Question[],
  count = 120,
  options: {
    mode?: ExamDistributionMode;
    rng?: () => number;
    avoidRepeatedStems?: boolean;
  } = {}
): Question[] {
  const mode = options.mode ?? 'weighted';
  const rng = options.rng ?? Math.random;
  const avoidRepeatedStems = options.avoidRepeatedStems ?? true;

  const gradable = allQuestions.filter((q) => q.correctOption !== null);
  const seenStems = new Set<string>();
  const pickedIds = new Set<string>();
  const selected: Question[] = [];

  const tryPickFromPool = (pool: Question[], targetAdd: number) => {
    const shuffled = shuffleInPlace(pool, rng);
    let added = 0;

    // First pass: prefer distinct normalized stems
    for (const q of shuffled) {
      if (added >= targetAdd) break;
      if (pickedIds.has(q.id)) continue;
      const stem = normalizeArabicText(q.text);
      if (avoidRepeatedStems && seenStems.has(stem)) continue;
      pickedIds.add(q.id);
      seenStems.add(stem);
      selected.push(q);
      added++;
    }

    // Second pass if stem deduplication left us short of quota
    if (added < targetAdd) {
      for (const q of shuffled) {
        if (added >= targetAdd) break;
        if (pickedIds.has(q.id)) continue;
        pickedIds.add(q.id);
        selected.push(q);
        added++;
      }
    }
  };

  if (mode === 'weighted') {
    const quotas = AXES.map((axis, idx) => {
      if (idx === AXES.length - 1) return 0;
      return Math.round((axis.examWeightPercent / 100) * count);
    });
    const assignedSoFar = quotas.reduce((s, n) => s + n, 0);
    quotas[AXES.length - 1] = Math.max(0, count - assignedSoFar);

    AXES.forEach((axis, idx) => {
      const axisPool = gradable.filter((q) => q.axis === axis.id);
      tryPickFromPool(axisPool, quotas[idx]);
    });

    // Backfill if any axis had fewer gradable questions than its quota
    if (selected.length < count) {
      tryPickFromPool(gradable, count - selected.length);
    }

    // Keep questions grouped consecutively by axis (never interleaved across axes)
    const axisOrder = new Map(AXES.map((a, idx) => [a.id, idx]));
    return selected
      .slice(0, count)
      .sort((a, b) => (axisOrder.get(a.axis) ?? 0) - (axisOrder.get(b.axis) ?? 0));
  }

  tryPickFromPool(gradable, count);
  const axisOrder = new Map(AXES.map((a, idx) => [a.id, idx]));
  return selected
    .slice(0, count)
    .sort((a, b) => (axisOrder.get(a.axis) ?? 0) - (axisOrder.get(b.axis) ?? 0));
}

export function gradeExam(
  examQuestions: Question[],
  answers: Record<string, OptionLetter | undefined>
): ExamGradeReport {
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  const axisStats = new Map<
    AxisId,
    { total: number; correct: number; wrong: number; unanswered: number }
  >();
  for (const axis of AXES) {
    axisStats.set(axis.id, { total: 0, correct: 0, wrong: 0, unanswered: 0 });
  }

  const items = examQuestions.map((question) => {
    const selectedOption = answers[question.id] ?? null;
    const isUnanswered = selectedOption === null;
    const isCorrect =
      !isUnanswered && question.correctOption !== null && selectedOption === question.correctOption;

    const stat = axisStats.get(question.axis)!;
    stat.total += 1;

    if (isUnanswered) {
      unansweredCount += 1;
      stat.unanswered += 1;
    } else if (isCorrect) {
      correctCount += 1;
      stat.correct += 1;
    } else {
      wrongCount += 1;
      stat.wrong += 1;
    }

    return {
      question,
      selectedOption,
      isCorrect,
      isUnanswered,
    };
  });

  const totalQuestions = examQuestions.length;
  const percentage =
    totalQuestions === 0 ? 0 : Math.round((correctCount / totalQuestions) * 1000) / 10;

  const axisBreakdown: ExamAxisBreakdown[] = AXES.map((axis) => {
    const st = axisStats.get(axis.id)!;
    return {
      axisId: axis.id,
      axisTitle: axis.title,
      total: st.total,
      correct: st.correct,
      wrong: st.wrong,
      unanswered: st.unanswered,
      percentage: st.total === 0 ? 0 : Math.round((st.correct / st.total) * 1000) / 10,
    };
  }).filter((row) => row.total > 0);

  return {
    totalQuestions,
    correctCount,
    wrongCount,
    unansweredCount,
    percentage,
    passed: percentage >= 60,
    axisBreakdown,
    items,
  };
}
