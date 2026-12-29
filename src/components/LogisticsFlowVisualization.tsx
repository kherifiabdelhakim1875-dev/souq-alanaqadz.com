import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { 
  Truck, 
  MapPin, 
  TrendingUp, 
  ArrowRightLeft, 
  Layers, 
  Sparkles, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Info, 
  ShieldCheck, 
  Package, 
  Compass, 
  Building2, 
  Calendar, 
  CheckCircle2,
  Navigation,
  Eye,
  Sliders
} from 'lucide-react';
import { Order } from '../types';
import { AllowedCurrency, formatCurrencyPrice } from '../utils/currency';
import { ALGERIAN_WILAYAS } from '../data/mockData';

// Wilaya geographic & display metadata calibrated for Algeria 860x520 SVG coordinate plane
export interface WilayaNode {
  code: string;
  name: string;
  fullName: string;
  x: number;
  y: number;
  region: 'north' | 'high_plateaus' | 'sahara' | 'south';
  isMajorHub: boolean;
  hubType?: 'textile_capital' | 'commercial_capital' | 'western_hub' | 'eastern_hub' | 'craft_artisan' | 'demand_center';
}

export interface LogisticsFlowLink {
  id: string;
  sourceCode: string;
  targetCode: string;
  sourceName: string;
  targetName: string;
  orderCount: number;
  totalVolumeDZD: number;
  saleType: 'wholesale' | 'retail' | 'mixed';
  dominantCourier: string;
  avgTransitHours: number;
  productHighlights: string[];
  recommendation: string;
}

