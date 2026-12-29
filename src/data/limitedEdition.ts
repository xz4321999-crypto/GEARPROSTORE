import { CategoryId, Product } from '../types';

export const AURA01_BLUEPRINT_IMAGE =
  '/assets/aistudio/aeb4ab24-d12a-4041-8684-b61cf9db1e9d_7d5641d1.webp';

export const AURA01_KEYCAP_DETAIL_IMAGE =
  '/assets/aistudio/aeb4ab24-d12a-4041-8684-b61cf9db1e9d_302f713f.jpg';

export const LIMITED_EDITION_PRODUCT: Product = {
  id: 'aura-01-limited-edition-artisan-set',
  name: 'AURA-01 Limited Edition Mechanical Keyboard & Artisan Keycap Set (001/100)',
  brand: 'GEAR PRO STORE',
  category: CategoryId.KeyboardsAndCaps,
  categoryLabelTh: 'สินค้าลิมิเต็ด',
  categoryLabelEn: 'Limited Edition',
  price: 12900,
  connectivity: '2.4GHz Wireless / Bluetooth 5.1 / USB-C',
  specs: [
    'ผลิตจำกัดเพียง 100 ชุดทั่วโลก (สลักหมายเลขประจำตัว 001 / 100)',
    'เคสพกพาบานพับทอง 95° ขนาด 310 × 125 × 42 มม. ขอบทองปัดเงา',
    'คีย์แคปอาร์ติซานเรซินใสฝังเฟืองทอง 3D Gear-Crest (18×18×10 มม. Cherry MX Stem)',
    'สเปซบาร์ 6.25u ลายวงจร Cyber Circuit เรืองแสง RGB + จุดยึด 2×12 มม.',
    'ชุดคีย์แคป Double-Shot PBT โปรไฟล์ OEM / Cherry พร้อมโฟมซับเสียงเต็มระบบ',
  ],
  descriptionTh:
    'ชุดคีย์บอร์ดคัสตอมและคีย์แคปอาร์ติซานรุ่นสะสมพิเศษ AURA-01 ออกแบบโดย GEAR PRO STORE มาพร้อมเคสพกพาอะลูมิเนียมบานพับทองเหลืองแข็งแรงเปิดได้ 95 องศา คีย์แคปเรซินใสหล่อมือฝังแกนเฟือง Gear-Crest สีทองและสเปซบาร์ลายวงจร Cyber Circuit จำนวนจำกัด 100 ชุดทั่วโลก',
  warranty: 'รับประกันศูนย์ไทย 2 ปี + ใบรับรอง Serial Number',
  boxContents:
    'คีย์บอร์ด AURA-01, เคสอะลูมิเนียมบานพับทอง, คีย์แคปอาร์ติซาน 3 ชิ้น, สเปซบาร์ Cyber Circuit 6.25u, สายถัก USB-C, ใบรับรอง 001/100',
  image: AURA01_BLUEPRINT_IMAGE,
  isBestseller: true,
};

export interface TechnicalSpecItem {
  labelTh: string;
  value: string;
  detailTh: string;
}

export const AURA01_DIMENSIONS: TechnicalSpecItem[] = [
  {
    labelTh: 'ขนาดตัวเคส (กว้าง × ลึก)',
    value: '310 × 125 มม.',
    detailTh: 'เลย์เอาต์กะทัดรัด 60%–75% พร้อมคอลัมน์ปุ่มนำทางด้านขวา',
  },
  {
    labelTh: 'ความสูงฐาน / โปรไฟล์ปุ่ม',
    value: '35 มม. / 40 มม.',
    detailTh: 'รองรับโปรไฟล์มาตรฐาน OEM และ Cherry Profile (R1–R4)',
  },
  {
    labelTh: 'ความหนาฝาเคสด้านบน',
    value: '42 มม.',
    detailTh: 'พร้อมถาดโชว์คีย์แคปอาร์ติซานด้านในและแถบไฟด้านหน้า',
  },
  {
    labelTh: 'องศาการเปิดบานพับทอง',
    value: '95°',
    detailTh: 'บานพับคู่โลหะสีทองปัดเงาพร้อมหมุดยึด 8 จุด แข็งแรงเปิดโชว์ได้ทันที',
  },
  {
    labelTh: 'คีย์แคปอาร์ติซาน 1U',
    value: '18 × 18 × 10 มม.',
    detailTh: 'เรซินใสหล่อมือ แกนเฟืองทอง Gear-Crest และขาเสียบ Cherry MX (+)',
  },
  {
    labelTh: 'สเปซบาร์ Cyber Circuit',
    value: '6.25u · 10 × 9 มม.',
    detailTh: 'ลายวงจรเรืองแสง หมายเลข 001/100 พร้อมจุดยึด Stabilizer 2×12 มม.',
  },
];

