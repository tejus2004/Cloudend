"use client";

import { Check, Copy } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { cn } from "@/lib/utils";

interface InfrastructureCodeBlockProps {
  code: string;
  language?: string;
  title?: string;
}

export const InfrastructureCodeBlock: React.FC<
  InfrastructureCodeBlockProps
> = ({ code, language = "typescript", title = "Generated Pulumi Code" }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-4 overflow-hidden rounded-lg border border-border">
      <div className="flex items-center justify-between border-border border-b bg-muted px-4 py-2">
        <span className="font-medium text-foreground text-sm">{title}</span>
        <button
          className="text-muted-foreground transition-colors hover:text-foreground"
          onClick={handleCopy}
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        </button>
      </div>
      <div className="overflow-x-auto">
        <SyntaxHighlighter
          customStyle={{
            margin: 0,
            padding: "1rem",
            background: "transparent",
            fontSize: "0.875rem",
          }}
          language={language}
          style={vscDarkPlus}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
};
