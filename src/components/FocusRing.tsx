import { forwardRef, type ReactNode } from 'react';
import type { ComponentRef } from 'react';
import type { Pressable } from '@/components/ui/pressable';
import { Focusable } from '@/src/components/Focusable';
import { TV_FOCUS_BORDER_CLASSNAME } from '@/src/utils/tv';

interface FocusRingProps {
  children: ReactNode | ((focused: boolean) => ReactNode);
  onPress?: () => void;
  onLongPress?: () => void;
  className?: string;
  focusedClassName?: string;
  hasTVPreferredFocus?: boolean;
  onFocusChange?: (focused: boolean) => void;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'link' | 'tab' | 'none';
}

/**
 * TV focus wrapper with the app's default premium focus ring.
 * Keeps Focusable as the base to avoid regressions.
 */
export const FocusRing = forwardRef<ComponentRef<typeof Pressable>, FocusRingProps>(
  function FocusRing({ focusedClassName, className, ...props }, ref) {
    return (
      <Focusable
        ref={ref}
        className={className}
        focusedClassName={focusedClassName ?? TV_FOCUS_BORDER_CLASSNAME}
        {...props}
      />
    );
  },
);