export interface CraftsmanshipHighlight {
  index: string;
  titleTh: string;
  subtitleEn: string;
  descriptionTh: string;
  specSummary: string;
}

export const AURA01_HIGHLIGHTS: CraftsmanshipHighlight[] = [
  {
    index: '01',
    titleTh: 'เคสอะลูมิเนียมบานพับทอง 95°',
    subtitleEn: 'Armored Hinged Vault Chassis',
    descriptionTh:
      'ตัวเคสสีน้ำเงินเข้ม Midnight Navy เดินเส้นขอบทองปัดเงารอบทิศทาง มาพร้อมบานพับทองเหลืองคู่ด้านหลังที่กางออก 95 องศาเพื่อเปลี่ยนเป็นแท่นโชว์คีย์บอร์ดและคีย์แคปได้ทันที',
    specSummary: '310 × 125 มม. · บานพับคู่ทองเหลือง · แถบไฟหน้า RGB',
  },
  {
    index: '02',
    titleTh: 'คีย์แคปอาร์ติซานแกนเฟืองทอง 3D',
    subtitleEn: 'Handcrafted Resin & Gear-Crest Core',
    descriptionTh:
      'โครงสร้าง 3 ชั้นประกอบมือ ตั้งแต่ฐานรองแกน Cherry MX (+ mount) แกนเฟืองจักรกล Gear-Crest สีทองชุบอโนไดซ์ จนถึงโดมเรซินใสโปร่งแสงที่ขับมิติไฟ RGB ด้านล่างให้โดดเด่น',
    specSummary: '18 × 18 × 10 มม. · เรซินใสเคลือบเงา · รองรับสวิตช์ MX',
  },
  {
    index: '03',
    titleTh: 'สเปซบาร์ 6.25u ลายวงจร Cyber Circuit',
    subtitleEn: 'Numbered 001/100 Circuit Spacebar',
    descriptionTh:
      'ผลิตด้วยเทคโนโลยี Double-Shot PBT ผสานลายเส้นวงจรไล่เฉดฟ้า Cyan ถึงม่วง Magenta พร้อมสลักหมายเลขกำกับ 001/100 และโครงยึดใต้ปุ่มแบบ 2×12 มม. ให้สัมผัสกดนิ่งแน่น',
    specSummary: 'ขนาด 6.25u · PBT Double-Shot · ผลิตจำกัด 100 ชุด',
  },
];

// ============================================================
// CYBER-MAT EXTENDED GAMING DESK MAT (LIMITED 150 UNITS)
// ============================================================

export const CYBER_MAT_BLUEPRINT_IMAGE =
  '/assets/aistudio/Gemini_Generated_Image_bba68935080864e2_06516a28.jpeg';

