import type { ComponentType, ReactElement, ReactNode } from "react";

export interface NavItemType {
  label: string;
  href: string;
  icon: ComponentType<{ size?: number | string; weight?: string; className?: string }>;
  badge?: number | ReactNode;
  items?: NavItemType[];
  /** O item vira botão (não navega) e é entregue a quem o envolve, ex.: gatilho de um popover. */
  wrap?: (trigger: ReactElement) => ReactNode;
}

export interface SidebarNavigationProps {
  items: NavItemType[];
  footerItems?: NavItemType[];
  featureCard?: ReactNode;
  logo?: ReactNode;
  userSection?: ReactNode;
  /** Modo recolhido: só ícones (64px), nome no title/hover. */
  collapsed?: boolean;
  collapsedLogo?: ReactNode;
  collapsedUserSection?: ReactNode;
}
