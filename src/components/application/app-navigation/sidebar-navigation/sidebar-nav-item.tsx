import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { NavItemType } from "../config";

interface SidebarNavItemProps {
  item: NavItemType;
  isSubItem?: boolean;
  collapsed?: boolean;
}

export const SidebarNavItem = ({ item, isSubItem = false, collapsed = false }: SidebarNavItemProps) => {
  const location = useLocation();
  const isActive = location.pathname === item.href;
  const Icon = item.icon;

  const renderBadge = () => {
    if (!item.badge) return null;
    if (collapsed) {
      return <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary" aria-hidden />;
    }

    if (typeof item.badge === "number") {
      return (
        <motion.span
          key={item.badge}
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground"
        >
          {item.badge > 99 ? "99+" : item.badge}
        </motion.span>
      );
    }

    return <span className="ml-auto">{item.badge}</span>;
  };

  const className = cn(
    "group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
    collapsed && "justify-center px-0",
    isSubItem && !collapsed && "pl-10",
    isActive
      ? "bg-accent text-accent-foreground"
      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
  );

  const content = (
    <>
      {isActive && (
        <motion.div
          layoutId="activeIndicator"
          className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-primary"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        />
      )}

      <Icon
        size={20}
        weight={isActive ? "bold" : "light"}
        className={cn(
          "shrink-0 transition-colors",
          isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
        )}
      />

      {!collapsed && <span className="truncate">{item.label}</span>}

      {renderBadge()}
    </>
  );

  // Item que abre algo no lugar (ex.: prévia de notificações): botão, sem navegar.
  if (item.wrap) {
    return item.wrap(
      <button
        type="button"
        aria-label={collapsed ? item.label : undefined}
        title={collapsed ? item.label : undefined}
        className={cn(className, "w-full text-left")}
      >
        {content}
      </button>,
    );
  }

  const link = (
    <Link to={item.href} aria-label={collapsed ? item.label : undefined} className={className}>
      {content}
    </Link>
  );

  // Recolhido: nome do item numa dica rápida (a dica nativa do navegador demora ~1s).
  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>{item.label}</TooltipContent>
    </Tooltip>
  );
};