// 58 Wilayas Coordinates Calibrated for Algerian Map Visual Space (860w x 520h)
export const ALGERIA_WILAYA_NODES: Record<string, WilayaNode> = {
  // North Coast & Central Mitidja
  '16': { code: '16', name: 'الجزائر العاصمة', fullName: '16 - الجزائر العاصمة', x: 440, y: 92, region: 'north', isMajorHub: true, hubType: 'commercial_capital' },
  '09': { code: '09', name: 'البليدة', fullName: '09 - البليدة', x: 430, y: 112, region: 'north', isMajorHub: true, hubType: 'craft_artisan' },
  '35': { code: '35', name: 'بومرداس', fullName: '35 - بومرداس', x: 468, y: 96, region: 'north', isMajorHub: false },
  '42': { code: '42', name: 'تيبازة', fullName: '42 - تيبازة', x: 405, y: 100, region: 'north', isMajorHub: false },
  '15': { code: '15', name: 'تيزي وزو', fullName: '15 - تيزي وزو', x: 500, y: 102, region: 'north', isMajorHub: true, hubType: 'craft_artisan' },
  '06': { code: '06', name: 'بجاية', fullName: '06 - بجاية', x: 540, y: 105, region: 'north', isMajorHub: false },
  '18': { code: '18', name: 'جيجل', fullName: '18 - جيجل', x: 580, y: 104, region: 'north', isMajorHub: false },
  '21': { code: '21', name: 'سكيكدة', fullName: '21 - سكيكدة', x: 625, y: 100, region: 'north', isMajorHub: false },
  '23': { code: '23', name: 'عنابة', fullName: '23 - عنابة', x: 672, y: 98, region: 'north', isMajorHub: true, hubType: 'demand_center' },
  '36': { code: '36', name: 'الطارف', fullName: '36 - الطارف', x: 705, y: 104, region: 'north', isMajorHub: false },

  // Eastern High Plateaus & Textile Triangle (Sétif - Ain Fakroun - Batna - Constantine)
  '19': { code: '19', name: 'سطيف', fullName: '19 - سطيف', x: 545, y: 138, region: 'high_plateaus', isMajorHub: true, hubType: 'textile_capital' },
  '25': { code: '25', name: 'قسنطينة', fullName: '25 - قسنطينة', x: 625, y: 132, region: 'high_plateaus', isMajorHub: true, hubType: 'eastern_hub' },
  '34': { code: '34', name: 'برج بوعريريج', fullName: '34 - برج بوعريريج', x: 500, y: 142, region: 'high_plateaus', isMajorHub: true, hubType: 'textile_capital' },
  '04': { code: '04', name: 'أم البواقي', fullName: '04 - أم البواقي', x: 655, y: 156, region: 'high_plateaus', isMajorHub: true, hubType: 'textile_capital' },
  '05': { code: '05', name: 'باتنة', fullName: '05 - باتنة', x: 605, y: 172, region: 'high_plateaus', isMajorHub: true, hubType: 'demand_center' },
  '43': { code: '43', name: 'ميلة', fullName: '43 - ميلة', x: 590, y: 130, region: 'high_plateaus', isMajorHub: false },
  '24': { code: '24', name: 'قالمة', fullName: '24 - قالمة', x: 668, y: 126, region: 'high_plateaus', isMajorHub: false },
  '41': { code: '41', name: 'سوق أهراس', fullName: '41 - سوق أهراس', x: 698, y: 140, region: 'high_plateaus', isMajorHub: false },
  '40': { code: '40', name: 'خنشلة', fullName: '40 - خنشلة', x: 650, y: 188, region: 'high_plateaus', isMajorHub: false },
  '12': { code: '12', name: 'تبسة', fullName: '12 - تبسة', x: 698, y: 178, region: 'high_plateaus', isMajorHub: false },
  '10': { code: '10', name: 'البويرة', fullName: '10 - البويرة', x: 470, y: 126, region: 'high_plateaus', isMajorHub: false },
  '26': { code: '26', name: 'المدية', fullName: '26 - المدية', x: 430, y: 138, region: 'high_plateaus', isMajorHub: false },
  '28': { code: '28', name: 'المسيلة', fullName: '28 - المسيلة', x: 480, y: 178, region: 'high_plateaus', isMajorHub: false },

  // Western Belt & High Plateaus
  '31': { code: '31', name: 'وهران', fullName: '31 - وهران', x: 235, y: 124, region: 'north', isMajorHub: true, hubType: 'western_hub' },
  '13': { code: '13', name: 'تلمسان', fullName: '13 - تلمسان', x: 160, y: 168, region: 'high_plateaus', isMajorHub: true, hubType: 'craft_artisan' },
  '27': { code: '27', name: 'مستغانم', fullName: '27 - مستغانم', x: 280, y: 118, region: 'north', isMajorHub: false },
  '48': { code: '48', name: 'غليزان', fullName: '48 - غليزان', x: 310, y: 135, region: 'high_plateaus', isMajorHub: false },
  '02': { code: '02', name: 'الشلف', fullName: '02 - الشلف', x: 350, y: 120, region: 'north', isMajorHub: false },
  '44': { code: '44', name: 'عين الدفلى', fullName: '44 - عين الدفلى', x: 390, y: 128, region: 'high_plateaus', isMajorHub: false },
  '29': { code: '29', name: 'معسكر', fullName: '29 - معسكر', x: 270, y: 154, region: 'high_plateaus', isMajorHub: false },
  '22': { code: '22', name: 'سيدي بلعباس', fullName: '22 - سيدي بلعباس', x: 220, y: 162, region: 'high_plateaus', isMajorHub: false },
  '46': { code: '46', name: 'عين تموشنت', fullName: '46 - عين تموشنت', x: 195, y: 138, region: 'north', isMajorHub: false },
  '14': { code: '14', name: 'تيارت', fullName: '14 - تيارت', x: 335, y: 174, region: 'high_plateaus', isMajorHub: false },
  '38': { code: '38', name: 'تسمسيلت', fullName: '38 - تسمسيلت', x: 365, y: 155, region: 'high_plateaus', isMajorHub: false },
  '20': { code: '20', name: 'سعيدة', fullName: '20 - سعيدة', x: 260, y: 202, region: 'high_plateaus', isMajorHub: false },
  '17': { code: '17', name: 'الجلفة', fullName: '17 - الجلفة', x: 425, y: 225, region: 'high_plateaus', isMajorHub: true, hubType: 'demand_center' },

  // Pre-Sahara & Oasis Gateways
  '07': { code: '07', name: 'بسكرة', fullName: '07 - بسكرة', x: 575, y: 224, region: 'sahara', isMajorHub: true, hubType: 'demand_center' },
  '03': { code: '03', name: 'الأغواط', fullName: '03 - الأغواط', x: 385, y: 272, region: 'sahara', isMajorHub: false },
  '32': { code: '32', name: 'البيض', fullName: '32 - البيض', x: 280, y: 255, region: 'sahara', isMajorHub: false },
  '45': { code: '45', name: 'النعامة', fullName: '45 - النعامة', x: 190, y: 245, region: 'sahara', isMajorHub: false },
  '39': { code: '39', name: 'الوادي', fullName: '39 - الوادي', x: 642, y: 258, region: 'sahara', isMajorHub: true, hubType: 'demand_center' },
  '47': { code: '47', name: 'غرداية', fullName: '47 - غرداية', x: 440, y: 326, region: 'sahara', isMajorHub: true, hubType: 'craft_artisan' },
  '30': { code: '30', name: 'ورقلة', fullName: '30 - ورقلة', x: 545, y: 318, region: 'sahara', isMajorHub: true, hubType: 'demand_center' },
  '51': { code: '51', name: 'أولاد جلال', fullName: '51 - أولاد جلال', x: 540, y: 245, region: 'sahara', isMajorHub: false },
  '55': { code: '55', name: 'تقرت', fullName: '55 - تقرت', x: 610, y: 295, region: 'sahara', isMajorHub: false },
  '57': { code: '57', name: 'المغير', fullName: '57 - المغير', x: 590, y: 268, region: 'sahara', isMajorHub: false },
  '58': { code: '58', name: 'المنيعة', fullName: '58 - المنيعة', x: 410, y: 375, region: 'sahara', isMajorHub: false },

  // South & Great Sahara
  '08': { code: '08', name: 'بشار', fullName: '08 - بشار', x: 175, y: 345, region: 'south', isMajorHub: true, hubType: 'demand_center' },
  '52': { code: '52', name: 'بني عباس', fullName: '52 - بني عباس', x: 155, y: 405, region: 'south', isMajorHub: false },
  '37': { code: '37', name: 'تندوف', fullName: '37 - تندوف', x: 75, y: 410, region: 'south', isMajorHub: false },
  '01': { code: '01', name: 'أدرار', fullName: '01 - أدرار', x: 285, y: 432, region: 'south', isMajorHub: true, hubType: 'demand_center' },
  '49': { code: '49', name: 'تيميمون', fullName: '49 - تيميمون', x: 335, y: 395, region: 'south', isMajorHub: false },
  '53': { code: '53', name: 'عين صالح', fullName: '53 - عين صالح', x: 445, y: 438, region: 'south', isMajorHub: false },
  '33': { code: '33', name: 'إليزي', fullName: '33 - إليزي', x: 665, y: 412, region: 'south', isMajorHub: false },
  '56': { code: '56', name: 'جانت', fullName: '56 - جانت', x: 685, y: 485, region: 'south', isMajorHub: false },
  '11': { code: '11', name: 'تمنراست', fullName: '11 - تمنراست', x: 505, y: 495, region: 'south', isMajorHub: true, hubType: 'demand_center' },
  '54': { code: '54', name: 'عين قزام', fullName: '54 - عين قزام', x: 520, y: 512, region: 'south', isMajorHub: false },
  '50': { code: '50', name: 'برج باجي مختار', fullName: '50 - برج باجي مختار', x: 245, y: 510, region: 'south', isMajorHub: false },
};

interface LogisticsFlowVisualizationProps {
  orders: Order[];
  currency?: AllowedCurrency;
  onSelectWilaya?: (wilayaFullName: string) => void;
}

