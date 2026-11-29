import type { AxisInfo } from '../types/question';

export const AXES: AxisInfo[] = [
  {
    id: 'endo_restorative',
    title: 'المداواة اللبية والترميمية',
    shortTitle: 'المداواة اللبية والترميمية',
    description: 'معالجة الأقنية الجذرية، التحضير والإرواء، حشوات الأملغم والكمبوزت، الترميمات المحافظة والوتدية.',
    examWeightPercent: 20,
  },
  {
    id: 'oral_med_rad',
    title: 'طب الفم والأشعة',
    shortTitle: 'طب الفم والأشعة',
    description: 'الآفات الفموية والسرطانية، أمراض الغدد اللعابية، التصوير الشعاعي الذروي والبانورامي والـ CBCT.',
    examWeightPercent: 15,
  },
  {
    id: 'pediatric_prev',
    title: 'طب الأطفال والطب الوقائي',
    shortTitle: 'طب الأطفال والوقائي',
    description: 'معالجات الأسنان المؤقتة والفتية، حافظات المسافة، الرضوض السنية، الفلور، وتدبير سلوك الطفل.',
    examWeightPercent: 15,
  },
  {
    id: 'perio',
    title: 'اللثة والنسج حول السنية',
    shortTitle: 'اللثة والنسج حول السنية',
    description: 'أمراض اللثة والنسج الداعمة، السبر والجيوب، مفترق الجذور، الشرائح والطعوم الجراحية.',
    examWeightPercent: 10,
  },
  {
    id: 'prosth',
    title: 'التعويضات الثابتة والمتحركة',
    shortTitle: 'التعويضات الثابتة والمتحركة',
    description: 'التيجان والجسور، خطوط الإنهاء والطبعات، الأجهزة الكاملة والجزئية المعدنية والإطباق.',
    examWeightPercent: 20,
  },
  {
    id: 'surgery',
    title: 'الجراحة والقلع والتخدير',
    shortTitle: 'الجراحة والقلع والتخدير',
    description: 'التخدير الموضعي والاختلاطات، القلع البسيط والجراحي، الكسور الفكية، والأدوية الإسعافية.',
    examWeightPercent: 20,
  },
];

export const AXIS_MAP = Object.fromEntries(AXES.map((a) => [a.id, a])) as Record<
  AxisInfo['id'],
  AxisInfo
>;
