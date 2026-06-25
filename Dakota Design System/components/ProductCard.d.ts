import * as React from 'react';

export interface ProductCardProps {
  /** Category badge text (ALL CAPS). @default 'PAVING' */
  category?: string;
  /** Badge color: 'ink' for products, 'blue' for accessories. @default 'ink' */
  categoryTone?: 'ink' | 'blue';
  /** Product name, e.g. "Arkimede® 18". */
  title: string;
  /** Optional variant suffix, e.g. "2 mm". */
  variant?: string;
  /** Monospace reference / SKU. */
  reference: string;
  /** Datasheet code shown in footer. @default 'FT10002' */
  ft?: string;
  /** Product image node rendered on the grey plinth. */
  image?: React.ReactNode;
  onClick?: () => void;
}

export function ProductCard(props: ProductCardProps): JSX.Element;
