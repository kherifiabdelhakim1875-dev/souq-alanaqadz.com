import React, { useState } from 'react';
import { generateBarcodeBars, formatBarcodeDisplay } from '../utils/algerianBarcode';
import { Copy, Check, ShieldCheck, QrCode } from 'lucide-react';

interface BarcodeVisualProps {
  barcode: string;
  productName?: string;
  sku?: string;
  priceDZD?: number;
  workshopName?: string;
  size?: 'sm' | 'md' | 'lg';
  showTagDetails?: boolean;
  onVerifyClick?: () => void;
}

export const BarcodeVisual: React.FC<BarcodeVisualProps> = ({
  barcode,
  productName,
  sku,
  priceDZD,
  workshopName,
  size = 'md',
  showTagDetails = false,
  onVerifyClick
}) => {
  const [copied, setCopied] = useState(false);
  const bars = generateBarcodeBars(barcode);
  const formattedCode = formatBarcodeDisplay(barcode);
  const isAlgerian = barcode.startsWith('613');

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(barcode);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const height = size === 'sm' ? 32 : size === 'lg' ? 68 : 48;
  const scale = size === 'sm' ? 1.2 : size === 'lg' ? 2.2 : 1.7;

  return (
    <div 
      className={`bg-white rounded-2xl border border-stone-200/90 p-3 shadow-xs inline-flex flex-col items-center select-none ${
        showTagDetails ? 'w-full max-w-sm' : ''
      }`}
      dir="rtl"
    >
      {/* Optional Tag Top Header */}
      {showTagDetails && (
        <div className="w-full border-b border-stone-100 pb-2 mb-2 text-right">
          <div className="flex items-center justify-between text-[10px] text-stone-500 font-bold">
            <span className="flex items-center gap-1 text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              <span>{isAlgerian ? 'صنع في الجزائر · GS1 613' : 'رمز معتمد'}</span>
            </span>
            {sku && <span className="font-mono text-stone-600">{sku}</span>}
          </div>
          {productName && (
            <div className="font-extrabold text-stone-900 text-xs mt-1 truncate">
              {productName}
            </div>
          )}
          {workshopName && (
            <div className="text-[10px] text-stone-500 truncate">
              الورشة: {workshopName}
            </div>
          )}
        </div>
      )}

      {/* SVG Barcode Stripes */}
      <div className="bg-white px-2 py-1 flex items-center justify-center overflow-hidden">
        <svg
          height={height}
          className="overflow-visible"
          style={{ width: `${bars.length * scale}px` }}
          viewBox={`0 0 ${bars.length * 2} ${height}`}
        >
          {bars.map((barWidth, idx) => {
            const isBlack = idx % 2 === 0;
            // Accumulate X offset
            const xOffset = bars.slice(0, idx).reduce((acc, val) => acc + val, 0);
            return (
              <rect
                key={idx}
                x={xOffset}
                y={0}
                width={barWidth}
                height={idx < 3 || idx >= bars.length - 3 ? height : height - 4}
                fill={isBlack ? '#1c1917' : '#ffffff'}
              />
            );
          })}
        </svg>
      </div>

      {/* Human-Readable Number & Copy Button */}
      <div className="flex items-center justify-between w-full mt-1.5 px-1 pt-1 border-t border-stone-100">
        <div className="font-mono font-bold tracking-widest text-stone-900 text-xs text-center flex-1" dir="ltr">
          {formattedCode}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="p-1 text-stone-400 hover:text-stone-800 rounded transition-colors"
          title="نسخ رقم الباركود"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
        </button>

        {onVerifyClick && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onVerifyClick();
            }}
            className="text-[10px] bg-amber-50 hover:bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded font-bold transition-colors mr-1"
          >
            فحص 🔍
          </button>
        )}
      </div>

      {/* Bottom Tag Footer with DZD Price */}
      {showTagDetails && priceDZD && (
        <div className="w-full mt-2 pt-1.5 border-t border-dashed border-stone-200 flex items-center justify-between text-xs">
          <span className="text-[10px] text-stone-500 font-bold">السعر المقنن (TTC):</span>
          <span className="font-extrabold text-stone-950 font-mono text-sm">
            {priceDZD.toLocaleString('ar-DZ')} د.ج
          </span>
        </div>
      )}
    </div>
  );
};
