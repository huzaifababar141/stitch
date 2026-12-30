import React from 'react';
import {
  FEMALE_GARMENTS,
  MENS_GARMENTS,
  PANT_COAT_PIECE_TIERS,
  TIER_METADATA,
  WAISTCOAT_STYLE_TIERS,
  formatPKR,
} from '@/lib/constants/pricing';

interface PricingRatesTableProps {
  compact?: boolean;
}

export function PricingRatesTable({ compact = false }: PricingRatesTableProps) {
  const womensRows = FEMALE_GARMENTS.map((g) => ({
    label: g.label,
    sublabel: g.sublabel || '',
    basic: g.tiers.basic,
    standard: g.tiers.standard,
    luxury: g.tiers.luxury,
  }));

  const mensRows = [
    {
      label: 'Shalwar Kameez / Trousers',
      sublabel: 'Traditional kurta & shalwar or straight trouser',
      basic: MENS_GARMENTS[0].tiers.basic,
      standard: MENS_GARMENTS[0].tiers.standard,
      luxury: MENS_GARMENTS[0].tiers.luxury,
    },
    {
      label: 'Waistcoat / Sadri',
      sublabel: 'Structured formal waistcoat with inner lining',
      basic: WAISTCOAT_STYLE_TIERS.waistcoat.basic,
      standard: WAISTCOAT_STYLE_TIERS.waistcoat.standard,
      luxury: WAISTCOAT_STYLE_TIERS.waistcoat.luxury,
    },
    {
      label: 'Sherwani',
      sublabel: 'Tailored formal sherwani (Basic 9–10d, Std 7–8d, Prem 5d)',
      basic: WAISTCOAT_STYLE_TIERS.sherwani.basic,
      standard: WAISTCOAT_STYLE_TIERS.sherwani.standard,
      luxury: WAISTCOAT_STYLE_TIERS.sherwani.luxury,
    },
    {
      label: 'Only Coat / Blazer',
      sublabel: 'Single tailored formal jacket with lining',
      basic: PANT_COAT_PIECE_TIERS.only_coat.basic,
      standard: PANT_COAT_PIECE_TIERS.only_coat.standard,
      luxury: PANT_COAT_PIECE_TIERS.only_coat.luxury,
    },
    {
      label: 'Pant Coat (2-Piece)',
      sublabel: 'Coat & matching tailored dress trouser',
      basic: PANT_COAT_PIECE_TIERS['2_piece'].basic,
      standard: PANT_COAT_PIECE_TIERS['2_piece'].standard,
      luxury: PANT_COAT_PIECE_TIERS['2_piece'].luxury,
    },
    {
      label: 'Pant Coat (3-Piece)',
      sublabel: 'Coat, dress trouser & matching waistcoat',
      basic: PANT_COAT_PIECE_TIERS['3_piece'].basic,
      standard: PANT_COAT_PIECE_TIERS['3_piece'].standard,
      luxury: PANT_COAT_PIECE_TIERS['3_piece'].luxury,
    },
  ];

  const renderTable = (
    heading: string,
    rows: Array<{
      label: string;
      sublabel: string;
      basic: number;
      standard: number;
      luxury: number;
    }>
  ) => (
    <div className="bg-[#FAF2EA] border border-[#EBDCD0] rounded-2xl overflow-hidden">
      <div className="px-5 py-4 border-b border-[#E5D5C6] bg-[#F6EBE2]">
        <h3 className="font-serif text-xl sm:text-2xl font-medium text-[#24050C]">
          {heading}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#E5D5C6] text-[#6E5C57] text-[11px] uppercase tracking-wider">
              <th className="py-3 px-5 font-semibold">Garment</th>
              <th className="py-3 px-4 font-semibold whitespace-nowrap">
                Basic ({TIER_METADATA.basic.days})
              </th>
              <th className="py-3 px-4 font-semibold whitespace-nowrap text-[#720625]">
                Standard ({TIER_METADATA.standard.days})
              </th>
              <th className="py-3 px-5 font-semibold whitespace-nowrap">
                Luxury ({TIER_METADATA.luxury.days})
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDE0D4]">
            {rows.map((row) => (
              <tr key={row.label} className="hover:bg-[#FDF8F3]/70">
                <td className="py-3.5 px-5">
                  <div className="font-semibold text-[#2E1B16]">
                    {row.label}
                  </div>
                  {!compact && row.sublabel && (
                    <div className="text-[11px] text-[#6E5C57] mt-0.5">
                      {row.sublabel}
                    </div>
                  )}
                </td>
                <td className="py-3.5 px-4 font-mono text-[#3E312E] whitespace-nowrap">
                  {formatPKR(row.basic, 'Rs.')}
                </td>
                <td className="py-3.5 px-4 font-mono font-semibold text-[#720625] whitespace-nowrap">
                  {formatPKR(row.standard, 'Rs.')}
                </td>
                <td className="py-3.5 px-5 font-mono text-[#3E312E] whitespace-nowrap">
                  {formatPKR(row.luxury, 'Rs.')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {renderTable("Women's Custom Stitching Charges (PKR)", womensRows)}
      {renderTable("Men's Custom Stitching Charges (PKR)", mensRows)}
    </div>
  );
}
