// Base panel for cards and KPI tiles. Styling lives in the .glass-surface class
// (styles.css): backdrop blur, 1px fine border, inner top highlight, layered shadow.
// `interactive` adds a motion lift on hover (short, no bounce).
import { motion } from "motion/react";

export default function GlassSurface({ as = "div", interactive = false, className = "", children, ...rest }) {
  const Tag = interactive ? motion.div : as;
  const motionProps = interactive
    ? {
        whileHover: { y: -2 },
        transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
      }
    : {};
  return (
    <Tag className={`glass-surface ${className}`.trim()} {...motionProps} {...rest}>
      {children}
    </Tag>
  );
}