export const CYBER_MAT_PRODUCT: Product = {
  id: 'cyber-mat-extended-rgb-limited-150',
  name: 'CYBER-MAT Extended Gaming Desk Mat RGB (Limited 150 Units)',
  brand: 'GEAR PRO STORE',
  category: CategoryId.MiceAndPads,
  categoryLabelTh: 'สินค้าลิมิเต็ด',
  categoryLabelEn: 'Limited Edition',
  price: 2490,
  connectivity: 'USB-C Detachable Braided Cable (Dual-Zone RGB)',
  specs: [
    'ผลิตจำกัดเพียง 150 ผืนทั่วโลก (Limited 150 Units Worldwide)',
    'ขนาดเต็มโต๊ะ 900 × 400 × 4 มม. มุมโค้งรัศมี R=15 มม.',
    'ผิวหน้าผ้า Micro-Weave Speed/Control กันน้ำ ลายวงจรทอง-ฟ้า + ตราปั๊ม Debossed',
    'ขอบไฟ Fiber-Optic RGB Dual-Zone เย็บเก็บขอบกันลุ่ย Overlock Stitching',
    'ฐานยางธรรมชาติกันลื่นหนา 4 มม. ปั๊มลาย GEAR PRO STORE เต็มแผ่น',
    'กล่องควบคุม USB-C มุมซ้ายบนพร้อมสายถักถอดได้',
  ],
  descriptionTh:
    'แผ่นรองเมาส์เกมมิ่งขนาดใหญ่พิเศษ CYBER-MAT จาก GEAR PRO STORE ผสานผิวผ้า Micro-Weave กันน้ำลายวงจร Cyber Circuit เดินขอบทองและตราปั๊ม Debossed ด้านมุมขวาล่าง ล้อมด้วยเส้นใยนำแสง Dual-Zone RGB พร้อมการเย็บกันลุ่ยแบบ Overlock Stitching และฐานยางธรรมชาติกันลื่นหนา 4 มม. ปั๊มโลโก้ทั้งผืน',
  warranty: 'รับประกันศูนย์ไทย 1 ปี (ระบบไฟ RGB และสาย USB-C)',
  boxContents:
    'แผ่นรองเมาส์ CYBER-MAT (900×400×4 มม.), สายถัก USB-C แบบถอดได้, คู่มือและบัตรรับประกัน Limited 150 Units',
  image: CYBER_MAT_BLUEPRINT_IMAGE,
  isBestseller: true,
};

export const CYBER_MAT_DIMENSIONS: TechnicalSpecItem[] = [
  {
    labelTh: 'ขนาดแผ่นรองเมาส์ (กว้าง × ลึก)',
    value: '900 × 400 มม.',
    detailTh: 'พื้นที่ Extended วางคีย์บอร์ดและเมาส์ได้ครบจบในผืนเดียว',
  },
  {
    labelTh: 'ความหนารวมโครงสร้าง',
    value: '4 มม.',
    detailTh: 'ฐานยางธรรมชาติความหนาแน่นสูง รองรับแรงกดและลดความเมื่อยล้าข้อมือ',
  },
  {
    labelTh: 'รัศมีความโค้งมุมทั้ง 4 ด้าน',
    value: 'R = 15 มม.',
    detailTh: 'ตัดโค้งมนรับกับเส้นใยนำแสง RGB และงานเย็บขอบ Overlock',
  },
  {
    labelTh: 'ชั้นผิวหน้า (Top Surface)',
    value: 'Micro-Weave กันน้ำ',
    detailTh: 'สมดุลระหว่าง Speed & Control พิมพ์ลายวงจรทอง-ฟ้า + ตราปั๊ม Debossed',
  },
  {
    labelTh: 'ระบบไฟขอบรอบตัว',
    value: 'Dual-Zone RGB Fiber',
    detailTh: 'เส้นใยนำแสงไล่เฉด 2 โซน เย็บล็อกด้วยด้ายกันลุ่ย Reinforced Overlock',
  },
  {
    labelTh: 'โมดูลจ่ายไฟและสายเคเบิล',
    value: 'USB-C (Top-Left)',
    detailTh: 'กล่องควบคุมมุมซ้ายบน ถอดเปลี่ยนสายถัก Braided Cable ได้สะดวก',
  },
];

