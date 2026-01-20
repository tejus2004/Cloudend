"use client";

import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { SpinnerIcon } from "./SpinnerIcon";

interface LoadingSkeletonProps {
  type: "infrastructure" | "default";
}

const LoadingSkeleton = ({ type }: LoadingSkeletonProps) => {
  if (type === "infrastructure") {
    return (
      <motion.div
        animate={{
          opacity: 1,
          transition: {
            duration: 0.2,
          },
        }}
        initial={{
          opacity: 0,
        }}
      >
        <div className="flex items-center gap-2 font-medium">
          <div className="animate-spin text-sm transition">
            <SpinnerIcon />
          </div>
          Processing infrastructure request
        </div>
      </motion.div>
    );
  }

  if (type === "default") {
    return (
      <motion.div
        animate={{
          opacity: 1,
          transition: {
            duration: 0.2,
          },
        }}
        initial={{
          opacity: 0,
        }}
      >
        <div className="mb-1 flex items-center gap-2 font-medium">
          <div className="animate-spin text-sm transition">
            <SpinnerIcon />
          </div>
          Processing
        </div>
      </motion.div>
    );
  }

  return null;
};

export default LoadingSkeleton;
