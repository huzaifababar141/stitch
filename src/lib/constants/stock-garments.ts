export interface CategoryPreset {
  key: string;
  label: string;
  sublabel: string;
  defaultPieces: string;
  shirtCut: string;
  dupattaCut: string;
  trouserCut: string;
}

export const WOMEN_GARMENTS: CategoryPreset[] = [
  {
    key: 'full_suit',
    label: 'Shalwar Kameez / Pajama',
    sublabel: 'Full Suit (3-Piece / 2-Piece)',
    defaultPieces: '3 Piece',
    shirtCut: 'Embroidered Lawn 3.0 Meters',
    dupattaCut: 'Printed Chiffon 2.5 Meters',
    trouserCut: 'Dyed Cambric Cotton 2.5 Meters',
  },
  {
    key: 'kameez_only',
    label: 'Only Shirt / Kurti',
    sublabel: 'Single Piece Top',
    defaultPieces: '1 Piece',
    shirtCut: 'Digital Printed Lawn 2.5 Meters',
    dupattaCut: '',
    trouserCut: '',
  },
  {
    key: 'frock_maxi',
    label: 'Frock / Maxi Cut',
    sublabel: 'Flared, Anarkali or Tiered Maxi',
    defaultPieces: '3 Piece',
    shirtCut: 'Embroidered Chiffon 4.0 Meters (16 Kalis)',
    dupattaCut: 'Zari Tissue Dupatta 2.5 Meters',
    trouserCut: 'Dyed Silk Trouser 2.5 Meters',
  },
];

export const MEN_GARMENTS: CategoryPreset[] = [
  {
    key: 'full_suit',
    label: 'Shalwar Kameez',
    sublabel: 'Traditional Kurta & Shalwar',
    defaultPieces: '2 Piece',
    shirtCut: 'Pure Wash & Wear Cotton 4.5 Meters',
    dupattaCut: '',
    trouserCut: '',
  },
  {
    key: 'waistcoat',
    label: 'Waist Coat / Sadri',
    sublabel: 'Formal Sadri / Vest',
    defaultPieces: '1 Piece',
    shirtCut: 'Jamawar / Tropical Wool 1.5 Meters',
    dupattaCut: 'Inner Silk/Viscose Lining 1.5 Meters',
    trouserCut: '',
  },
  {
    key: 'pant_coat',
    label: 'Pent Coat (2-Piece)',
    sublabel: 'Blazer Jacket & Trouser',
    defaultPieces: '2 Piece',
    shirtCut: 'Italian Tropical Wool 3.5 Meters',
    dupattaCut: 'Imported Bemberg Silk Lining 2.0 Meters',
    trouserCut: 'Matching Wool Trouser Included',
  },
];

export const ALL_CATEGORIES = [
  { key: 'all', label: 'All Categories' },
  { key: 'full_suit', label: 'Shalwar Kameez' },
  { key: 'kameez_only', label: 'Only Shirt / Kurti' },
  { key: 'frock_maxi', label: 'Frock / Maxi' },
  { key: 'waistcoat', label: 'Waist Coat / Sadri' },
  { key: 'pant_coat', label: 'Pent Coat' },
];