export const CYBER_MAT_HIGHLIGHTS: CraftsmanshipHighlight[] = [
  {
    index: '01',
    titleTh: 'ผิวหน้า Micro-Weave กันน้ำลายวงจร',
    subtitleEn: 'Water-Resistant Speed / Control Fabric',
    descriptionTh:
      'ทอละเอียดระดับไมโครเวฟให้แรงเสียดทานสมดุลทั้งลากไวและหยุดแม่น พิมพ์ลายวงจรสีฟ้า Cyan ตัดขอบทองและชิป IC ด้านซ้าย-ขวา พร้อมตราปั๊ม Debossed ลาย GEAR PRO STORE มุมขวาล่าง',
    specSummary: '900 × 400 มม. · เคลือบกันน้ำ · เว้นกลางเรียบสำหรับเมาส์',
  },
  {
    index: '02',
    titleTh: 'เส้นใยไฟ Dual-Zone RGB + เย็บกันลุ่ย',
    subtitleEn: 'Fiber-Optic Light-Guide Stitched Edge',
    descriptionTh:
      'ท่อนำแสงออปติคอลแบบ Dual-Zone ไล่เฉดสีฟ้า Cyan สู่ม่วง Magenta และทองรอบทั้งผืน เย็บตรึงแน่นด้วยตะเข็บ Overlock Stitching เสริมความทนทานไม่หลุดลุ่ยแม้ใช้งานต่อเนื่อง',
    specSummary: 'Dual-Zone RGB · Overlock Stitching · รัศมีมุม R=15 มม.',
  },
  {
    index: '03',
    titleTh: 'ฐานยางกันลื่น 4 มม. + โมดูล USB-C',
    subtitleEn: 'High-Density Rubber Base & Detachable Port',
    descriptionTh:
      'ยางธรรมชาติหนา 4 มม. ปั๊มลวดลายกันลื่น GEAR PRO STORE แนวทแยงทั้งด้านล่าง ยึดเกาะโต๊ะแน่นไม่ขยับ พร้อมกล่องควบคุม USB-C มุมซ้ายบนและสายถักคุณภาพสูงถอดเก็บได้',
    specSummary: 'หนา 4 มม. · Anti-Slip Natural Rubber · USB-C สายถัก',
  },
];

// ============================================================
// GOLD-CORE CUSTOM COILED AVIATOR CABLE (LIMITED 80 UNITS)
// ============================================================

export const GOLD_CORE_BLUEPRINT_IMAGE =
  '/assets/aistudio/Gemini_Generated_Image_93a28d51a38c7944_dfab1ad8.jpeg';

export const GOLD_CORE_PRODUCT: Product = {
  id: 'gold-core-coiled-aviator-cable-limited-80',
  name: 'GOLD-CORE Custom Coiled Aviator Cable (Limited 80 Units)',
  brand: 'GEAR PRO STORE',
  category: CategoryId.KeyboardsAndCaps,
  categoryLabelTh: 'สินค้าลิมิเต็ด',
  categoryLabelEn: 'Limited Edition',
  price: 2890,
  connectivity: 'USB-C to USB-A · 4-Pin GX16 Gold Aviator',
  specs: [
    'ผลิตจำกัดเพียง 80 เส้นทั่วโลก (Limited 80 Units Worldwide · No. 01/80)',
    'หัวต่อ Quick-Disconnect GX16 4-Pin ชุบทอง #D6B45A พร้อมสลักเลเซอร์ GEAR PRO',
    'สายเกลียวยาว 150 มม. (วงใน 11 มม. / วงนอก 22 มม.) + สายตรงเข้าคีย์บอร์ด 150 มม.',
    'สายฝั่ง Host ยาว 1.5 ม. (5 ฟุต) แกนทองแดงปราศจากออกซิเจน 24AWG 4 แกน',
    'หุ้มสาย 2 ชั้น: พาราคอร์ดสี Midnight Navy เส้นสะท้อนแสงฟ้า-ม่วง + Techflex PET สีดำด้าน',
    'มาพร้อมกล่องเหล็กสะสม Collector Tin Box และใบรับรองความแท้ No. 01/80',
  ],
  descriptionTh:
    'สายคีย์บอร์ดเกลียวคัสตอมระดับสะสม GOLD-CORE ออกแบบโดย GEAR PRO STORE โดดเด่นด้วยหัวต่อโลหะ GX16 4-Pin ชุบทอง #D6B45A แกะสลักเลเซอร์โลโก้ คู่กับหัว USB-C และ USB-A เคลือบทอง สายถัก 2 ชั้นเผยประกายสีฟ้า Cyan และม่วง Magenta ใต้ตาข่าย Techflex สีดำด้าน บรรจุในกล่องเหล็กสะสมพร้อมใบรับรองความแท้จำกัดเพียง 80 เส้นทั่วโลก',
  warranty: 'รับประกันศูนย์ไทย 2 ปี + กล่องเหล็กสะสม & ใบรับรองแท้',
  boxContents:
    'สาย GOLD-CORE Coiled Aviator Cable (USB-C to USB-A), กล่องเหล็กสะสม Collector Tin Box บุโฟม, ใบรับรองความแท้ Certificate of Authenticity (No. 01/80)',
  image: GOLD_CORE_BLUEPRINT_IMAGE,
  isBestseller: true,
};

