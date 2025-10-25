import React, { useEffect, useRef } from 'react';
import styled from 'styled-components';

interface ContextMenuItem {
  id: string;
  label: string;
  icon?: string;
  shortcut?: string;
  separator?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

interface ContextMenuProps {
  items: ContextMenuItem[];
  position: { x: number; y: number };
  onClose: () => void;
  onItemClick?: (id: string) => void;
}

const ContextMenuContainer = styled.div<{ $x: number; $y: number }>`
  position: fixed;
  top: ${props => props.$y}px;
  left: ${props => props.$x}px;
  min-width: 200px;
  background: #252526;
  border: 1px solid #454545;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
  padding: 4px 0;
  z-index: 10000;
  animation: contextMenuFadeIn 0.1s ease;

  @keyframes contextMenuFadeIn {
    from {
      opacity: 0;
      transform: scale(0.95);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }
`;

const ContextMenuItem = styled.button<{ $disabled?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 6px 12px;
  background: transparent;
  border: none;
  color: ${props => props.$disabled ? '#656565' : '#cccccc'};
  cursor: ${props => props.$disabled ? 'not-allowed' : 'pointer'};
  font-size: 13px;
  font-family: inherit;
  text-align: left;
  transition: background 0.1s ease;

  &:hover:not(:disabled) {
    background: #094771;
    color: #ffffff;
  }

  &:focus {
    outline: none;
  }

  .left-content {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .icon {
    width: 16px;
    height: 16px;
    opacity: 0.8;
  }

  .shortcut {
    font-size: 11px;
    color: #858585;
    margin-left: 16px;
  }
`;

const ContextMenuSeparator = styled.div`
  height: 1px;
  background: #454545;
  margin: 4px 0;
`;

export const ContextMenu: React.FC<ContextMenuProps> = ({
  items,
  position,
  onClose,
  onItemClick
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    // Adjust position if menu goes off screen
    if (menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      let adjustedX = position.x;
      let adjustedY = position.y;

      if (rect.right > viewportWidth) {
        adjustedX = viewportWidth - rect.width - 10;
      }

      if (rect.bottom > viewportHeight) {
        adjustedY = viewportHeight - rect.height - 10;
      }

      if (adjustedX !== position.x || adjustedY !== position.y) {
        menuRef.current.style.left = `${adjustedX}px`;
        menuRef.current.style.top = `${adjustedY}px`;
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose, position]);

  const handleItemClick = (item: ContextMenuItem) => {
    if (item.disabled) return;

    if (item.onClick) {
      item.onClick();
    } else if (onItemClick) {
      onItemClick(item.id);
    }
    onClose();
  };

  return (
    <ContextMenuContainer ref={menuRef} $x={position.x} $y={position.y}>
      {items.map((item, index) => {
        if (item.separator) {
          return <ContextMenuSeparator key={`separator-${index}`} />;
        }

        return (
          <ContextMenuItem
            key={item.id}
            $disabled={item.disabled}
            onClick={() => handleItemClick(item)}
          >
            <div className="left-content">
              {item.icon && <span className="icon">{item.icon}</span>}
              <span>{item.label}</span>
            </div>
            {item.shortcut && <span className="shortcut">{item.shortcut}</span>}
          </ContextMenuItem>
        );
      })}
    </ContextMenuContainer>
  );
};
