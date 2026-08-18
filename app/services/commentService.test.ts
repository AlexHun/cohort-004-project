import { describe, it, expect, beforeEach, vi } from "vitest";
import { createTestDb, seedBaseData } from "~/test/setup";
import * as schema from "~/db/schema";

let testDb: ReturnType<typeof createTestDb>;
let base: ReturnType<typeof seedBaseData>;

vi.mock("~/db", () => ({
  get db() {
    return testDb;
  },
}));

import {
  getCommentsForLesson,
  getCommentById,
  createComment,
  deleteComment,
} from "./commentService";

function createLesson(courseId: number) {
  const mod = testDb
    .insert(schema.modules)
    .values({ courseId, title: "Module 1", position: 1 })
    .returning()
    .get();

  return testDb
    .insert(schema.lessons)
    .values({ moduleId: mod.id, title: "Lesson 1", position: 1 })
    .returning()
    .get();
}

describe("commentService", () => {
  beforeEach(() => {
    testDb = createTestDb();
    base = seedBaseData(testDb);
  });

  describe("createComment", () => {
    it("creates a comment on a lesson", () => {
      const lesson = createLesson(base.course.id);

      const comment = createComment(lesson.id, base.user.id, "Great lesson!");

      expect(comment.lessonId).toBe(lesson.id);
      expect(comment.userId).toBe(base.user.id);
      expect(comment.body).toBe("Great lesson!");
    });

    it("trims whitespace", () => {
      const lesson = createLesson(base.course.id);

      const comment = createComment(lesson.id, base.user.id, "  hi there  ");

      expect(comment.body).toBe("hi there");
    });

    it("rejects an empty comment", () => {
      const lesson = createLesson(base.course.id);

      expect(() => createComment(lesson.id, base.user.id, "   ")).toThrow();
    });

    it("rejects a comment over the max length", () => {
      const lesson = createLesson(base.course.id);

      expect(() =>
        createComment(lesson.id, base.user.id, "a".repeat(2001))
      ).toThrow();
    });
  });

  describe("getCommentsForLesson", () => {
    it("returns comments oldest-first with author info", () => {
      const lesson = createLesson(base.course.id);

      createComment(lesson.id, base.user.id, "First");
      createComment(lesson.id, base.instructor.id, "Second");

      const comments = getCommentsForLesson(lesson.id);

      expect(comments).toHaveLength(2);
      expect(comments[0].body).toBe("First");
      expect(comments[0].authorName).toBe(base.user.name);
      expect(comments[1].body).toBe("Second");
      expect(comments[1].authorRole).toBe(schema.UserRole.Instructor);
    });

    it("returns an empty array when there are no comments", () => {
      const lesson = createLesson(base.course.id);

      expect(getCommentsForLesson(lesson.id)).toEqual([]);
    });

    it("does not return comments from other lessons", () => {
      const lessonA = createLesson(base.course.id);
      const lessonB = createLesson(base.course.id);

      createComment(lessonA.id, base.user.id, "On lesson A");
      createComment(lessonB.id, base.user.id, "On lesson B");

      expect(getCommentsForLesson(lessonA.id)).toHaveLength(1);
      expect(getCommentsForLesson(lessonB.id)).toHaveLength(1);
    });
  });

  describe("deleteComment", () => {
    it("deletes a comment by id", () => {
      const lesson = createLesson(base.course.id);
      const comment = createComment(lesson.id, base.user.id, "Delete me");

      deleteComment(comment.id);

      expect(getCommentById(comment.id)).toBeUndefined();
      expect(getCommentsForLesson(lesson.id)).toHaveLength(0);
    });
  });
});
