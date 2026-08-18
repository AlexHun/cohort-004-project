import { useEffect, useRef } from "react";
import { useFetcher } from "react-router";
import { MessageSquare, Trash2 } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { Card, CardContent } from "~/components/ui/card";
import { UserAvatar } from "~/components/user-avatar";

export type LessonComment = {
  id: number;
  userId: number;
  body: string;
  createdAt: string;
  authorName: string;
  authorAvatarUrl: string | null;
  isStaff: boolean;
  canDelete: boolean;
};

type PostCommentActionData = {
  commentPosted?: boolean;
  commentErrors?: Record<string, string>;
};

export function LessonComments({
  lessonId,
  comments,
  canComment,
  currentUserId,
}: {
  lessonId: number;
  comments: LessonComment[];
  canComment: boolean;
  currentUserId: number | null;
}) {
  const postFetcher = useFetcher<PostCommentActionData>({
    key: `post-comment-${lessonId}`,
  });
  const formRef = useRef<HTMLFormElement>(null);
  const isPosting = postFetcher.state !== "idle";
  const fieldError = postFetcher.data?.commentErrors?.body;

  useEffect(() => {
    if (postFetcher.state === "idle" && postFetcher.data?.commentPosted) {
      formRef.current?.reset();
    }
  }, [postFetcher.state, postFetcher.data]);

  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <MessageSquare className="size-5 text-primary" />
          <h2 className="text-xl font-semibold">
            Comments{comments.length > 0 && ` (${comments.length})`}
          </h2>
        </div>

        {comments.length === 0 && (
          <p className="mb-4 text-sm text-muted-foreground">
            No comments yet. Be the first to ask a question or share a
            thought.
          </p>
        )}

        {comments.length > 0 && (
          <div className="mb-6 space-y-4">
            {comments.map((comment) => (
              <CommentItem key={comment.id} comment={comment} />
            ))}
          </div>
        )}

        {canComment && (
          <postFetcher.Form
            method="post"
            ref={formRef}
            className="space-y-2"
          >
            <input type="hidden" name="intent" value="post-comment" />
            <Textarea
              name="body"
              placeholder="Ask a question or leave a comment..."
              maxLength={2000}
              required
              disabled={isPosting}
              aria-invalid={!!fieldError}
            />
            {fieldError && (
              <p className="text-sm text-destructive">{fieldError}</p>
            )}
            <Button type="submit" disabled={isPosting}>
              {isPosting ? "Posting..." : "Post comment"}
            </Button>
          </postFetcher.Form>
        )}

        {!canComment && currentUserId && (
          <p className="text-sm text-muted-foreground">
            Enroll in this course to join the discussion.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function CommentItem({ comment }: { comment: LessonComment }) {
  const deleteFetcher = useFetcher();
  const isDeleting = deleteFetcher.state !== "idle";

  if (isDeleting) {
    return null;
  }

  return (
    <div className="flex gap-3 rounded-lg border border-border p-3">
      <UserAvatar
        name={comment.authorName}
        avatarUrl={comment.authorAvatarUrl}
        className="mt-0.5"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium">{comment.authorName}</span>
          {comment.isStaff && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
              Instructor
            </span>
          )}
          <span className="text-xs text-muted-foreground">
            {new Date(comment.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm">
          {comment.body}
        </p>
      </div>
      {comment.canDelete && (
        <deleteFetcher.Form method="post">
          <input type="hidden" name="intent" value="delete-comment" />
          <input type="hidden" name="commentId" value={comment.id} />
          <Button
            type="submit"
            variant="ghost"
            size="icon-sm"
            aria-label="Delete comment"
          >
            <Trash2 className="size-4 text-muted-foreground" />
          </Button>
        </deleteFetcher.Form>
      )}
    </div>
  );
}
