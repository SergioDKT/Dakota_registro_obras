import * as React from 'react';

export interface BadgeProps {
  /** 'badge' = solid category label, 'chip' = bordered tag pill. @default 'badge' */
  kind?: 'badge' | 'chip';
  /** Color tone. For chips, 'active' renders the selected (blue) state. @default 'ink' */
  tone?: 'ink' | 'blue' | 'soft' | 'active';
  children?: React.ReactNode;
}

export function Badge(props: BadgeProps): JSX.Element;
