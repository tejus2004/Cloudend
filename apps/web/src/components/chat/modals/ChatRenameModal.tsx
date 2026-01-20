"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { chatRenameSchema } from "@/schemas";
import type { Chat } from "@/types";
import { queryClient, trpc } from "@/utils/trpc";
import ResponsiveModal from "./ResponsiveModal";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancel: () => void;
  chat: Chat;
}

const ChatRenameModal = ({ open, onOpenChange, onCancel, chat }: Props) => {
  const form = useForm<z.infer<typeof chatRenameSchema>>({
    resolver: zodResolver(chatRenameSchema),
    defaultValues: {
      title: chat?.title ?? "",
    },
  });

  const rename = useMutation(
    trpc.chats.rename.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["chats"] });
      },
    })
  );

  const onSubmit = async (values: z.infer<typeof chatRenameSchema>) => {
    const { title } = values;
    if (chat) {
      try {
        await rename.mutateAsync({ chatId: chat.id, title });
        toast.success("Chat Renamed");
        onCancel();
      } catch (error) {
        console.error((error as Error).message);
        toast.error("Failed to rename chat");
      }
    }
  };

  const onCancelForm = () => {
    onCancel();
  };

  return (
    <ResponsiveModal
      onOpenChange={onOpenChange}
      open={open}
      title="Rename Chat"
    >
      <Form {...form}>
        <form
          className="space-y-5 max-md:p-5"
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem className="gap-2">
                <FormLabel>Enter new chat title</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    className="text-sm placeholder:text-sm"
                    placeholder="New Title"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="items-centers flex flex-col gap-2 md:flex-row md:justify-end">
            <Button
              className="w-full md:w-fit"
              onClick={onCancelForm}
              type="button"
              variant="secondary"
            >
              Cancel
            </Button>
            <Button
              className="w-full md:w-fit"
              disabled={rename.isPending}
              type="submit"
            >
              Rename
            </Button>
          </div>
        </form>
      </Form>
    </ResponsiveModal>
  );
};

export default ChatRenameModal;
