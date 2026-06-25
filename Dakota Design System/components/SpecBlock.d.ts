import * as React from 'react';

export interface SpecBlockProps {
  /** Leading line-icon node (1.5px stroke). */
  icon?: React.ReactNode;
  /** Grey uppercase label, e.g. "Altura". */
  label: string;
  /** Monospace technical value, e.g. "18–36 mm". */
  value: string;
}

export function SpecBlock(props: SpecBlockProps): JSX.Element;
