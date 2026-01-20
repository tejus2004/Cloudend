/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { Check, Copy, Maximize2, Minimize2 } from "lucide-react";
import { useTheme } from "next-themes";
import type React from "react";
import { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import {
  materialDark,
  materialLight,
} from "react-syntax-highlighter/dist/esm/styles/prism";
import { Button } from "../ui/button";

interface CodeBlockProps {
  className?: string;
  children: React.ReactNode;
  inline?: boolean;
  [key: string]: any;
}

const CodeBlock = ({ className = "", children, inline }: CodeBlockProps) => {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const match = /language-(\w+)/.exec(className);
  const lang = match?.[1] ?? "text";
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const onCopy = () => {
    navigator.clipboard.writeText(String(children)).catch(console.error);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (inline) {
    return (
      <pre className="inline w-fit whitespace-pre-wrap rounded bg-muted-foreground/10 px-1.5 py-0.5 font-mono text-foreground text-xs sm:text-sm">
        {children}
      </pre>
    );
  }

  return (
    <div className="not-prose my-4 w-full overflow-hidden rounded-xl border shadow-xs dark:shadow-none">
      <div className="flex items-center justify-between rounded-t-md border-muted-foreground/10 border-b bg-muted/15 px-4 py-1 text-muted-foreground text-xs">
        <span className="font-medium text-sm">{lang}</span>
        <div className="flex items-center">
          <Button
            onClick={() => setExpanded(!expanded)}
            size="icon"
            title={expanded ? "Collapse" : "Expand"}
            variant="ghost"
          >
            {expanded ? (
              <Minimize2 className="size-3.5 sm:size-4" />
            ) : (
              <Maximize2 className="size-3.5 sm:size-4" />
            )}
          </Button>
          <Button onClick={onCopy} size="icon" variant="ghost">
            {copied ? (
              <Check className="size-3.5 sm:size-4" />
            ) : (
              <Copy className="size-3.5 sm:size-4" />
            )}{" "}
          </Button>
        </div>
      </div>
      <div
        className="hide-scrollbar overflow-x-auto bg-muted/15 font-[--font-geist-mono] text-xs md:text-[13px]"
        style={{
          maxHeight: expanded ? "100%" : "300px",
        }}
      >
        <SyntaxHighlighter
          codeTagProps={{
            style: {
              whiteSpace: "pre",
              fontFamily: "inherit",
            },
          }}
          customStyle={{
            margin: 0,
            whiteSpace: "pre",
            fontFamily: "var(--font-geist-mono), monospace",
            background: "transparent",
          }}
          language={lang}
          showLineNumbers={lang === "plaintext" ? false : true}
          style={isLight ? materialLight : materialDark}
          wrapLines={false}
          wrapLongLines={false}
        >
          {String(children).replace(/\n$/, "")}
        </SyntaxHighlighter>
      </div>
    </div>
  );
};

export default CodeBlock;
