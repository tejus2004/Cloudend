"use client";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const Thinking = ({
  size,
  className,
}: {
  size: "sm" | "md" | "lg";
  className?: string;
}) => {
  const sizeClasses = {
    sm: "size-3",
    md: "size-5",
    lg: "size-6",
  };

  return (
    <motion.div
      animate={{
        y: 0,
        opacity: 1,
        transition: {
          ease: "easeOut",
        },
      }}
      className="relative flex items-center space-x-2 text-muted-foreground"
      initial={{ y: 5, opacity: 0 }}
    >
      <div className={cn("relative", sizeClasses[size], className)}>
        <div className="absolute inset-0 animate-[pulse-dot_1.5s_ease-in-out_infinite] rounded-full border-2 border-none bg-foreground" />
        <span className="sr-only">Loading</span>
      </div>
    </motion.div>
  );
};

export default Thinking;
