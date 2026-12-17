import type { ReactNode } from 'react';
import { NavLink } from 'react-router';

import { MenuIcon, type MenuIconName } from './menu-icon';

interface MenuLinkProps {
  to: string;
  icon: MenuIconName;
  onSelect?: () => void;
  children: ReactNode;
}

export function MenuLink({ to, icon, onSelect, children }: MenuLinkProps) {
  return (
    <NavLink
      to={to}
      end
      onClick={onSelect}
      className="flex items-center gap-3 rounded-xl px-4 py-3 text-ink/80 hover:bg-ink/10 hover:text-ink aria-[current=page]:bg-accent/15 aria-[current=page]:font-semibold aria-[current=page]:text-ink"
    >
      <MenuIcon name={icon} />
      {children}
    </NavLink>
  );
}