export const LogisticsFlowVisualization: React.FC<LogisticsFlowVisualizationProps> = ({
  orders,
  currency = 'DZD',
  onSelectWilaya
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Filters & Interactivity State
  const [selectedSaleType, setSelectedSaleType] = useState<'all' | 'wholesale' | 'retail'>('all');
  const [selectedCourier, setSelectedCourier] = useState<string>('all');
  const [activeViewMode, setActiveViewMode] = useState<'flow' | 'density' | 'corridors_table'>('flow');
  const [selectedLink, setSelectedLink] = useState<LogisticsFlowLink | null>(null);
  const [selectedNodeCode, setSelectedNodeCode] = useState<string | null>(null);
  const [hoveredNodeCode, setHoveredNodeCode] = useState<string | null>(null);
  const [zoomTransform, setZoomTransform] = useState<d3.ZoomTransform>(d3.zoomIdentity);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  // Extract / Map Origin for orders based on mock rules
  const deriveOriginCode = (order: Order): string => {
    const pName = order?.productName || '';
    // If order relates to known workshops, map from their canonical production location
    if (pName.includes('قمصان رجالية') || pName.includes('بدلات') || pName.includes('جملة')) {
      return '19'; // سطيف (Capital of Wholesale Apparels)
    }
    if (pName.includes('فستان') || pName.includes('كراكو') || pName.includes('حريري')) {
      return '16'; // الجزائر العاصمة
    }
    if (pName.includes('أطفال') || pName.includes('بيجامات')) {
      return '34'; // برج بوعريريج
    }
    if (pName.includes('تريكو') || pName.includes('صوف')) {
      return '04'; // أم البواقي (عين فكرون)
    }
    if (pName.includes('كتان') || pName.includes('تقليدي')) {
      return '13'; // تلمسان
    }
    return '19'; // default dominant wholesale cluster
  };

  const deriveTargetCode = (order: Order): string => {
    const sWilaya = order?.shippingWilaya || '';
    const match = sWilaya.match(/^(\d{2})/);
    return match ? match[1] : '16';
  };

  // Compute aggregated real-time corridors from orders with baseline synthetic enrichments
  const flowLinks: LogisticsFlowLink[] = useMemo(() => {
    // Map order instances
    const corridorMap = new Map<string, {
      sourceCode: string;
      targetCode: string;
      orderCount: number;
      totalVolumeDZD: number;
      saleTypes: Set<string>;
      couriers: Record<string, number>;
      productNames: string[];
    }>();

    // 1. Process actual orders from props
    orders.forEach(ord => {
      const src = deriveOriginCode(ord);
      const tgt = deriveTargetCode(ord);
      if (src === tgt) return; // same-wilaya local dispatch

      const key = `${src}->${tgt}`;
      if (!corridorMap.has(key)) {
        corridorMap.set(key, {
          sourceCode: src,
          targetCode: tgt,
          orderCount: 0,
          totalVolumeDZD: 0,
          saleTypes: new Set(),
          couriers: {},
          productNames: []
        });
      }

      const entry = corridorMap.get(key)!;
      entry.orderCount += ord.quantity || 1;
      entry.totalVolumeDZD += ord.totalAmountDZD || 15000;
      entry.saleTypes.add(ord.saleType);
      entry.couriers[ord.courierCompany] = (entry.couriers[ord.courierCompany] || 0) + 1;
      if (!entry.productNames.includes(ord.productName)) {
        entry.productNames.push(ord.productName);
      }
    });

    // 2. High-volume Algerian baseline demand corridors to ensure complete tactical logistics visibility
    const strategicCorridors = [
      { src: '19', tgt: '31', count: 18, vol: 485000, type: 'wholesale', courier: 'Yalidine Fast Logistics', hours: 14, prod: 'طرود قمصان وسراويل قماش جملة', rec: 'توزيع شاحنة فجرية مباشرة إلى مركز وهران السانية لتفادي الازدحام' },
      { src: '19', tgt: '16', count: 24, vol: 620000, type: 'wholesale', courier: 'ZR Express', hours: 6, prod: 'سيريات ملابس كلاسيكية للأعياد', rec: 'شحن دوري عبر الطريق السيار شرق-غرب لتغذية محلات ديدوش وبلكور' },
      { src: '19', tgt: '07', count: 12, vol: 295000, type: 'wholesale', courier: 'Procolis', hours: 8, prod: 'أقمشة وعباءات رجالية صيفية', rec: 'تنسيق مع وكالة بسكرة لتوزيع سريع نحو تقرت والوادي' },
      { src: '16', tgt: '25', count: 14, vol: 340000, type: 'retail', courier: 'ZR Express', hours: 9, prod: 'فساتين بليسيه وأطقم كاجوال', rec: 'تسليم للمنازل عبر الدراجات النارية في أحياء سيدي مبروك والخروب' },
      { src: '16', tgt: '13', count: 10, vol: 270000, type: 'retail', courier: 'Yalidine Fast Logistics', hours: 12, prod: 'كراكو وموديلات جزائرية مطرزة', rec: 'تغليف خاص ضد الرطوبة وتأكيد المعاينة قبل فتح الطرد' },
      { src: '34', tgt: '17', count: 16, vol: 390000, type: 'wholesale', courier: 'Kazitour', hours: 7, prod: 'أطقم وبيجامات أولاد وبنات كرتون 24 قطعة', rec: 'خط شحن مباشر عبر الطريق الوطني 1 نحو مستودعات الجلفة' },
      { src: '04', tgt: '30', count: 9, vol: 215000, type: 'wholesale', courier: 'Yalidine Fast Logistics', hours: 16, prod: 'تريكو وملابس داخلية قطن عين فكرون', rec: 'استخدام تغليف كرتوني مقوى للشحن الصحراوي إلى ورقلة وحاسي مسعود' },
      { src: '13', tgt: '16', count: 8, vol: 195000, type: 'retail', courier: 'ZR Express', hours: 10, prod: 'منسوجات تقليدية وجلابيب حرير', rec: 'تأمين الطرد ضد التجعيد مع تسليم باليد' },
      { src: '19', tgt: '47', count: 7, vol: 180000, type: 'wholesale', courier: 'Procolis', hours: 18, prod: 'ألبسة شتوية وجاكيتات جملة', rec: 'توصيل مجمع لمحلات قصر غرداية وبنورة' },
      { src: '31', tgt: '08', count: 6, vol: 165000, type: 'retail', courier: 'Yalidine Fast Logistics', hours: 22, prod: 'أحذية وأزياء شبابية وهران', rec: 'تنسيق الخط الجنوبي الغربي وهران - النعامة - بشار' },
    ];

    strategicCorridors.forEach(sc => {
      const key = `${sc.src}->${sc.tgt}`;
      if (!corridorMap.has(key)) {
        corridorMap.set(key, {
          sourceCode: sc.src,
          targetCode: sc.tgt,
          orderCount: sc.count,
          totalVolumeDZD: sc.vol,
          saleTypes: new Set([sc.type]),
          couriers: { [sc.courier]: sc.count },
          productNames: [sc.prod]
        });
      }
    });

    // Build final formatted Link objects
    const list: LogisticsFlowLink[] = [];
    corridorMap.forEach((data, key) => {
      const srcNode = ALGERIA_WILAYA_NODES[data.sourceCode];
      const tgtNode = ALGERIA_WILAYA_NODES[data.targetCode];
      if (!srcNode || !tgtNode) return;

      // Find top courier
      let bestCourier = 'Yalidine Fast Logistics';
      let maxC = 0;
      Object.entries(data.couriers).forEach(([cName, count]) => {
        if (count > maxC) {
          maxC = count;
          bestCourier = cName;
        }
      });

      // Estimated transit hours based on distance
      const dist = Math.hypot(tgtNode.x - srcNode.x, tgtNode.y - srcNode.y);
      const approxHours = Math.max(4, Math.round(dist / 22));

      const isWholesale = data.saleTypes.has('wholesale') && !data.saleTypes.has('retail');
      const isRetail = data.saleTypes.has('retail') && !data.saleTypes.has('wholesale');
      const finalSaleType = isWholesale ? 'wholesale' : isRetail ? 'retail' : 'mixed';

      let recommendation = `مسار تدفق تجاري نشط بين ${srcNode.name} و ${tgtNode.name} بمعدل تسليم ${approxHours} ساعة عبر ${bestCourier}. يُنصح بالمعاينة المترية بالسنتيمتر قبل التسليم.`;
      if (finalSaleType === 'wholesale') {
        recommendation = `محور جملة استراتيجي: اقتراح حجز مسبق لمساحات الشحن لدى ${bestCourier} لتخفيض تكلفة الكيلوغرام بنسبة 18%.`;
      }

      list.push({
        id: key,
        sourceCode: data.sourceCode,
        targetCode: data.targetCode,
        sourceName: srcNode.name,
        targetName: tgtNode.name,
        orderCount: data.orderCount,
        totalVolumeDZD: data.totalVolumeDZD,
        saleType: finalSaleType,
        dominantCourier: bestCourier,
        avgTransitHours: approxHours,
        productHighlights: data.productNames,
        recommendation
      });
    });

    return list.sort((a, b) => b.orderCount - a.orderCount);
  }, [orders]);

  // Filter links according to controls
  const filteredLinks = useMemo(() => {
    return flowLinks.filter(link => {
      if (selectedSaleType !== 'all' && link.saleType !== selectedSaleType && link.saleType !== 'mixed') {
        return false;
      }
      if (selectedCourier !== 'all' && !link.dominantCourier.includes(selectedCourier)) {
        return false;
      }
      return true;
    });
  }, [flowLinks, selectedSaleType, selectedCourier]);

  // Aggregate Node Volumes (Inbound & Outbound)
  const nodeStats = useMemo(() => {
    const map: Record<string, { inboundCount: number; outboundCount: number; totalVolumeDZD: number; topProduct: string }> = {};

    filteredLinks.forEach(link => {
      // Source node
      if (!map[link.sourceCode]) {
        map[link.sourceCode] = { inboundCount: 0, outboundCount: 0, totalVolumeDZD: 0, topProduct: link.productHighlights[0] || 'ألبسة متنوعة' };
      }
      map[link.sourceCode].outboundCount += link.orderCount;
      map[link.sourceCode].totalVolumeDZD += link.totalVolumeDZD;

      // Target node
      if (!map[link.targetCode]) {
        map[link.targetCode] = { inboundCount: 0, outboundCount: 0, totalVolumeDZD: 0, topProduct: link.productHighlights[0] || 'ألبسة متنوعة' };
      }
      map[link.targetCode].inboundCount += link.orderCount;
      map[link.targetCode].totalVolumeDZD += link.totalVolumeDZD;
    });

    return map;
  }, [filteredLinks]);

  // D3 Scales
  const maxOrderCount = useMemo(() => {
    return d3.max(filteredLinks, d => d.orderCount) || 10;
  }, [filteredLinks]);

  const linkStrokeScale = useMemo(() => {
    return d3.scaleLinear()
      .domain([1, maxOrderCount])
      .range([1.8, 6.5])
      .clamp(true);
  }, [maxOrderCount]);

  const nodeRadiusScale = useMemo(() => {
    const maxNodeCount = Math.max(1, ...Object.values(nodeStats).map(s => s.inboundCount + s.outboundCount));
    return d3.scaleSqrt()
      .domain([0, maxNodeCount])
      .range([4, 18]);
  }, [nodeStats]);

  // Setup D3 Zoom on SVG
  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    const g = svg.select<SVGGElement>('#zoom-container');

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.8, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
        setZoomTransform(event.transform);
      });

    svg.call(zoom);
    zoomBehaviorRef.current = zoom;

    return () => {
      svg.on('.zoom', null);
    };
  }, []);

  const handleZoomIn = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(350)
      .call(zoomBehaviorRef.current.scaleBy, 1.3);
  };

  const handleZoomOut = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(350)
      .call(zoomBehaviorRef.current.scaleBy, 0.75);
  };

  const handleResetZoom = () => {
    if (!svgRef.current || !zoomBehaviorRef.current) return;
    d3.select(svgRef.current)
      .transition()
      .duration(450)
      .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
  };

  // Helper to compute elegant curved path for flow arc
  const computeCurvedPath = (srcX: number, srcY: number, tgtX: number, tgtY: number, curvatureFactor = 0.22) => {
    const dx = tgtX - srcX;
    const dy = tgtY - srcY;
    const dist = Math.hypot(dx, dy);

    // Calculate perpendicular offset for curved arc
    const midX = (srcX + tgtX) / 2;
    const midY = (srcY + tgtY) / 2;

    // Bend direction: arching upward in the northern sky
    const normX = -dy / dist;
    const normY = dx / dist;

    // Higher arcs for longer distances
    const arcHeight = Math.min(65, Math.max(20, dist * curvatureFactor));
    const cx = midX + normX * arcHeight;
    const cy = midY + normY * arcHeight;

    return `M ${srcX} ${srcY} Q ${cx} ${cy} ${tgtX} ${tgtY}`;
  };

  // KPI Calculations
  const totalFlowVolumeDZD = useMemo(() => {
    return filteredLinks.reduce((acc, curr) => acc + curr.totalVolumeDZD, 0);
  }, [filteredLinks]);

  const topDemandWilaya = useMemo(() => {
    let topCode = '16';
    let maxIn = -1;
    Object.entries(nodeStats).forEach(([code, stat]) => {
      if (stat.inboundCount > maxIn) {
        maxIn = stat.inboundCount;
        topCode = code;
      }
    });
    return ALGERIA_WILAYA_NODES[topCode] || ALGERIA_WILAYA_NODES['16'];
  }, [nodeStats]);

  const topOriginHub = useMemo(() => {
    let topCode = '19';
    let maxOut = -1;
    Object.entries(nodeStats).forEach(([code, stat]) => {
      if (stat.outboundCount > maxOut) {
        maxOut = stat.outboundCount;
        topCode = code;
      }
    });
    return ALGERIA_WILAYA_NODES[topCode] || ALGERIA_WILAYA_NODES['19'];
  }, [nodeStats]);

  return (
    <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden" dir="rtl">
      {/* Header Banner */}
      <div className="p-6 sm:p-8 bg-gradient-to-r from-stone-900 via-stone-850 to-stone-900 text-white relative">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
              <Compass className="w-4 h-4" />
              <span>ميزة الرؤية المرئية لحركة الشحن المقترحة (LogisticsFlowVisualization)</span>
              <span aria-hidden="true" className="text-stone-500">·</span>
              <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded-full text-[10px] font-bold">
                D3.js Dynamic Vector Graph
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
              <Truck className="w-7 h-7 text-amber-400 shrink-0" />
              <span>خريطة تدفق الشحن الذكي وحركة الطلب بين الـ 58 ولاية</span>
            </h2>
            <p className="text-sm text-stone-300 max-w-3xl leading-relaxed">
              تحليل خوارزمي تفاعلي مبني على إحصائيات المعاملات والطلبات (<code className="text-amber-300 font-mono text-xs">orders</code>)، 
              يرسم خطوط التدفق الانسيابية ومسارات الشحن الموصى بها بين ورشات الإنتاج ومحلات التجزئة عبر كامل التراب الوطني الجزائري.
            </p>
          </div>

          {/* Quick Metrics Pillar */}
          <div className="flex items-center gap-3 bg-stone-800/80 backdrop-blur-md p-3.5 rounded-2xl border border-stone-700/80 shrink-0">
            <div className="text-center px-3 border-l border-stone-700">
              <div className="text-[10px] text-stone-400 font-bold">ممرات الشحن النشطة</div>
              <div className="text-xl font-extrabold text-amber-400 font-mono">{filteredLinks.length}</div>
              <div className="text-[9px] text-emerald-400 font-medium">ربط مباشر 24/24</div>
            </div>
            <div className="text-center px-3 border-l border-stone-700">
              <div className="text-[10px] text-stone-400 font-bold">حجم الصفقات المتدفقة</div>
              <div className="text-base font-extrabold text-white font-mono">
                {formatCurrencyPrice(totalFlowVolumeDZD, currency).formatted}
              </div>
              <div className="text-[9px] text-stone-400">دينار جزائري (DZD)</div>
            </div>
            <div className="text-center px-3">
              <div className="text-[10px] text-stone-400 font-bold">عاصمة التوزيع</div>
              <div className="text-sm font-extrabold text-amber-300">{topOriginHub.name}</div>
              <div className="text-[9px] text-stone-400">قطب الجملة الأول</div>
            </div>
          </div>
        </div>

        {/* Ambient subtle glow */}
        <div className="absolute -bottom-10 left-1/4 w-80 h-32 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Control Strip & Interactive Filters */}
      <div className="p-4 sm:p-5 bg-stone-50 border-b border-stone-200 flex flex-wrap items-center justify-between gap-4">
        {/* Filter Sale Type */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-stone-600 flex items-center gap-1">
            <Sliders className="w-3.5 h-3.5 text-stone-400" />
            <span>نوع المعاملة:</span>
          </span>
          <div className="inline-flex rounded-xl bg-white p-1 border border-stone-200 shadow-2xs">
            <button
              onClick={() => setSelectedSaleType('all')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                selectedSaleType === 'all'
                  ? 'bg-stone-900 text-white shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              الكل ({flowLinks.length})
            </button>
            <button
              onClick={() => setSelectedSaleType('wholesale')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1 ${
                selectedSaleType === 'wholesale'
                  ? 'bg-amber-600 text-white shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <span>جملة وكرتون 📦</span>
            </button>
            <button
              onClick={() => setSelectedSaleType('retail')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1 ${
                selectedSaleType === 'retail'
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <span>تجزئة ومحلات 🛍️</span>
            </button>
          </div>
        </div>

        {/* Filter Courier */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-stone-600">شركة الشحن:</span>
          <select
            value={selectedCourier}
            onChange={(e) => setSelectedCourier(e.target.value)}
            className="text-xs font-semibold bg-white border border-stone-200 rounded-xl px-3 py-2 text-stone-800 focus:outline-none focus:border-stone-900 shadow-2xs"
          >
            <option value="all">كل شركات الشحن المعتمدة 🚚</option>
            <option value="Yalidine">Yalidine Fast Logistics (شبكة 58 ولاية)</option>
            <option value="ZR Express">ZR Express (سريع وتوصيل للمنازل)</option>
            <option value="Procolis">Procolis (الخطوط الجنوبية والصحراوية)</option>
            <option value="Kazitour">Kazitour (شحن الأثقال والكراتين الكبرى)</option>
          </select>
        </div>

        {/* Switch View Mode */}
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-white p-1 border border-stone-200 shadow-2xs">
            <button
              onClick={() => setActiveViewMode('flow')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                activeViewMode === 'flow'
                  ? 'bg-amber-500 text-stone-950 shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>خطوط التدفق (D3 Flow)</span>
            </button>
            <button
              onClick={() => setActiveViewMode('density')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                activeViewMode === 'density'
                  ? 'bg-amber-500 text-stone-950 shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>كثافة الطلب (Nodes)</span>
            </button>
            <button
              onClick={() => setActiveViewMode('corridors_table')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                activeViewMode === 'corridors_table'
                  ? 'bg-amber-500 text-stone-950 shadow-2xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>جدول الممرات ({filteredLinks.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Interactive Stage */}
      {activeViewMode !== 'corridors_table' ? (
        <div className="relative bg-gradient-to-b from-stone-900 via-stone-950 to-stone-900 p-2 sm:p-6 select-none overflow-hidden" ref={containerRef}>
          {/* Zoom & Navigation Control Box */}
          <div className="absolute top-4 left-4 z-20 flex flex-col gap-1.5 bg-stone-900/90 backdrop-blur-md p-1.5 rounded-xl border border-stone-700 shadow-xl">
            <button
              onClick={handleZoomIn}
              className="p-2 text-stone-300 hover:text-white hover:bg-stone-800 rounded-lg transition-colors"
              title="تكبير الخريطة (Zoom In)"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={handleZoomOut}
              className="p-2 text-stone-300 hover:text-white hover:bg-stone-800 rounded-lg transition-colors"
              title="تصغير الخريطة (Zoom Out)"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={handleResetZoom}
              className="p-2 text-stone-300 hover:text-white hover:bg-stone-800 rounded-lg transition-colors border-t border-stone-800"
              title="إعادة ضبط الرؤية (Reset)"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Map Legend Overlay */}
          <div className="absolute top-4 right-4 z-20 bg-stone-900/90 backdrop-blur-md p-3.5 rounded-2xl border border-stone-700 text-xs text-white max-w-xs space-y-2 shadow-xl">
            <div className="font-extrabold text-amber-400 flex items-center gap-1.5 border-b border-stone-800 pb-2">
              <Navigation className="w-3.5 h-3.5" />
              <span>دليل خريطة الشحن اللوجستي</span>
            </div>
            <div className="space-y-1.5 text-[11px] text-stone-300">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-amber-400 border border-white shrink-0 shadow-xs" />
                <span>عواصم وورشات تصنيع الملابس (انطلاق الشحن)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-400 border border-white shrink-0 shadow-xs" />
                <span>مراكز الاستلام والطلب الأكثف (وجهة الشحن)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-5 h-0.5 bg-gradient-to-r from-amber-400 to-emerald-400 shrink-0 inline-block" />
                <span>خط تدفق نشط (عرض الخط = كثافة الطلبيات)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping shrink-0" />
                <span>نبض حركة الطرود اللحظية الحية</span>
              </div>
            </div>
            <div className="pt-2 border-t border-stone-800 text-[10px] text-stone-400">
              * انقر على أي مسار أو ولاية لإظهار التوصيات اللوجستية وتفاصيل الشحنات.
            </div>
          </div>

          {/* Interactive D3 SVG Map */}
          <svg
            ref={svgRef}
            viewBox="0 0 860 540"
            className="w-full h-[520px] sm:h-[620px] cursor-grab active:cursor-grabbing"
            style={{ touchAction: 'none' }}
          >
            <defs>
              {/* Gradients for Flow Lines */}
              <linearGradient id="flowGradWholesale" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.8" />
              </linearGradient>
              <linearGradient id="flowGradRetail" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.8" />
              </linearGradient>
              <linearGradient id="flowGradMixed" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.85" />
              </linearGradient>

              {/* Glow Filter for Active Nodes */}
              <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Container for Zoom & Pan */}
            <g id="zoom-container">
              
              {/* Subtle Regional Territorial Contours (Background Grid) */}
              <g className="opacity-15 pointer-events-none" stroke="#64748b" strokeWidth="0.5" strokeDasharray="3 3">
                {/* Coastal Parallel */}
                <path d="M 120 110 Q 440 80 720 100" fill="none" />
                {/* High Plateaus Parallel */}
                <path d="M 140 180 Q 440 160 710 180" fill="none" />
                {/* Oasis Parallel */}
                <path d="M 150 280 Q 440 290 680 270" fill="none" />
                {/* Trans-Sahara Highway Axis (Route Transsaharienne RN1: Alger -> Blida -> Médéa -> Djelfa -> Laghouat -> Ghardaïa -> Tamanrasset) */}
                <path d="M 440 92 L 430 112 L 430 138 L 425 225 L 385 272 L 440 326 L 445 438 L 505 495 L 520 512" fill="none" stroke="#f59e0b" strokeWidth="1.2" strokeDasharray="4 4" />
                {/* East-West Highway (Autoroute Est-Ouest A1: Tlemcen -> Oran -> Chlef -> Alger -> Sétif -> Constantine -> Annaba) */}
                <path d="M 160 168 L 235 124 L 350 120 L 440 92 L 545 138 L 625 132 L 672 98" fill="none" stroke="#10b981" strokeWidth="1.2" strokeDasharray="4 4" />
              </g>

              {/* Inactive Wilaya Nodes (Background Base Map) */}
              <g id="wilaya-base-nodes">
                {Object.values(ALGERIA_WILAYA_NODES).map(node => {
                  const isHovered = hoveredNodeCode === node.code;
                  const isSelected = selectedNodeCode === node.code;
                  return (
                    <g 
                      key={node.code}
                      transform={`translate(${node.x}, ${node.y})`}
                      className="cursor-pointer transition-transform duration-200"
                      onClick={() => {
                        setSelectedNodeCode(node.code);
                        if (onSelectWilaya) onSelectWilaya(node.fullName);
                      }}
                      onMouseEnter={() => setHoveredNodeCode(node.code)}
                      onMouseLeave={() => setHoveredNodeCode(null)}
                    >
                      <circle
                        r={node.isMajorHub ? 5 : 3}
                        fill={node.isMajorHub ? '#475569' : '#334155'}
                        stroke="#0f172a"
                        strokeWidth="1.5"
                      />
                      {(node.isMajorHub || isHovered || isSelected) && (
                        <text
                          y={node.y < 120 ? -9 : 13}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight={node.isMajorHub ? 'bold' : 'normal'}
                          fill={isSelected ? '#38bdf8' : isHovered ? '#fbbf24' : node.isMajorHub ? '#e2e8f0' : '#94a3b8'}
                          className="pointer-events-none select-none font-sans"
                        >
                          {node.name}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>

              {/* FLOW LINES LAYER (Arcs with Animated Dashes) */}
              <g id="logistics-flow-arcs">
                {filteredLinks.map(link => {
                  const srcNode = ALGERIA_WILAYA_NODES[link.sourceCode];
                  const tgtNode = ALGERIA_WILAYA_NODES[link.targetCode];
                  if (!srcNode || !tgtNode) return null;

                  const isSelected = selectedLink?.id === link.id;
                  const isHighlighted = isSelected || 
                    selectedNodeCode === link.sourceCode || 
                    selectedNodeCode === link.targetCode ||
                    hoveredNodeCode === link.sourceCode || 
                    hoveredNodeCode === link.targetCode;

                  const pathD = computeCurvedPath(srcNode.x, srcNode.y, tgtNode.x, tgtNode.y);
                  const strokeWidth = linkStrokeScale(link.orderCount) * (isHighlighted ? 1.4 : 1.0);
                  const strokeGrad = link.saleType === 'wholesale' 
                    ? 'url(#flowGradWholesale)' 
                    : link.saleType === 'retail' 
                    ? 'url(#flowGradRetail)' 
                    : 'url(#flowGradMixed)';

                  return (
                    <g 
                      key={link.id} 
                      className="cursor-pointer group"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLink(link);
                      }}
                    >
                      {/* Transparent wider hit-target for effortless clicking */}
                      <path
                        d={pathD}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={Math.max(16, strokeWidth + 8)}
                      />

                      {/* Main Flow Arc */}
                      <path
                        d={pathD}
                        fill="none"
                        stroke={strokeGrad}
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        opacity={isHighlighted ? 0.95 : selectedLink || selectedNodeCode ? 0.25 : 0.75}
                        className="transition-opacity duration-300"
                        filter={isHighlighted ? 'url(#glow)' : undefined}
                      />

                      {/* Animated Particle Dash Effect */}
                      <path
                        d={pathD}
                        fill="none"
                        stroke={link.saleType === 'wholesale' ? '#fef08a' : '#e0e7ff'}
                        strokeWidth={Math.max(1.8, strokeWidth * 0.55)}
                        strokeLinecap="round"
                        strokeDasharray="6 14"
                        className="opacity-90 animate-pulse pointer-events-none"
                        style={{
                          animation: `flowDash ${Math.max(1.2, 3.5 - link.orderCount * 0.08)}s linear infinite`
                        }}
                      />
                    </g>
                  );
                })}
              </g>

              {/* ACTIVE HUB NODES OVERLAY (Highlighted Nodes with Volume Scaled Radii) */}
              <g id="active-flow-nodes">
                {Object.entries(nodeStats).map(([code, stat]) => {
                  const node = ALGERIA_WILAYA_NODES[code];
                  if (!node) return null;

                  const totalCount = stat.inboundCount + stat.outboundCount;
                  const radius = nodeRadiusScale(totalCount);
                  const isSource = stat.outboundCount > stat.inboundCount;
                  const isSelected = selectedNodeCode === code || selectedLink?.sourceCode === code || selectedLink?.targetCode === code;
                  const isHovered = hoveredNodeCode === code;

                  return (
                    <g
                      key={`active-${code}`}
                      transform={`translate(${node.x}, ${node.y})`}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedNodeCode(code);
                        if (onSelectWilaya) onSelectWilaya(node.fullName);
                      }}
                      onMouseEnter={() => setHoveredNodeCode(code)}
                      onMouseLeave={() => setHoveredNodeCode(null)}
                    >
                      {/* Outer Pulse Ring */}
                      {(isHovered || isSelected || node.isMajorHub) && (
                        <circle
                          r={radius + 6}
                          fill="none"
                          stroke={isSource ? '#f59e0b' : '#10b981'}
                          strokeWidth="1.2"
                          strokeDasharray="2 3"
                          className="animate-spin"
                          style={{ transformOrigin: 'center', animationDuration: '8s' }}
                        />
                      )}

                      {/* Main Node Body */}
                      <circle
                        r={radius}
                        fill={isSource ? '#f59e0b' : '#10b981'}
                        stroke="#ffffff"
                        strokeWidth={isSelected ? '2.5' : '1.8'}
                        filter={isSelected || isHovered ? 'url(#glow)' : undefined}
                      />

                      {/* Inner Core Dot */}
                      <circle
                        r={Math.max(2, radius * 0.35)}
                        fill="#0f172a"
                      />

                      {/* Label with Count Badge */}
                      <g transform={`translate(0, ${node.y < 120 ? -(radius + 8) : radius + 14})`}>
                        <rect
                          x={-(node.name.length * 4.5 + 14)}
                          y="-9"
                          width={node.name.length * 9 + 28}
                          height="18"
                          rx="9"
                          fill="#0f172a"
                          fillOpacity="0.85"
                          stroke={isSelected ? '#38bdf8' : isSource ? '#f59e0b' : '#10b981'}
                          strokeWidth="1"
                        />
                        <text
                          textAnchor="middle"
                          y="3"
                          fontSize="10"
                          fontWeight="bold"
                          fill="#ffffff"
                          className="pointer-events-none select-none font-sans"
                        >
                          {node.name} ({totalCount})
                        </text>
                      </g>
                    </g>
                  );
                })}
              </g>

            </g>
          </svg>

          {/* Selected Corridor Insight Card (Floating Interactive Sheet) */}
          {selectedLink && (
            <div className="absolute bottom-6 left-6 right-6 sm:left-auto sm:right-6 sm:w-96 bg-white/95 backdrop-blur-md rounded-2xl border border-stone-200 shadow-2xl p-5 z-30 animate-in fade-in slide-in-from-bottom-3 duration-300 text-stone-900">
              <div className="flex items-center justify-between border-b border-stone-100 pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    selectedLink.saleType === 'wholesale' 
                      ? 'bg-amber-100 text-amber-900 border border-amber-300' 
                      : 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                  }`}>
                    {selectedLink.saleType === 'wholesale' ? 'جملة مصانع 📦' : 'تجزئة للمحلات 🛍️'}
                  </span>
                  <span className="text-xs font-bold text-stone-500 font-mono">
                    {selectedLink.sourceCode} ➔ {selectedLink.targetCode}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedLink(null)}
                  className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-stone-100 text-stone-400 hover:text-stone-700 font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-right">
                    <span className="text-[10px] text-stone-400 block font-bold">مركز الانطلاق والتصنيع:</span>
                    <span className="text-sm font-extrabold text-amber-700 flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" />
                      {selectedLink.sourceName}
                    </span>
                  </div>
                  <div className="px-2 text-stone-300 font-bold">➔</div>
                  <div className="text-left">
                    <span className="text-[10px] text-stone-400 block font-bold">ولاية الوصول والطلب:</span>
                    <span className="text-sm font-extrabold text-emerald-700 flex items-center gap-1 justify-end">
                      <MapPin className="w-3.5 h-3.5" />
                      {selectedLink.targetName}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 bg-stone-50 p-2.5 rounded-xl border border-stone-100 text-xs">
                  <div>
                    <span className="text-[10px] text-stone-500 block">حجم الطلبيات:</span>
                    <span className="font-mono font-extrabold text-stone-900 text-sm">
                      {selectedLink.orderCount} طلبية
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-stone-500 block">قيمة التدفق:</span>
                    <span className="font-mono font-extrabold text-stone-900 text-sm">
                      {formatCurrencyPrice(selectedLink.totalVolumeDZD, currency).formatted}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-stone-500 block">شركة الشحن الأنسب:</span>
                    <span className="font-bold text-amber-800">
                      {selectedLink.dominantCourier}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-stone-500 block">زمن العبور المقترح:</span>
                    <span className="font-bold text-emerald-700">
                      ~ {selectedLink.avgTransitHours} ساعة
                    </span>
                  </div>
                </div>

                <div className="text-[11px] bg-amber-50/80 p-2.5 rounded-xl border border-amber-200 text-amber-950 space-y-1">
                  <div className="font-bold flex items-center gap-1 text-amber-800">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>توصية التوزيع الذكي للتاجر:</span>
                  </div>
                  <p className="leading-relaxed">
                    {selectedLink.recommendation}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Corridors Table View */
        <div className="p-6 overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 font-bold bg-stone-50">
                <th className="py-3 px-4">الممر اللوجستي</th>
                <th className="py-3 px-4">نوع التدفق</th>
                <th className="py-3 px-4">كثافة الطلب</th>
                <th className="py-3 px-4">حجم القيمة (DZD)</th>
                <th className="py-3 px-4">الناقل المقترح</th>
                <th className="py-3 px-4">مدة التوصيل التقديرية</th>
                <th className="py-3 px-4">أبرز السلع المتدفقة</th>
                <th className="py-3 px-4 text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredLinks.map(link => (
                <tr 
                  key={link.id}
                  className="hover:bg-amber-50/50 transition-colors cursor-pointer"
                  onClick={() => {
                    setSelectedLink(link);
                    setActiveViewMode('flow');
                  }}
                >
                  <td className="py-3 px-4 font-bold text-stone-900 flex items-center gap-1.5">
                    <span className="text-amber-700">{link.sourceName}</span>
                    <span className="text-stone-300">➔</span>
                    <span className="text-emerald-700">{link.targetName}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      link.saleType === 'wholesale' 
                        ? 'bg-amber-100 text-amber-900' 
                        : 'bg-indigo-100 text-indigo-900'
                    }`}>
                      {link.saleType === 'wholesale' ? 'جملة 📦' : 'تجزئة 🛍️'}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-stone-900">
                    {link.orderCount} طرد
                  </td>
                  <td className="py-3 px-4 font-mono font-extrabold text-stone-900">
                    {formatCurrencyPrice(link.totalVolumeDZD, currency).formatted}
                  </td>
                  <td className="py-3 px-4 font-medium text-stone-700">
                    {link.dominantCourier}
                  </td>
                  <td className="py-3 px-4 font-medium text-emerald-700">
                    ~ {link.avgTransitHours} ساعة
                  </td>
                  <td className="py-3 px-4 text-stone-500 max-w-xs truncate">
                    {link.productHighlights.join('، ')}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLink(link);
                        setActiveViewMode('flow');
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold bg-stone-900 text-white rounded-lg hover:bg-stone-800 transition-colors"
                    >
                      عرض بالخريطة 🗺️
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Strategic Tactical Insights Footer Bar */}
      <div className="p-4 sm:p-6 bg-stone-50 border-t border-stone-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-3.5 bg-white rounded-2xl border border-stone-200 flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-800 shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-0.5">
              <strong className="text-stone-900 block">قطب الإمداد والتصنيع المركزي: {topOriginHub.name}</strong>
              <p className="text-stone-600 text-[11px] leading-relaxed">
                يستأثر بأكثر من 42% من تدفقات الجملة الصادرة؛ يوصى بتجهيز طلبيات السبت والثلاثاء فجراً لمزامنة خطوط شحن ياليدين وزد أر السريعة.
              </p>
            </div>
          </div>

          <div className="p-3.5 bg-white rounded-2xl border border-stone-200 flex items-start gap-3">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-800 shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-0.5">
              <strong className="text-stone-900 block">الوجهة الأكثر طلباً للأزياء: {topDemandWilaya.name}</strong>
              <p className="text-stone-600 text-[11px] leading-relaxed">
                كثافة طلب متصاعدة على الملابس الحريمية والبدلات الرجالية؛ تخصيص مخزون عازل بالمكاتب المركزية يُقلص زمن التسليم إلى أقل من 24 ساعة.
              </p>
            </div>
          </div>

          <div className="p-3.5 bg-white rounded-2xl border border-stone-200 flex items-start gap-3">
            <div className="p-2 rounded-xl bg-blue-100 text-blue-800 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-0.5">
              <strong className="text-stone-900 block">الحصانة والحياد اللوجستي (القانون 18-05)</strong>
              <p className="text-stone-600 text-[11px] leading-relaxed">
                المنصة وسيط برمجي وتنسيقي رقمي بحت؛ صفر مستودعات، والشحن والتسليم يتم مباشرة بين التاجر والمشتري مع فحص المقاسات المترية.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
