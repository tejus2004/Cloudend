"use client";

import { suggestionCategories } from "@/constants";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

interface Props {
  setSuggestions: (suggestion: string) => void;
}

const ChatSuggestions = ({ setSuggestions }: Props) => {
  return (
    <>
      <div className="hidden items-center justify-center sm:flex">
        <ul className="mt-2 flex w-full max-w-3xl flex-wrap justify-center gap-3 sm:gap-4">
          {suggestionCategories.map((cat) => {
            const CatIcon = cat.icon;
            return (
              <li className="flex" key={cat.tag}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      aria-label={`Open ${cat.tag} suggestions`}
                      className={cn(
                        "gap-2 rounded-lg dark:bg-transparent dark:hover:bg-muted-foreground/5",
                        "transition-colors"
                      )}
                      type="button"
                      variant="outline"
                    >
                      <CatIcon aria-hidden="true" className="size-4" />
                      <span className="text-pretty text-xs sm:text-sm">
                        {cat.tag}
                      </span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="center"
                    className={cn(
                      "w-72 sm:w-80",
                      "fade-in-0 zoom-in-95 data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 animate-in data-[state=closed]:animate-out"
                    )}
                    side="top"
                  >
                    {cat.items.map((item) => {
                      const ItemIcon = item.icon;
                      return (
                        <DropdownMenuItem
                          className="flex items-start gap-2 py-3"
                          key={item.value}
                          onSelect={() => setSuggestions(item.value)}
                        >
                          <ItemIcon
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0"
                          />
                          <div className="flex flex-col">
                            <span className="text-sm leading-5">
                              {item.label}
                            </span>
                          </div>
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })}
        </ul>
      </div>

      {/* for mobile */}
      <div className="flex items-center justify-center sm:hidden">
        <ul className="flex w-full max-w-3xl flex-wrap justify-start gap-2">
          {suggestionCategories.map((cat) => {
            const CatIcon = cat.icon;
            return (
              <li
                className="flex w-full flex-col items-start border-b py-1 last:border-none"
                key={cat.tag}
              >
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      aria-label={`Open ${cat.tag} suggestions`}
                      className={cn(
                        "gap-2 rounded-md dark:bg-transparent dark:hover:bg-muted-foreground/5",
                        "w-full justify-start text-left font-medium transition-colors"
                      )}
                      type="button"
                      variant="ghost"
                    >
                      <CatIcon aria-hidden="true" className="size-4" />
                      <span className="text-left text-sm">
                        {cat.items[0].label}
                      </span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="start"
                    className={cn(
                      "w-72 sm:w-80",
                      "fade-in-0 zoom-in-95 data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 animate-in data-[state=closed]:animate-out"
                    )}
                    side="bottom"
                  >
                    {cat.items.map((item) => {
                      const ItemIcon = item.icon;
                      return (
                        <DropdownMenuItem
                          className="flex items-start gap-2 py-3"
                          key={item.value}
                          onSelect={() => setSuggestions(item.value)}
                        >
                          <ItemIcon
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0"
                          />
                          <div className="flex flex-col">
                            <span className="text-sm leading-5">
                              {item.label}
                            </span>
                          </div>
                        </DropdownMenuItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
};

export default ChatSuggestions;
