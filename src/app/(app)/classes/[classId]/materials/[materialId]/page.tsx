import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { classes, classMembers, comments, getDb, materials, users } from "@/db";
import { requireUser } from "@/lib/auth";
import { BackIconButton } from "@/components/ui/back-icon-button";
import { DocumentEngine } from "@/components/document-engine/document-engine";
import { toTiptapContent } from "@/components/document-engine/types";
import {
  CommentThread,
  type CommentItemDTO,
} from "@/components/comments/comment-thread";

export default async function MaterialDetailPage({
  params,
}: {
  params: Promise<{ classId: string; materialId: string }>;
}) {
  const user = await requireUser();
  const { classId, materialId } = await params;
  const db = await getDb();

  const [[cls], [mat], matComments, members, allUsers] = await Promise.all([
    db.select().from(classes).where(eq(classes.id, classId)).limit(1),
    db.select().from(materials).where(eq(materials.id, materialId)).limit(1),
    db
      .select()
      .from(comments)
      .where(eq(comments.materialId, materialId))
      .orderBy(asc(comments.createdAt)),
    db.select().from(classMembers).where(eq(classMembers.classId, classId)),
    db.select().from(users),
  ]);

  if (!cls || !mat) notFound();

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const author = userMap.get(mat.authorId);

  const mentionUserIds = Array.from(
    new Set([...members.map((m) => m.userId), mat.authorId])
  );
  const mentionableUsers = mentionUserIds
    .map((id) => userMap.get(id))
    .filter((u): u is NonNullable<typeof u> => Boolean(u))
    .map((u) => ({
      id: u.id,
      name: u.name,
      image: u.image,
      role: u.role,
    }));

  const commentDTOs: CommentItemDTO[] = matComments.map((c) => {
    const u = userMap.get(c.userId);
    return {
      id: c.id,
      userId: c.userId,
      userName: u?.name ?? "Pengguna",
      userImage: u?.image ?? null,
      userRole: u?.role ?? "MENTEE",
      parentId: c.parentId,
      content: c.content,
      createdAtIso: c.createdAt.toISOString(),
    };
  });

  return (
    <div className="max-w-[760px] mx-auto px-6 py-7 space-y-6 egimu-panel-enter">
      <div className="flex items-start gap-2">
        <BackIconButton href={`/classes/${cls.id}`} />
        <div className="min-w-0">
          <h1 className="text-[28px] font-bold tracking-[-0.025em] leading-tight">
            {mat.title}
          </h1>
          <div className="mt-1.5 flex items-center gap-2 flex-wrap text-[12.5px] text-muted-foreground">
            <span>{author?.name ?? "Mentor"}</span>
            {mat.tags.length > 0 && (
              <>
                <span>·</span>
                <span className="flex items-center gap-1.5">
                  {mat.tags.map((t) => (
                    <span key={t} className="text-subtle-foreground">
                      #{t}
                    </span>
                  ))}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {mat.type === "VIDEO" && mat.youtubeVideoId && (
        <div className="aspect-video w-full overflow-hidden rounded-[var(--radius)] border border-border bg-secondary">
          <iframe
            src={`https://www.youtube.com/embed/${mat.youtubeVideoId}`}
            title={mat.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
          />
        </div>
      )}

      <DocumentEngine
        mode="material-view"
        initialContent={toTiptapContent(mat.content)}
      />

      <CommentThread
        comments={commentDTOs}
        mentionableUsers={mentionableUsers}
        currentUserId={user.id}
        currentUserRole={user.role}
        materialId={mat.id}
        revalidateTarget={`/classes/${cls.id}/materials/${mat.id}`}
        title="Diskusi Q&A"
      />
    </div>
  );
}