export const GOLD_CORE_DIMENSIONS: TechnicalSpecItem[] = [
  {
    labelTh: 'ความยาวช่วงเกลียว (Coil Length)',
    value: '150 มม.',
    detailTh: 'เส้นผ่านศูนย์กลางวงใน 11 มม. / วงนอก 22 มม. คืนรูปแน่นไม่ย้วย',
  },
  {
    labelTh: 'สายตรงฝั่งคีย์บอร์ด (Device Side)',
    value: '150 มม.',
    detailTh: 'เข้าหัว USB-C ชุบทองพร้อมปลอกหดลดแรงดึง Heatshrink Strain Relief',
  },
  {
    labelTh: 'ความยาวสายฝั่งคอม (Host Side)',
    value: '1.5 ม. (5 ฟุต)',
    detailTh: 'หัว USB-A ชุบทองสลักเลเซอร์โลโก้ GEAR PRO + คอเสริมแข็งแรง',
  },
  {
    labelTh: 'หัวต่อแยกด่วน Aviator Connector',
    value: 'GX16 · 4-Pin',
    detailTh: 'ชุบโลหะสีทอง #D6B45A เกลียวกันลื่น Knurled พร้อมสลักเลเซอร์',
  },
  {
    labelTh: 'แกนนำสัญญาณภายใน',
    value: '4-Core 24AWG',
    detailTh: 'ทองแดงปราศจากออกซิเจน (Data + Power) หุ้มฟอยล์ป้องกันสัญญาณรบกวน',
  },
  {
    labelTh: 'บรรจุภัณฑ์และจำนวนผลิต',
    value: '80 เส้นทั่วโลก',
    detailTh: 'กล่องเหล็กสะสม Collector Tin Box + ใบรับรองแท้ No. 01/80',
  },
];

export const GOLD_CORE_HIGHLIGHTS: CraftsmanshipHighlight[] = [
  {
    index: '01',
    titleTh: 'หัวต่อ GX16 4-Pin ชุบทอง #D6B45A',
    subtitleEn: 'Heavy-Duty Quick-Disconnect Aviator',
    descriptionTh:
      'กลึงผิวเกลียวกันลื่นแบบ Knurled รอบหัวต่อ พร้อมหน้าสัมผัส 4 พินชุบทองด้านในและสกรูยึดสายคู่ ถอดสลับหัวคีย์บอร์ดได้รวดเร็วพร้อมเลเซอร์สลักตรา GEAR PRO คมชัดรอบ 360°',
    specSummary: '4-Pin GX16 · โลหะทอง #D6B45A · สลักเลเซอร์แท้',
  },
  {
    index: '02',
    titleTh: 'สายถัก 2 ชั้นเผยประกาย Cyan & Magenta',
    subtitleEn: 'Double-Sleeved Techflex & 24AWG Core',
    descriptionTh:
      'โครงสร้าง 4 ชั้นเริ่มจากสายทองแดง 24AWG 4 แกน หุ้มฉนวนและฟอยล์ป้องกันสัญญาณ ชั้นกลางพาราคอร์ดสี Midnight Navy แทรกเส้นสะท้อนแสงฟ้า-ม่วง และปิดทับด้วยตาข่าย Techflex PET สีดำด้าน',
    specSummary: '24AWG Copper · ฟอยล์กันกวน · Techflex Double-Mesh',
  },
  {
    index: '03',
    titleTh: 'หัว USB-C / USB-A ทอง + กล่องเหล็กสะสม',
    subtitleEn: 'Gold-Plated Heads & Collector Tin Box',
    descriptionTh:
      'หัวต่อทั้งสองฝั่งหุ้มปลอกโลหะสีทองพร้อมเสริมคอสายกันหัก บรรจุในกล่องเหล็ก Collector Tin Box บุโฟมกันกระแทกเข้ารูป และการ์ดรับรองความแท้ระบุหมายเลข No. 01/80',
    specSummary: 'USB-C to USB-A · Tin Box · ผลิตจำกัด 80 เส้น',
  },
];


