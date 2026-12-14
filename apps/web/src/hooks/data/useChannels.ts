import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/api/query-keys";
import { ChannelsService } from "@/lib/services/channels.service";

function useInvalidateChannels() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: QUERY_KEYS.channels });
  };
}

export function useChannels(group = "") {
  return useQuery({
    queryKey: [...QUERY_KEYS.channels, "list", group],
    queryFn: () => ChannelsService.list(group),
  });
}

export function useChannelPosts(status = "") {
  return useQuery({
    queryKey: [...QUERY_KEYS.channels, "posts", status],
    queryFn: () => ChannelsService.listPosts(status),
  });
}

export function useCreateChannel() {
  const invalidate = useInvalidateChannels();
  return useMutation({
    mutationFn: ChannelsService.create,
    onSuccess: () => invalidate(),
  });
}

export function useCreateChannelPost() {
  const invalidate = useInvalidateChannels();
  return useMutation({
    mutationFn: ChannelsService.createPost,
    onSuccess: () => invalidate(),
  });
}

export function useApproveChannelPost() {
  const invalidate = useInvalidateChannels();
  return useMutation({
    mutationFn: (args: { id: string; revision?: number }) =>
      ChannelsService.approve(args.id, args.revision ?? 0),
    onSuccess: () => invalidate(),
  });
}

export function usePublishChannelPost() {
  const invalidate = useInvalidateChannels();
  return useMutation({
    mutationFn: (args: { id: string; allowPost?: boolean }) =>
      ChannelsService.publish(args.id, args.allowPost ?? false),
    onSuccess: () => invalidate(),
  });
}
